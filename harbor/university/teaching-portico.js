import * as THREE from 'three';

// The porch faces the graph and the chalkboard. Heritage-style carved bays
// share an open pavement with those existing teaching exhibits.
export function teachingPortico(kit,hall) {
  const buff='#e5c79a', light='#f5deaf', iron='#36584f', brick='#955744';
  for(const [i,cx] of [-4.51,0,4.51].entries()) {
    const half=i===1?1.70:1.90, y=i===1?2.55:2.36, height=i===1?1.77:1.50;
    const depth=.26,z=1.88;
    for(const side of [-1,1]) {
      const x=cx+side*(half+.13);
      kit.block(hall,x,z,.18,.18);
      kit.box(hall,x,1.34,z,.27,2.04,depth,brick);
      kit.box(hall,x,.52,z,.44,.32,.42,buff);
      kit.box(hall,x,y-.09,z,.42,.18,.42,light);
      kit.box(hall,x,y*.52+.13,z+.16,.102,y-.65,.07,buff);
    }
    const count=13;
    for(let n=0;n<count;n++) {
      const f=n*Math.PI/count+.007,t=(n+1)*Math.PI/count-.007;
      const key=n===6, band=key?.39:.26;
      const shape=new THREE.Shape();
      for(const [a,b,p,first] of [[half,height,f,true],[half,height,t,false],[half+band,height+band,t,false],[half+band,height+band,f,false]]) {
        const x=cx+a*Math.cos(p),v=y+b*Math.sin(p);
        if(first) shape.moveTo(x,v);else shape.lineTo(x,v);
      }
      shape.closePath();
      const voussoir=new THREE.ExtrudeGeometry(shape,{depth:depth+(key?.09:0),bevelEnabled:false,curveSegments:1});
      kit.solid(hall,voussoir,n%3===1?light:buff,0,0,z-depth/2);
    }
    if(i===1) {
      for(const x of [-2.10,2.10]) {
        kit.beam(hall,[x,2.35,z],[x,2.64,z+.30],.043,iron);
        kit.cyl(hall,x,2.25,z+.32,.11,.15,.32,'#edc888',8);
        kit.cyl(hall,x,2.48,z+.32,.06,.20,.13,iron,8);
      }
    }
  }
}