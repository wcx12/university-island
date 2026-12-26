import * as THREE from 'three';

// Chalky limestone used for coping, deep window sills and the arch supports.
// A single metre-scaled map keeps the stone from stretching on long lintels.
let limestone;
function stoneSurface(){
  if(limestone)return limestone;
  const size=192,bytes=new Uint8Array(size*size*4);
  let seed=788;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const u=2*Math.PI*x/size,v=2*Math.PI*y/size;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const pore=seed/4294967296;
    const seam=4*v+Math.sin(2*u+v)*.83+.41*Math.sin(3*u-2*v);
    const fleck=pore<.012?-33:pore>.982?12:18*(pore-.5);
    const tint=5*Math.sin(3*u+v)+6*Math.sin(seam)+4*Math.sin(7*v-u);
    const light=Math.min(253,222+fleck+tint-10*Math.max(0,Math.cos(seam))**8);
    const i=(y*size+x)*4;
    bytes[i]=light+1;bytes[i+1]=light;bytes[i+2]=light-3;bytes[i+3]=255;
  }
  const map=new THREE.DataTexture(bytes,size,size);
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.generateMipmaps=true;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.anisotropy=4;map.needsUpdate=true;
  limestone=new THREE.MeshStandardMaterial({name:'Campus · dressed limestone',map,vertexColors:true,roughness:.98});
  return limestone;
}

function dressedBlock(w,h,d,tint){
  const dims=[w,h,d],axis=dims.indexOf(Math.max(...dims));
  const a=(axis+1)%3, b=(axis+2)%3;
  const u=dims[a]/2,v=dims[b]/2;
  // Only larger exposed edges get a chamfer. Recessed trim keeps a plain
  // profile. The extent, ground contact and architectural axes never move.
  const r=Math.min(.038,u*.25,v*.25);
  const ring=Math.min(u,v)<.054||dims[axis]<.65
    ? [[-u,-v],[u,-v],[u,v],[-u,v]]
    : [[-u+r,-v],[u-r,-v],[u,-v+r],[u,v-r],[u-r,v],[-u+r,v],[-u,v-r],[-u,-v+r]];
  const n=ring.length;
  function point(i,side){
    const p=[];
    p[axis]=side*dims[axis]/2;
    p[a]=ring[i][0];p[b]=ring[i][1];
    return p;
  }
  const pos=[],uv=[],col=[],indices=[],base=new THREE.Color(tint);
  function add(p,s,t){
    // Slightly darker feet and soffits keep a pale face from appearing
    // self-lit in shade. The actual sun and lamp passes still do the lighting.
    const light=.93+.13*Math.min(1,(p[1]+h/2)/Math.min(h,.83));
    pos.push(...p);uv.push(s/1.94,t/1.94);
    col.push(base.r*light,base.g*light,base.b*light);
  }
  let edge=0;
  for(let i=0;i<n;i++){
    const j=(i+1)%n,start=pos.length/3;
    const next=edge+Math.hypot(ring[i][0]-ring[j][0],ring[i][1]-ring[j][1]);
    for(const side of [-1,1]){
      add(point(i,side),side*dims[axis]/2,edge);
      add(point(j,side),side*dims[axis]/2,next);
    }
    indices.push(start,start+1,start+2,start+1,start+3,start+2);edge=next;
  }
  for(const side of [-1,1]){
    const start=pos.length/3;
    for(let i=0;i<n;i++)add(point(i,side),...ring[i]);
    for(let j=1;j<n-1;j++){
      if(side>0)indices.push(start,start+j,start+j+1);
      else indices.push(start,start+j+1,start+j);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

// The waterline is surveyed in bridge-local coordinates. Keep that datum
// independent from the time-of-day lighting, including beneath the arch.
export function abutment(geometry,tint){
  const {position:p,normal:n,uv}=geometry.attributes;
  const colors=new Float32Array(p.count*3),base=new THREE.Color(tint);
  const moss=new THREE.Color('#697260'),c=new THREE.Color();
  for(let i=0;i<p.count;i++){
    const x=p.getX(i),y=p.getY(i),z=p.getZ(i);
    const wet=1-THREE.MathUtils.smoothstep(y+.044*Math.sin(13*x)+.028*Math.sin(29*x),.08,.55);
    const covered=Math.max(0,-n.getY(i));
    const face=Math.abs(n.getZ(i))>.57;
    const side=Math.abs(n.getX(i))>.57;
    uv.setXY(i,(side?z:x)/1.94,(face||side?y:z)/1.94);
    c.copy(base).lerp(moss,wet*(.46+.13*Math.sin(x*4)))
      .multiplyScalar((1-.18*wet)*(1-.27*covered)).toArray(colors,i*3);
  }
  geometry.setAttribute('color',new THREE.BufferAttribute(colors,3));
  const part=new THREE.Mesh(geometry,stoneSurface());
  part.castShadow=part.receiveShadow=true;
  return part;
}

// Only the requested blocks are changed. In particular, no ground collision
// surface, glass or metal is reclassified by its apparent screen colour.
export function stoneTrim(box,colors){
  const palette=new Set(colors),blocks=new Map();
  return (parent,x,y,z,w,h,d,color,ry=0)=>{
    const m=box(parent,x,y,z,w,h,d,color,ry);
    if(!palette.has(color))return m;
    const key=[w,h,d,color].join('/');
    if(!blocks.has(key))blocks.set(key,dressedBlock(w,h,d,color));
    m.geometry=blocks.get(key);m.material=stoneSurface();m.scale.setScalar(1);
    return m;
  };
}
