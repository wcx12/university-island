import {LOD} from 'three';

// The beds share materials and land in the existing 64 m static batches.
// Interleave whole plants just once and change drawRange in the far view.
// No extra calls, textures or position buffers are needed.
export function gradePlanting(scene){
  const beds=[];
  scene.traverse(node=>{
    if(node.isMesh&&node.geometry.userData.detailBands)beds.push(node);
  });
  for(const mesh of beds){
    const {geometry,parent}=mesh;
    const bands=geometry.userData.detailBands;
    delete geometry.userData.detailBands;
    if(!geometry.index||geometry.groups.length)continue;
    const index=geometry.index.array;
    const bins=[[],[],[]];
    let expected=0;
    for(const [start,size,rank] of bands){
      if(start!==expected||size%3!==0||size<3||!bins[rank])break;
      bins[rank].push([start,size]);expected+=size;
    }
    if(expected!==index.length)continue;
    const source=index.slice(),ends=[];
    let offset=0;
    for(const bin of bins){
      for(const [start,size] of bin){
        index.set(source.subarray(start,start+size),offset);offset+=size;
      }
      ends.push(offset);
    }
    geometry.index.needsUpdate=true;
    geometry.setDrawRange(0,ends[2]);
    if(!geometry.boundingSphere)geometry.computeBoundingSphere();
    mesh.updateWorldMatrix(true,false);
    const {center,radius}=geometry.boundingSphere.clone().applyMatrix4(mesh.matrixWorld);
    const planting=new LOD();
    planting.name='Campus flowers';
    let rank=2;
    planting.update=camera=>{
      const e=camera.matrixWorld.elements;
      const span=camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:
        Math.hypot(e[12]-center.x,e[13]-center.y,e[14]-center.z)-radius;
      const next=span>(rank===0?83:96)?0:span>(rank===2?48:42)?1:2;
      if(next===rank)return;
      rank=next;geometry.setDrawRange(0,ends[rank]);
    };
    planting.add(mesh);parent.add(planting);
  }
}
