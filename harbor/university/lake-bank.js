import * as THREE from 'three';
import {addLakeWillows} from './lake-willows.js';

// Reeds and lily pads share a coloured mesh. The two faces of each folded
// leaf catch different light as the bank curves.
export function plantLakeBank(kit) {
  const {root,beam,cylinder}=kit;
  const positions=[], colours=[], colour=new THREE.Color();
  function triangle(a,b,c,tint) {
    positions.push(...a,...b,...c);
    colour.set(tint);
    for(let i=0;i<3;i++) colours.push(colour.r,colour.g,colour.b);
  }
  function leaf(start,tip,width,bearing,fold,tint,back) {
    const middle=start.map((v,i)=>v+(tip[i]-v)*.44);
    const dx=Math.cos(bearing)*width, dz=Math.sin(bearing)*width;
    const left=[middle[0]-dx,middle[1],middle[2]-dz], right=[middle[0]+dx,middle[1],middle[2]+dz];
    middle[1]+=fold;
    triangle(start,left,middle,tint); triangle(left,tip,middle,tint);
    triangle(start,middle,right,back); triangle(middle,tip,right,back);
  }
  addLakeWillows(kit);
  for(const [x,z,a] of [[21.4,-77.4,.2],[24.7,-85.9,.5],[37.3,-87.7,-.6],[51.1,-84.5,.5],[51.9,-74.9,.9],[45.9,-69.0,2.2]]) {
    for(let k=0;k<10;k++) {
      const b=a+k*2.39996, dx=Math.cos(b), dz=Math.sin(b);
      const reach=.19+k*.073, base=[x+dx*reach,.096,z+dz*reach];
      const h=.52+.16*(k%4), top=[base[0]+dx*.13,h,base[2]+dz*.13];
      if(k%3===1) {
        beam(root,base,top,.019,'#82915a');
        cylinder(root,top[0],h+.075,top[2],.037,.043,.18,'#785636',8);
      }
      for(let i=0;i<3;i++) {
        const c=b+i*2.01, scale=i===0?1:.77;
        const edge=[base[0]+Math.cos(c)*.29*scale,h*scale,base[2]+Math.sin(c)*.29*scale];
        leaf(base,edge,.043*scale,c+1.15,.13*scale,k%2?'#7c9958':'#638d65','#557d56');
      }
    }
  }

  // Small forked pads shelter the margins; keep the middle of each of the
  // three wildlife photograph compositions open.
  for(const [x,z,count] of [[24.1,-84.9,10],[52.2,-81.5,9],[36.1,-86.8,7],[47.0,-74.3,6]]) {
    for(let j=0;j<count;j++) {
      const a=j*2.39996, r=.42*Math.sqrt(j), cx=x+r*Math.cos(a), cz=z+.73*r*Math.sin(a);
      const size=.172+.037*Math.sin(j*8+x), cog=[cx,.119,cz];
      for(let k=0;k<10;k++) {
        const ang=a+.28+k*.571, next=ang+.571;
        const rim=t=>[cx+size*Math.cos(t),.128+.011*Math.sin(2*t+a),cz+size*.88*Math.sin(t)];
        triangle(cog,rim(next),rim(ang),k<4?'#7c9b6a':'#819e70');
      }
      if(j===2||j===5) for(let k=0;k<14;k++) {
        const b=k*Math.PI*2/7+.39*Math.floor(k/7);
        const r=k<7?.116:.061;
        leaf([cx,.132,cz],[cx+r*Math.cos(b),k<7?.245:.298,cz+r*Math.sin(b)],.044,b+1.57,.024,
          k<7?'#fff1d7':'#ffd9cc',k<7?'#c57383':'#ed9baa');
      }
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geo.computeVertexNormals();
  geo.translate(-39,0,78);
  const leaves=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:1}));
  leaves.name='North Lake · reeds and floating pads';
  leaves.position.set(39,0,-78);
  leaves.castShadow=leaves.receiveShadow=true;
  root.add(leaves);
}
