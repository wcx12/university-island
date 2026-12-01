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

let complexion, eyes;
export function getHeroFaceTexture() {
  return complexion ??= unpackTexture('Hero · painted skin, brows and lips', 224, 416, skinSwatch);
}

export function getHeroEyeTexture() {
  return eyes ??= unpackTexture('Hero · brown iris and lid margin', 160, 64, eyeSwatch);
}
