import * as THREE from 'three';
import { unzlibSync } from 'three/addons/libs/fflate.module.js';
import { skinSwatch, eyeSwatch } from './hero-complexion-swatches.js';

// UVs follow the sculpted surface, including the cheek turning into the ear.
// The complexion follows the clear cheek in the original character painting.
// At the temple the projection unwinds into a strip of neutral skin. It
// remains there for the entire back of the head when the player turns around.
export function heroFaceUV(y, z, anterior) {
  const facing = THREE.MathUtils.smoothstep(anterior, .07, .46);
  const u = 1 - (1 - Math.min(1, Math.abs(z) / .192)) * facing;
  return [u, THREE.MathUtils.clamp((y + .025) / .36, 0, 1)];
}

function unpackTexture(name, width, height, encoded) {
  const bytes = unzlibSync(Uint8Array.from(atob(encoded), char => char.charCodeAt(0)));
  const pixels = new Uint8Array(width * height * 4);
  // Undo the scanline predictor. The source swatches keep all three colour
  // channels at eight bits so the nose bridge and cheeks have smooth falloff.
  for (let i = 0; i < width * height; i++) {
    const p = i * 4, q = i * 3, first = i % width === 0;
    pixels[p] = bytes[q] + (first ? 0 : pixels[p - 4]);
    pixels[p + 1] = bytes[q + 1] + (first ? 0 : pixels[p - 3]);
    pixels[p + 2] = bytes[q + 2] + (first ? 0 : pixels[p - 2]);
    pixels[p + 3] = 255;
  }
  const map = new THREE.DataTexture(pixels, width, height, THREE.RGBAFormat);
  map.name = name;
  map.colorSpace = THREE.SRGBColorSpace;
  map.magFilter = THREE.LinearFilter;
  map.minFilter = THREE.LinearMipmapLinearFilter;
  map.generateMipmaps = true;
  map.needsUpdate = true;
  return map;
}

let complexion,eyes,roughness;
export function getHeroSkinRoughness() {
  if(roughness) return roughness;
  const w=128,h=192,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=(x+.5)/w,v=(y+.5)/h;
    const patch=(cx,cy,rx,ry)=>Math.exp(-(((u-cx)/rx)**2+((v-cy)/ry)**2));
    // The nose bridge and lower lip pick up narrower highlights than the cheek.
    const noise=Math.sin(x*127.1+y*311.7)*43758.545;
    const r=232-67*patch(0,.56,.19,.18)-48*patch(.08,.29,.21,.045)-17*patch(.24,.88,.37,.12)-13*patch(.58,.57,.22,.07)+8*(noise-Math.floor(noise)-.5);
    const k=4*(x+y*w);data[k]=data[k+1]=data[k+2]=r;data[k+3]=255;
  }
  roughness=new THREE.DataTexture(data,w,h);roughness.name='Hero · skin and lip roughness';roughness.generateMipmaps=true;
  roughness.minFilter=THREE.LinearMipmapLinearFilter;roughness.magFilter=THREE.LinearFilter;roughness.needsUpdate=true;
  return roughness;
}
export function getHeroFaceTexture() {
  if (complexion) return complexion;
  complexion=unpackTexture('Hero · painted skin, brows and lips', 224, 416, skinSwatch);
  const {data,width,height}=complexion.image;
  // Shade the mobile features into the existing painting once. The lash line,
  // nose and lips can then keep their contrast at every mip level.
  for (let y=0;y<height;y++) for (let x=0;x<width;x++) {
    const z=(x+.5)*.192/width, h=(y+.5)*.36/height-.025;
    const i=(y*width+x)*4;
    const patch=(cy,cz,ry,rz)=>Math.exp(-(((h-cy)/ry)**2+((z-cz)/rz)**2));
    const brow=h>.23 && h<.27 ? THREE.MathUtils.smoothstep(190-data[i],0,100) : 0;
    const orbit=patch(.213,.076,.023,.056);
    const nose=patch(.134,.022,.006,.013);
    const lip=patch(.079,.016,.014,.031);
    const blush=patch(.169,.102,.030,.054);
    data[i]  =data[i]  *(1-.43*brow)-28*orbit-28*nose+16*lip;
    data[i+1]=data[i+1]*(1-.47*brow)-36*orbit-29*nose-6*lip-7*blush;
    data[i+2]=data[i+2]*(1-.50*brow)-28*orbit-21*nose-11*lip-3*blush;
  }
  return complexion;
}

export function getHeroEyeTexture() {
  return eyes ??= unpackTexture('Hero · brown iris and lid margin', 160, 64, eyeSwatch);
}
