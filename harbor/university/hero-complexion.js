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

let complexion, eyes, roughness;
export function getHeroFaceTexture() {
  return complexion ??= unpackTexture('Hero · painted skin, brows and lips', 224, 416, skinSwatch);
}

export function getHeroEyeTexture() {
  return eyes ??= unpackTexture('Hero · brown iris and lid margin', 160, 64, eyeSwatch);
}

export function getHeroSkinRoughness() {
  if (roughness) return roughness;
  // Use the same mirrored face coordinates as the painted complexion. Soft
  // specular zones let the nose bridge and lower lip catch the moving light
  // while the cheek stays matte. No extra geometry or transparent skin layer.
  const width=64,height=112,data=new Uint8Array(width*height*4);
  for (let row=0;row<height;row++) {
    const y=(row+.5)/height*.36-.025;
    for (let column=0;column<width;column++) {
      const z=(column+.5)/width*.192;
      const oval=(cy,cz,ry,rz)=>Math.exp(-(((y-cy)/ry)**2+((z-cz)/rz)**2));
      const finish=.80-.23*oval(.164,0,.046,.025)-.10*oval(.266,0,.040,.063)
        -.09*oval(.181,.112,.023,.045)-.28*oval(.075,.012,.010,.039);
      const i=(row*width+column)*4;
      data[i]=data[i+1]=data[i+2]=Math.round(255*finish); data[i+3]=255;
    }
  }
  roughness=new THREE.DataTexture(data,width,height);
  roughness.name='Hero · skin and lip roughness';
  roughness.generateMipmaps=true; roughness.magFilter=THREE.LinearFilter;
  roughness.minFilter=THREE.LinearMipmapLinearFilter; roughness.needsUpdate=true;
  return roughness;
}
