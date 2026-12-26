import * as THREE from 'three';

// One sheet for every trunk. The furrows drift around the trunk, split at
// knots and die out. Both axes wrap, including at a fork in a branch.
function barkSheet() {
  const w=128,h=256,data=new Uint8Array(w*h*4);
  let seed=718;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++){
    const u=x*2*Math.PI/w, v=y*2*Math.PI/h;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const fleck=seed/4294967296-.5;
    const turn=u+.036*Math.sin(3*u+v)+.014*Math.cos(8*u-3*v)+.008*Math.sin(5*v+3*u);
    const growth=14*turn+.31*Math.sin(6*u+2*v);
    const notch=Math.max(0,Math.cos(growth))**6*(.62+.38*Math.cos(3*u+2*v));
    const rim=Math.max(0,Math.cos(growth-.78))**7;
    const d=192+19*Math.sin(5*turn)+8*Math.sin(28*turn+v)+6*Math.sin(33*turn-2*v)
      -91*notch+22*rim+fleck*21;
    const i=(y*w+x)*4;
    data[i]=Math.min(255,d+3);data[i+1]=Math.min(255,d);data[i+2]=Math.min(255,d-5);data[i+3]=255;
  }
  const t=new THREE.DataTexture(data,w,h);
  t.wrapS=t.wrapT=THREE.RepeatWrapping;
  t.generateMipmaps=true;t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearMipmapLinearFilter;
  t.anisotropy=4;t.needsUpdate=true;
  return t;
}

function contactWash() {
  const w=64,data=new Uint8Array(w*w*4);
  for(let j=0;j<w;j++)for(let i=0;i<w;i++){
    const x=(i+.5)*2/w-1,z=(j+.5)*2/w-1;
    const a=Math.atan2(z,x),r=Math.hypot(x,z)*(1.14+.07*Math.cos(5*a)+.06*Math.cos(3*a));
    const k=4*(j*w+i);
    data[k]=data[k+1]=data[k+2]=255;
    data[k+3]=255*Math.max(0,1-r*r)**3*Math.max(0,1-.89*r);
  }
  const t=new THREE.DataTexture(data,w,w);
  t.magFilter=THREE.LinearFilter;t.minFilter=THREE.LinearFilter;
  t.needsUpdate=true;
  return t;
}

let bark,shade;
export function treeFoot(parent,x,z,y,scale,turn){
  shade??=new THREE.MeshBasicMaterial({
    color:0x302718,map:contactWash(),transparent:true,opacity:.61,depthWrite:false,
  });
  const wash=new THREE.Mesh(new THREE.PlaneGeometry(scale,scale*.94),shade);
  wash.rotation.order='YXZ';
  wash.rotation.set(-Math.PI/2,turn,0);
  wash.position.set(x,y+.006,z);
  parent.add(wash);
}

// Build joined, tapering rings along each wood centreline. A transported frame
// keeps the grain running lengthwise through bends. The colour at the root
// and inside the forks bakes in shade without a second light or shadow pass.
export function growingWood(tint,turn){
  const p=[],uv=[],col=[],normal=[],indices=[];
  const color=new THREE.Color(tint);
  const tangent=new THREE.Vector3(),across=new THREE.Vector3(),side=new THREE.Vector3();
  const radial=new THREE.Vector3();
  function limb(points,segments=6){
    const path=points.map(([x,y,z])=>new THREE.Vector3(x,y,z));
    const phase=turn+indices.length*.021;
    let length=0;
    for(let i=0;i<points.length;i++){
      const [,,,r,light=1]=points[i], center=path[i];
      const prev=Math.max(0,i-1),next=Math.min(i+1,path.length-1);
      tangent.subVectors(path[next],path[prev]);
      const dr=(points[prev][3]-points[next][3])/Math.max(.001,tangent.length());
      tangent.normalize();
      if(i===0)across.set(1,0,0);
      else length+=path[i-1].distanceTo(center);
      if(Math.abs(across.dot(tangent))>.98)across.set(0,0,1);
      side.crossVectors(tangent,across).normalize();
      across.crossVectors(side,tangent);
      const start=p.length/3;
      for(let j=0;j<=segments;j++){
        const u=j/segments, a=u*2*Math.PI;
        const ridge=Math.sin(3*a+phase+.6*length);
        const width=r*(1+.068*ridge+.037*Math.cos(5*a+phase));
        radial.copy(across).multiplyScalar(Math.cos(a)).addScaledVector(side,Math.sin(a));
        p.push(center.x+width*radial.x,center.y+width*radial.y,center.z+width*radial.z);
        radial.addScaledVector(tangent,dr).normalize();
        normal.push(radial.x,radial.y,radial.z);
        uv.push(u+phase%1,length*.56+turn%1);
        const value=light*(1+.08*ridge);
        col.push(color.r*value,color.g*value,color.b*value);
        if(i && j<segments){
          const c=start+j, b=c-segments-1;
          indices.push(b,b+1,c,c,b+1,c+1);
        }
      }
    }
  }
  function mount(parent){
    const g=new THREE.BufferGeometry();
    for(const [name,array,n] of [['position',p,3],['uv',uv,2],['color',col,3],['normal',normal,3]]){
      g.setAttribute(name,new THREE.Float32BufferAttribute(array,n));
    }
    g.setIndex(indices);
    bark??=new THREE.MeshStandardMaterial({map:barkSheet(),vertexColors:true,roughness:1});
    const wood=new THREE.Mesh(g,bark);
    wood.castShadow=wood.receiveShadow=true;
    parent.add(wood);
    return wood;
  }
  return {limb,mount};
}
