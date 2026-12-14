import * as THREE from 'three';

// A single translucent mesh, feathered by vertex alpha. It is independent of
// the pickable pan and individual cuts of meat, and never writes to depth.
export function createSteam(parent, y, spacing) {
  const rows=12, count=3*(rows+1)*3;
  const points=new THREE.BufferAttribute(new Float32Array(count*3),3);
  points.setUsage(THREE.DynamicDrawUsage);
  const tint=new THREE.BufferAttribute(new Float32Array(count*4),4), indices=[];
  for (let i=0;i<count;i++) {
    const row=Math.floor(i/3)%(rows+1), f=row/rows;
    tint.setXYZW(i,1,.96,.85,i%3===1 ? Math.sin(Math.PI*Math.pow(f,.71)) : 0);
    if (row<rows && i%3!==2) indices.push(i,i+1,i+3,i+1,i+4,i+3);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',points);
  geometry.setAttribute('color',tint);
  geometry.setIndex(indices);
  geometry.boundingSphere=new THREE.Sphere(new THREE.Vector3(0,.5,0),1.4);
  const steam=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({
    vertexColors:true, transparent:true, depthWrite:false, side:THREE.DoubleSide, forceSinglePass:true,
  }));
  steam.name='Table steam';
  steam.visible=false;
  steam.position.y=y;
  parent.add(steam);
  return function updateSteam(time, enabled, intensity) {
    steam.visible=enabled && intensity>0;
    if (!steam.visible) return;
    steam.material.opacity=.33*intensity;
    let i=0;
    for (let w=-1;w<=1;w++) {
      const phase=2.7*w+time*2.7;
      const height=(.66+.11*Math.cos(phase))*(.72+.32*intensity);
      for (let j=0;j<=rows;j++) {
        const f=j/rows, width=(.05+.115*f)*intensity;
        const x=w*spacing+(.032+.088*f)*Math.sin(phase-7*f)+.08*f;
        const z=-.07-.21*f+.056*Math.sin(phase*.6-5*f);
        for (let side=-1;side<=1;side++) points.setXYZ(i++,x+width*side,f*height,z);
      }
    }
    points.needsUpdate=true;
  };
}
