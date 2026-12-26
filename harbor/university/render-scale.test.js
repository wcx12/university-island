import assert from 'node:assert/strict';
import test from 'node:test';
import { createCampusRenderScale } from './render-scale.js';

function monitor(dpr = 1, viewport = [16384, 16384], renderbuffer = 16384, texture = 16384) {
  let ratio = 1, now = 0;
  const sizes = [], lighting = [];
  const gl = {
    MAX_VIEWPORT_DIMS: 1, MAX_RENDERBUFFER_SIZE: 2,
    getParameter: key => key === 1 ? viewport : renderbuffer,
  };
  const renderer = {
    capabilities: {maxTextureSize:texture},
    getContext: () => gl,
    getPixelRatio: () => ratio,
    setDrawingBufferSize(width, height, next) {
      ratio = next;
      sizes.push([Math.floor(width * ratio), Math.floor(height * ratio)]);
    },
  };
  const update = createCampusRenderScale(renderer, () => dpr, (_renderer, limited) => lighting.push(limited));
  return {
    sizes, lighting, update,
    play(width, height, interval, frames = 1, playing = true) {
      for (let i = 0; i < frames; i++) update(width, height, now += interval, playing);
      return sizes.at(-1);
    },
  };
}

test('automatic 4K starts at 1440p and earns its native resolution in sustained fast gameplay', () => {
  const scene = monitor();
  assert.deepEqual(scene.play(3840, 2160, 16), [2560, 1440]);
  scene.play(3840, 2160, 33, 320, false);
  assert.equal(scene.sizes.length, 1, 'the deliberately throttled map is not a performance sample');
  assert.deepEqual(scene.play(3840, 2160, 16, 550), [3840, 2160]);
});

test('slow GPU steps down, even when drawing consecutive frames over 250ms apart', () => {
  const scene = monitor();
  assert.deepEqual(scene.play(3840, 2160, 16), [2560, 1440]);
  scene.play(3840, 2160, 500);
  assert.equal(scene.sizes.length, 1, 'one long pause does not lower the resolution');
  assert.deepEqual(scene.play(3840, 2160, 300, 80), [1600, 900]);
});

test('explicit high quality reaches native 4K or supersamples 1080p; returning to auto restores the budget', () => {
  const scene = monitor();
  scene.update.setMode('high');
  assert.deepEqual(scene.play(1920, 1080, 60), [2400, 1350]);
  assert.deepEqual(scene.play(3840, 2160, 60, 80), [3840, 2160]);
  scene.update.setMode('auto');
  assert.deepEqual(scene.play(3840, 2160, 16), [2560, 1440]);
});

test('mobile starts at 2×, honors native 3× when requested and clamps extreme displays to the GPU dimensions', () => {
  const phone = monitor(3);
  assert.deepEqual(phone.play(390, 844, 16), [780, 1688]);
  phone.update.setMode('high');
  assert.deepEqual(phone.play(390, 844, 16), [1170, 2532]);
  const bounded = monitor(3, [4096, 1536], 2048);
  bounded.update.setMode('high');
  assert.deepEqual(bounded.play(2000, 1000, 16), [2048, 1024]);
  assert.deepEqual(bounded.play(1000, 2000, 16), [768, 1536]);
  const smallTextures = monitor(3, [4096,4096], 4096, 1024);
  smallTextures.update.setMode('high');
  assert.deepEqual(smallTextures.play(2000,1000,16), [1024,512]);
});

test('auto sheds contact shading only after sustained pressure at the floor and restores it before adding pixels', () => {
  const scene = monitor();
  scene.play(3840,2160,300,80);
  assert.deepEqual(scene.lighting,[true]);
  assert.deepEqual(scene.play(3840,2160,16,265),[1600,900]);
  assert.deepEqual(scene.lighting,[true,false]);
  scene.play(3840,2160,300,80);
  scene.update.setMode('high');
  assert.deepEqual(scene.lighting,[true,false,true,false]);
});

test('lite and adaptive quality relieve DPR 1 screens and switching back restores resolution',()=>{
  const scene=monitor(1);
  assert.deepEqual(scene.play(1280,720,16),[1280,720]);
  assert.deepEqual(scene.play(1280,720,72,90),[960,540]);
  scene.update.setMode('low');
  assert.deepEqual(scene.play(1920,1080,16,180),[960,540]);
  scene.update.setMode('auto');
  assert.deepEqual(scene.play(1280,720,16),[1280,720]);
});
