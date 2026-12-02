import {DataTexture,Float32BufferAttribute,LinearFilter,LinearMipmapLinearFilter,RepeatWrapping} from 'three';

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
    const light=237+6*Math.sin(2*v+drift)+4*Math.sin(6*v-2*u)+9*(fleck-.5)-29*fissure;
    const k=4*(y*w+x);
    pixels[k]=light+3;pixels[k+1]=light;pixels[k+2]=light-4;pixels[k+3]=255;
  }
  minerals=new DataTexture(pixels,w,h);minerals.wrapS=minerals.wrapT=RepeatWrapping;
  minerals.generateMipmaps=true;minerals.magFilter=LinearFilter;minerals.minFilter=LinearMipmapLinearFilter;
  minerals.anisotropy=4;minerals.needsUpdate=true;return minerals;
}
export function dressRock(mesh) {
  const geo=mesh.geometry,pos=geo.attributes.position,uv=[];
  // A tilted bedding plane follows the headland continuously across triangles.
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i),z=pos.getZ(i),y=pos.getY(i);
    uv.push((x*.77-z*.53)/7.2,(y+.16*z+.07*x)/4.8);
  }
  geo.setAttribute('uv',new Float32BufferAttribute(uv,2));mesh.material.map=strataTexture();
}
