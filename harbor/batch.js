import * as THREE from 'three';

// Only plain surface colours are baked into vertices. Glass, metal and cloth
// can share a batch with other colours of the same finish.
function surfaceKey(material) {
  if (!material || !['MeshStandardMaterial','MeshBasicMaterial'].includes(material.type) ||
      material.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile || material.clippingPlanes) return null;
  // An illuminated window can read the same atlas for diffuse and emitted
  // light. Its UVs, transforms and channels are identical. Keep unrelated
  // secondary maps and textures that need tangents outside these batches.
  if (Object.entries(material).some(([key,value])=>value?.isTexture && key!=='map' &&
      !(key==='emissiveMap' && value===material.map))) return null;
  if (material.map) return material.map.channel===0 ? material.uuid : null;
  const settings=material.toJSON();
  delete settings.uuid;
  delete settings.name;
  delete settings.color;
  delete settings.vertexColors;
  return JSON.stringify(settings);
}

function mergeBatch(root, pieces, inverseRoot, ambientAt) {
  const first=pieces[0], material=first.material.clone();
  const textured=Boolean(material.map), bakeColor=!textured || material.vertexColors || (ambientAt && material.isMeshStandardMaterial);
  let vertexCount=0, indexCount=0, needsIndex=false;
  for (const part of pieces) {
    const g=part.geometry;
    vertexCount+=g.attributes.position.count;
    indexCount+=g.index?.count ?? g.attributes.position.count;
    needsIndex ||= !!g.index || part.mirrored;
  }
  const positions=new Float32Array(3*vertexCount), normals=new Int16Array(3*vertexCount);
  const colors=bakeColor ? new Float32Array(3*vertexCount) : null;
  const uvs=textured ? new Float32Array(2*vertexCount) : null;
  const indices=needsIndex ? (vertexCount<=65535 ? new Uint16Array(indexCount) : new Uint32Array(indexCount)) : null;
  const worldToBatch=new THREE.Matrix4(), normalMatrix=new THREE.Matrix3(), v=new THREE.Vector3();
  // Preserve optional groups of whole triangles for distance grading.
  // Any ungraded object in the same finish stays in the first draw range.
  const bands=pieces.some(p=>p.geometry.userData.detailBands)?[]:null;
  let offset=0, nextIndex=0;
  for (const {mesh,geometry,mirrored} of pieces) {
    const {position,normal,color,uv}=geometry.attributes;
    const tint=mesh.material.color;
    worldToBatch.multiplyMatrices(inverseRoot,mesh.matrixWorld);
    normalMatrix.getNormalMatrix(worldToBatch);
    for (let i=0;i<position.count;i++) {
      const dst=(offset+i)*3;
      v.fromBufferAttribute(position,i).applyMatrix4(worldToBatch).toArray(positions,dst);
      // Unit normals are bounded. Signed, normalized shorts keep their error
      // below one part in 32,767 and halve their vertex-buffer bandwidth.
      v.fromBufferAttribute(normal,i).applyNormalMatrix(normalMatrix);
      const light=ambientAt && colors && material.isMeshStandardMaterial ? ambientAt(positions[dst],positions[dst+1],positions[dst+2],v) : 1;
      v.multiplyScalar(32767).round().toArray(normals,dst);
      if (colors) {
        colors[dst]=light*tint.r*(color?.getX(i) ?? 1);
        colors[dst+1]=light*tint.g*(color?.getY(i) ?? 1);
        colors[dst+2]=light*tint.b*(color?.getZ(i) ?? 1);
      }
      if (uvs && uv) {
        uvs[(offset+i)*2]=uv.getX(i);
        uvs[(offset+i)*2+1]=uv.getY(i);
      }
    }
    if (indices) {
      const index=geometry.index, count=index?.count ?? position.count;
      if(bands){
        const source=geometry.userData.detailBands;
        if(source)for(const [start,size,level] of source)bands.push([nextIndex+start,size,level]);
        else bands.push([nextIndex,count,0]);
      }
      for (let i=0;i<count;i++) indices[nextIndex+i]=offset+(index ? index.getX(i) : i);
      // WebGL flips the front face for a mirrored mesh. Preserve that winding
      // when its reflection is baked into the positions of a non-mirrored batch.
      if (mirrored) for (let i=nextIndex;i<nextIndex+count;i+=3) {
        const old=indices[i+1]; indices[i+1]=indices[i+2]; indices[i+2]=old;
      }
      nextIndex+=count;
    }
    offset+=position.count;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(normals,3,true));
  if (uvs) geometry.setAttribute('uv',new THREE.BufferAttribute(uvs,2));
  if (colors) {
    geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
    material.color.set(0xffffff);
    material.vertexColors=true;
  }
  if (indices) geometry.setIndex(new THREE.BufferAttribute(indices,1));
  if (bands?.length) geometry.userData.detailBands=bands;
  geometry.computeBoundingSphere();
  const joined=new THREE.Mesh(geometry,material);
  joined.castShadow=first.mesh.castShadow;
  joined.receiveShadow=first.mesh.receiveShadow;
  joined.renderOrder=first.mesh.renderOrder;
  joined.layers.mask=first.mesh.layers.mask;
  joined.frustumCulled=first.mesh.frustumCulled;
  for (const {mesh} of pieces) mesh.removeFromParent();
  root.add(joined);
}

export function batchStatic(root, cellSize=0, ambientAt=null) {
  root.updateWorldMatrix(true,true);
  const inverseRoot=root.matrixWorld.clone().invert(), rootMirrored=root.matrixWorld.determinant()<0;
  const batches=new Map(), surfaces=new Map(), finishIds=new Map(), normalFallback=new Map();
  const center=new THREE.Vector3();
  function cellFor(mesh,geometry) {
    if (!cellSize) return '';
    if (!geometry.boundingSphere) geometry.computeBoundingSphere();
    const bounds=geometry.boundingSphere;
    if (bounds.radius*mesh.matrixWorld.getMaxScaleOnAxis()>cellSize) return 'wide';
    center.copy(bounds.center).applyMatrix4(mesh.matrixWorld);
    return Math.floor(center.x/cellSize)+'/'+Math.floor(center.z/cellSize);
  }
  function collect(mesh) {
    if (!mesh.isMesh) {
      if (mesh.visible) mesh.children.forEach(collect);
      return;
    }
    const mat=mesh.material, source=mesh.geometry;
    if (mesh.type!=='Mesh' || mesh.isInstancedMesh || mesh.isBatchedMesh ||
        !mesh.visible || mesh.children.length || Array.isArray(mat) ||
        !mat.visible || !source.attributes.position || source.attributes.color?.itemSize===4 ||
        Object.keys(source.morphAttributes).length || source.drawRange.start!==0 ||
        source.drawRange.count!==Infinity || mesh.customDepthMaterial || mesh.customDistanceMaterial) return;
    if (!surfaces.has(mat)) surfaces.set(mat,surfaceKey(mat));
    const finish=surfaces.get(mat);
    if (finish===null) return;
    let geometry=source;
    if (!source.attributes.normal) {
      // For an unlit primitive without supplied normals, keep the flat triangle
      // normals of the supplied faces; the source may be shared by other rigs.
      if (!normalFallback.has(source)) {
        const copy=source.index ? source.toNonIndexed() : source.clone();
        copy.computeVertexNormals();
        normalFallback.set(source,copy);
      }
      geometry=normalFallback.get(source);
    }
    if (!finishIds.has(finish)) finishIds.set(finish,finishIds.size);
    const key=[finishIds.get(finish),cellFor(mesh,geometry),mesh.castShadow,mesh.receiveShadow,
      mesh.renderOrder,mesh.layers.mask,mesh.frustumCulled].join('|');
    if (!batches.has(key)) batches.set(key,[]);
    batches.get(key).push({mesh,material:mat,geometry,mirrored:(mesh.matrixWorld.determinant()<0)!==rootMirrored});
  }
  root.children.forEach(collect);
  for (const pieces of batches.values()) mergeBatch(root,pieces,inverseRoot,ambientAt);
  for (const temporary of normalFallback.values()) temporary.dispose();
}
