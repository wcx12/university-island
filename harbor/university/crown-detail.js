import {LOD} from 'three';

export const fansPerFork=13;
const fanIndices=12;
const indicesPerFork=fansPerFork*fanIndices;

// Each batch contains complete forks. Interleave fans from the same depth
// across the entire cell once. The far view reuses every vertex buffer and
// changes only the number of triangles submitted for colour and shadows.
export function gradeAutumnCrowns(scene){
  const crowns=[];
  scene.traverse(node=>{
    if(node.isMesh&&node.material?.userData?.autumnSprays)crowns.push(node);
  });
  for(const mesh of crowns){
    const {geometry:g,parent}=mesh;
    if(!g.index||g.index.count%indicesPerFork)continue;
    const order=g.index.array,original=order.slice();
    const forks=order.length/indicesPerFork;
    let k=0;
    for(let level=0;level<fansPerFork;level++){
      for(let branch=0;branch<forks;branch++){
        const i=branch*indicesPerFork+level*fanIndices;
        for(let j=0;j<fanIndices;j++)order[k++]=original[i+j];
      }
    }
    g.index.needsUpdate=true;
    g.setDrawRange(0,g.index.count);
    g.computeBoundingSphere();
    const {center,radius}=g.boundingSphere;
    const grove=new LOD();
    grove.name='Autumn branches';
    let grade=fansPerFork;
    grove.update=camera=>{
      const e=camera.matrixWorld.elements;
      const span=camera.isOrthographicCamera?(camera.top-camera.bottom)/camera.zoom:
        Math.hypot(e[12]-center.x,e[13]-center.y,e[14]-center.z)-radius;
      // Leave the walking and portrait cameras intact. Hysteresis stops
      // a stationary camera near a threshold from flickering between fans.
      const count=span>(grade===6?109:122)?6:span>(grade<fansPerFork?58:68)?9:fansPerFork;
      if(count===grade)return;
      grade=count;
      g.setDrawRange(0,forks*grade*fanIndices);
    };
    grove.add(mesh);
    parent.add(grove);
  }
}
