import test from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Scene} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {addAcademics} from './academics.js';
import {architecturalOcclusion} from './architectural-occlusion.js';
import {stops} from './content.js';
import {isLand,roadDistance} from './geography.js';
import {visiblePhotoDetails} from './photo-landmarks.js';

function academicScene(t) {
  const previous=globalThis.document;
  // Supply canvas paint operations without requiring WebGL for ray tests.
  const brush=new Proxy({},{get:(target,key)=>target[key]??(()=>({addColorStop(){}}))});
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if (previous) globalThis.document=previous; else delete globalThis.document;});
  const scene=new Scene();
  const {obstacles}=buildLandmarks(scene,stops,[addAcademics],48,null,architecturalOcclusion);
  scene.updateMatrixWorld(true);
  return {scene,obstacles};
}

test('enlarged north wings have solid footprints and keep the road and study exhibits open',t=>{
  const {obstacles}=academicScene(t);
  const contains=(x,z,r=0)=>obstacles.some(b=>Math.abs(b.x-x)<b.halfX+r && Math.abs(b.z-z)<b.halfZ+r);
  for (const [x,z] of [[9,-50.2],[-37,-66.9],[-30.6,-64],[115,-46]]) assert.ok(contains(x,z));
  for (const [x,z] of [[9,-39],[2.73,-41.64],[9,-42.8],[15.65,-51.25],[-37,-55],[-38.48,-58.5],[115,-34],[115,-38.5]]) {
    assert.equal(contains(x,z,.27),false,'clear walking point at '+[x,z]);
  }
  for (const b of obstacles) for (const sx of [-1,0,1]) for (const sz of [-1,0,1]) {
    const x=b.x+b.halfX*sx, z=b.z+b.halfZ*sz;
    assert.ok(isLand(x,z) && roadDistance(x,z)>2.625,'avoid lane at '+[x,z]);
  }
});

test('the photo hunt still sees the nine original stone-arch points from the library entrance',t=>{
  const {scene}=academicScene(t);
  const stop=stops.find(stop=>stop.id==='library');
  const camera=new PerspectiveCamera(68,1280/780,.1,300);
  camera.position.set(stop.x+.01,2.19,stop.z+4.435);
  camera.rotation.x=.21;
  camera.updateMatrixWorld(true);
  const points=visiblePhotoDetails({stop,camera,scene,width:1280,height:780});
  assert.equal(points.length,9);
});
