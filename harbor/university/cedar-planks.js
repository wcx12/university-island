import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Grain runs along the length, including diagonal braces. Several interrupted
// arcs make a knot, and fibres part on either side before meeting again.
function plankMap(){
  const w=512,h=128,data=new Uint8Array(w*h*4);
  let seed=42583;
  const roll=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const u=x*Math.PI*2/w,v=y*Math.PI*2/h;
    let wave=v+.065*Math.sin(2*u+v)+.026*Math.sin(4*u-v)+.012*Math.cos(8*u+3*v);
    let knot=0;
    for(const [tx,ty,rx,ry] of [[154,36,34,10],[373,81,24,8],[446,114,16,5]]){
      const dx=(x-tx)/rx,dy=(y-ty)/ry;
      if(Math.abs(dx)>2.9||Math.abs(dy)>2.9)continue;
      const d=dx*dx+dy*dy;
      wave-=.42*dy*Math.exp(-.76*d);
      if(d<1.75)knot+=(1-d/1.75)*(66*Math.exp(-3*d)+23*Math.cos(d*16));
    }
    const grain=wave*19+.55*Math.cos(wave*4+u);
    const line=Math.max(0,Math.sin(grain))**7;
    const pores=roll()-.5;
    const light=186+12*Math.sin(6*wave)+10*Math.cos(9*wave+u)+6*Math.sin(37*wave-2*u)
      +7*Math.cos(58*wave+u)-32*line-knot+18*pores;
    const k=4*(x+y*w);
    data[k]=Math.min(255,light+4);data[k+1]=light;data[k+2]=light-8;data[k+3]=255;
  }
  const map=new THREE.DataTexture(data,w,h);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;
  map.generateMipmaps=true;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.magFilter=THREE.LinearFilter;map.anisotropy=4;map.needsUpdate=true;
  return map;
}

// Non-indexed pieces can be merged even if another modelling tool supplied
// an index. Vertex colours keep end grain, damp feet and metal wear in one draw.
export function joinedParts(){
  const pieces=[];
  function add(source,tint,offset,turn=[0,0,0],shade=null){
    const geo=source.index?source.toNonIndexed():source;
    if(geo!==source)source.dispose();
    const {position:p}=geo.attributes;
    const colors=new Float32Array(p.count*3);
    const base=new THREE.Color(tint),c=new THREE.Color();
    for(let i=0;i<p.count;i++){
      c.copy(base);
      if(shade)shade(c,geo.attributes,i);
      c.toArray(colors,i*3);
    }
    geo.setAttribute('color',new THREE.BufferAttribute(colors,3));
    geo.rotateX(turn[0]).rotateY(turn[1]).rotateZ(turn[2]);
    geo.translate(...offset);
    pieces.push(geo);
  }
  function merge(){
    const shape=mergeGeometries(pieces);
    for(const g of pieces)g.dispose();
    pieces.length=0;
    return shape;
  }
  return {add,merge};
}

export function carpentry(){
  const batch=joinedParts();
  function board(p,q,height,depth,tint,shift=0,bevel=.008){
    const dx=q[0]-p[0],dy=q[1]-p[1],length=Math.hypot(dx,dy);
    const centre=[p[0]+dx*.5,p[1]+dy*.5,p[2]||0];
    batch.add(new RoundedBoxGeometry(length,height,depth,1,bevel),tint,centre,[0,0,Math.atan2(dy,dx)],
      (c,{position:v,uv,normal},i)=>{
        const x=v.getX(i),y=v.getY(i),z=v.getZ(i);
        const edge=Math.abs(normal.getX(i));
        const broad=Math.abs(normal.getZ(i))>.5;
        uv.setXY(i,x*.67+.5+shift,(broad?y:z)*3.04+.5+shift*2.8);
        const exposed=(Math.abs(y)>height*.5-.001&&Math.abs(z)>depth*.5-bevel*1.2);
        const damp=length>1.6?THREE.MathUtils.smoothstep(x/length,-.5,-.26):1;
        c.multiplyScalar((.61+.39*damp)*(1-.24*edge)*(exposed?1.12:1));
      });
  }
  function wood(){
    const map=plankMap();
    const material=new THREE.MeshStandardMaterial({map,roughness:.98,vertexColors:true});
    const shape=batch.merge();
    const item=new THREE.Mesh(shape,material);item.name='Oil-rubbed cedar · mortised frame';
    item.castShadow=item.receiveShadow=true;
    return {item,resources:[map,shape,material]};
  }
  return {board,wood};
}
