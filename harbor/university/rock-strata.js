import {BufferGeometry,Color,DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,MeshStandardMaterial,RepeatWrapping,Vector3} from 'three';

let minerals;
function strataTexture() {
  if(minerals) return minerals;
  const w=256,h=256,pixels=new Uint8Array(w*h*4),tau=2*Math.PI;
  let seed=4051;
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x*tau/w,v=y*tau/h;
    seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const fleck=seed/4294967296;
    const drift=.5*Math.sin(2*u+.7*Math.sin(v))+.26*Math.sin(3*u+v);
    const seam=Math.abs(Math.sin(5*v+drift+.19*Math.sin(5*u)));
    const fissure=Math.max(0,1-seam/.15)**2;
    const oxide=5*Math.sin(3*v-u+drift)+4*Math.cos(u+11*v);
    const light=225+10*Math.sin(2*v+drift)+6*Math.sin(6*v-2*u)+18*(fleck-.5)-42*fissure;
    const k=4*(y*w+x);
    pixels[k]=Math.min(255,light+4+oxide);pixels[k+1]=light;pixels[k+2]=Math.min(255,light-4-oxide);pixels[k+3]=255;
  }
  minerals=new DataTexture(pixels,w,h);minerals.wrapS=minerals.wrapT=RepeatWrapping;
  minerals.generateMipmaps=true;minerals.magFilter=LinearFilter;minerals.minFilter=LinearMipmapLinearFilter;
  minerals.anisotropy=4;minerals.needsUpdate=true;return minerals;
}
export function dressRock(mesh) {
  const geo=mesh.geometry,pos=geo.attributes.position,uv=[];
  const normals=geo.attributes.normal,colors=geo.attributes.color;
  const seams=new Map(),v=new Vector3();
  // A tilted bedding plane follows the headland continuously across triangles.
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
    uv.push((x*.77-z*.53)/7.2,(y+.16*z+.07*x)/4.8);
    if(!colors || geo.index)continue;
    const key=x+'/'+y+'/'+z;
    if(!seams.has(key))seams.set(key,[]);
    seams.get(key).push(i);
  }
  // Smooth the ridges at shared positions without moving their surveyed
  // faces or the tree line. The exposed shelves retain part of each facet.
  const average=new Vector3(),pigment=new Vector3();
  for(const group of seams.values()){
    average.set(0,0,0);pigment.set(0,0,0);
    for(const i of group){
      average.add(v.fromBufferAttribute(normals,i));
      pigment.add(v.fromBufferAttribute(colors,i));
    }
    average.normalize();pigment.multiplyScalar(1/group.length);
    for(const i of group){
      v.fromBufferAttribute(normals,i).lerp(average,.68).normalize();
      normals.setXYZ(i,v.x,v.y,v.z);
      v.fromBufferAttribute(colors,i).lerp(pigment,.71);
      colors.setXYZ(i,v.x,v.y,v.z);
    }
  }
  if(seams.size)mesh.material.flatShading=false;
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));mesh.material.map=strataTexture();
}

// A worn slab has a broad base, a tilted cap and a dark waterline. The six
// outlines use the same material so nearby shingle still merges in one draw.
export function createShingle(){
  const cache=new Map();
  const material=new MeshStandardMaterial({map:strataTexture(),roughness:1,vertexColors:true});
  function shape(tint,seed) {
    const key=tint+'/'+seed;
    if(cache.has(key))return cache.get(key);
    const g=new BufferGeometry(),p=[],uv=[],colors=[],index=[],stone=new Color(tint);
    const n=7,turn=seed*2.39996;
    // Three connected rings share a summit and a submerged underside.
    for(const [k,[width,y,value]] of [[.73,-.76,.42],[1,-.12,.78],[.75,.56,1.04]].entries()){
      for(let j=0;j<n;j++){
        const a=turn+j*2*Math.PI/n;
        const r=width*(.91+.12*Math.cos(3*a+turn)+.069*Math.sin(5*a+k*.5));
        const x=r*Math.cos(a)+.13*y, z=r*Math.sin(a)-.08*y;
        const v=y+.21*x-.15*z+.055*Math.cos(4*a);
        const light=value*(1+.06*Math.sin(a*2+turn));
        p.push(x,v,z);uv.push(.47*x-.31*z+seed*.21,.33*v+.08*z);
        colors.push(stone.r*light,stone.g*light,stone.b*light);
        if(k){
          const l=n*(k-1)+j,m=n*(k-1)+(j+1)%n;
          index.push(l,l+n,m,m,l+n,m+n);
        }
      }
    }
    p.push(.19,.82,-.11,-.17,-.89,.08);uv.push(seed*.21+.13,.26,seed*.21-.1,-.29);
    colors.push(stone.r*1.12,stone.g*1.12,stone.b*1.09,stone.r*.35,stone.g*.35,stone.b*.35);
    for(let j=0;j<n;j++){
      const m=(j+1)%n;
      index.push(2*n+j,3*n,2*n+m,j,m,3*n+1);
    }
    g.setAttribute('position',new Float32BufferAttribute(p,3));
    g.setAttribute('color',new Float32BufferAttribute(colors,3));
    g.setAttribute('uv',new Float32BufferAttribute(uv,2));
    g.setIndex(index);g.computeVertexNormals();
    cache.set(key,g);return g;
  }
  return {material,shape:(tint,x,z)=>shape(tint,Math.floor(Math.abs(13.2*x-7.1*z))%6)};
}
