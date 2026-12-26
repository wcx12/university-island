import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from 'three';

const coatings=new Map();
export function coatedSurface(color,finish) {
  const key=finish+color;
  if(!coatings.has(key)) {
    const glazing=finish==='glass'||finish==='window';
    const copper=finish==='copper';
    const surface=new MeshStandardMaterial({color,roughness:glazing?.37:copper?.58:.68,
      metalness:copper?.54:glazing?.06:.02});
    if(finish==='window'||finish==='bulb'){
      surface.emissive.setHex(0xffb96a);surface.emissiveIntensity=0;
      surface.userData.lamplight=finish==='window'?.5:1.45;
    }
    coatings.set(key,surface);
  }
  return coatings.get(key);
}

let courtGrain;
export function athleticSurface(color) {
  const key='court'+color;
  if(coatings.has(key)) return coatings.get(key);
  if(!courtGrain) {
    const w=256,data=new Uint8Array(w*w*4);let seed=1751;
    for(let y=0;y<w;y++) for(let x=0;x<w;x++) {
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const grain=seed/4294967296;
      const t=236+16*(grain-.5)+4*Math.cos(x*2*Math.PI/64)*Math.sin(y*2*Math.PI/128);
      const k=4*(x+w*y);data[k]=data[k+1]=data[k+2]=t;data[k+3]=255;
    }
    courtGrain=new DataTexture(data,w,w);courtGrain.wrapS=courtGrain.wrapT=RepeatWrapping;
    courtGrain.minFilter=LinearMipmapLinearFilter;courtGrain.magFilter=LinearFilter;
    courtGrain.generateMipmaps=true;courtGrain.anisotropy=4;courtGrain.needsUpdate=true;
  }
  const mat=new MeshStandardMaterial({map:courtGrain,color,roughness:.88});
  coatings.set(key,mat);return mat;
}
const floors=new Map();
export function restaurantFloor(kind) {
  if(floors.has(kind)) return floors.get(kind);
  const w=384,h=192,data=new Uint8Array(w*h*4);
  const wood=kind==='oak';
  const base=wood?[133,97,68]:[160,182,159];
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const row=Math.floor(y/24), offset=wood?(row%3)*32:0;
    const u=(x+offset)%(wood?96:40),v=y%24, joint=Math.min(u,(wood?95:39)-u,v,23-v);
    const col=Math.floor((x+offset)/(wood?96:40));
    const seed=(row*1709+col*349)%71;
    const fleck=Math.sin((x+31*y)*15.73)*Math.cos(y*13.71+x);
    const grain=wood ?
      5*Math.cos(v*1.44+.7*Math.sin((x+seed)*.086))+4*Math.sin(v*.45+seed+.8*Math.cos(x*.04)) :
      3*Math.sin(x*.11+row)*Math.sin(y*.13+col);
    const block=(seed%13-6)*.9,bevel=joint===0?(wood?-26:-32):joint===1?5:0;
    const i=(y*w+x)*4;
    for(let k=0;k<3;k++) data[i+k]=base[k]+grain+block+bevel+fleck*3;
    data[i+3]=255;
  }
  const map=new DataTexture(data,w,h);
  map.wrapS=map.wrapT=RepeatWrapping;map.colorSpace=SRGBColorSpace;
  map.magFilter=LinearFilter;map.minFilter=LinearMipmapLinearFilter;map.generateMipmaps=true;
  map.anisotropy=4;map.needsUpdate=true;
  const material=new MeshStandardMaterial({map,roughness:wood?.57:.32});
  floors.set(kind,material);return material;
}
