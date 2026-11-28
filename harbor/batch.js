import * as THREE from 'three';

export function batchStatic(root, cellSize = 0) {
  root.updateWorldMatrix(true,true);
  const batches = new Map();
  const meshes = [];
  root.traverse((mesh) => {
    if (!mesh.isMesh || Array.isArray(mesh.material)) return;
    const mat = mesh.material;
    const textured = !!mat.map;
    // Local batches allow the driving camera to cull remote neighborhoods.
    const region = cellSize ? [Math.floor(mesh.matrixWorld.elements[12]/cellSize),
      Math.floor(mesh.matrixWorld.elements[14]/cellSize)].join('/') : '';
    const key = textured ? mat.uuid : [region,mat.type,mat.transparent,mat.opacity,mat.depthWrite,mesh.castShadow,mesh.receiveShadow,mat.side].join('.');
    if (!batches.has(key)) batches.set(key,{mat, textured, pieces:[], cast:mesh.castShadow, receive:mesh.receiveShadow});
    batches.get(key).pieces.push(mesh);
    meshes.push(mesh);
  });
  for (const {mat,textured,pieces,cast,receive} of batches.values()) {
    const positions=[], normals=[], colors=[], uvs=[];
    for (const piece of pieces) {
      const src=piece.geometry;
      const geo=src.index ? src.toNonIndexed() : src.clone();
      geo.applyMatrix4(piece.matrixWorld);
      if (!geo.attributes.normal) geo.computeVertexNormals();
      const ps=geo.attributes.position, ns=geo.attributes.normal, ts=geo.attributes.uv, cs=geo.attributes.color;
      const col=piece.material.color;
      for(let i=0;i<ps.count;i++) {
        positions.push(ps.getX(i),ps.getY(i),ps.getZ(i));
        normals.push(ns.getX(i),ns.getY(i),ns.getZ(i));
        if(textured) uvs.push(ts?.getX(i) ?? 0, ts?.getY(i) ?? 0);
        else colors.push(col.r*(cs?.getX(i) ?? 1),col.g*(cs?.getY(i) ?? 1),col.b*(cs?.getZ(i) ?? 1));
      }
      geo.dispose();
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geometry.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
    const combined=mat.clone();
    if(textured) geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
    else {
      geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
      combined.color.set(0xffffff);
      combined.vertexColors=true;
    }
    geometry.computeBoundingSphere();
    const mesh=new THREE.Mesh(geometry,combined);
    mesh.castShadow=cast;
    mesh.receiveShadow=receive;
    root.add(mesh);
  }
  for(const mesh of meshes) mesh.removeFromParent();
}
