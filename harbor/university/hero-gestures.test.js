import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Vector3} from 'three';
import {createGestureTrack} from './hero-gestures.js';
import {createTravelModels} from './travel-models.js';

const world=node=>node.getWorldPosition(new Vector3());
const dt=1/60;

test('a wave opens the right hand beside the smile, then releases before a watch check',()=>{
  const models=createTravelModels();
  const right=models.walk.getObjectByName('hero-hand-relaxed+z');
  const left=models.walk.getObjectByName('hero-hand-relaxed-z');
  const face=models.walk.getObjectByName('hero-face');
  const watch=left.parent.getObjectByName('Hero · left wristwatch');
  const eyes=()=>models.getEyePosition('walk',new Vector3());
  const shoes=models.walk.getObjectsByProperty('name','海岛步行鞋');
  const start=shoes.map(world);
  assert.equal(models.gesture('no-such-clip'),false);
  assert.ok(models.gesture('wave'));
  let min=Infinity,max=-Infinity;
  for(let i=0;i<71;i++) {
    models.animate('walk',dt,0);
    if(i<26) continue;
    const p=world(right);
    assert.ok(p.y>eyes().y-.12 && p.z>.36);
    assert.ok(right.morphTargetInfluences[1]>.98 && face.morphTargetInfluences[1]>.98);
    min=Math.min(min,p.z);
    max=Math.max(max,p.z);
  }
  assert.ok(max-min>.15);
  assert.ok(models.gesture('watch'));
  let last=world(right);
  for(let i=0;i<70;i++) {
    models.animate('walk',dt,0);
    const next=world(right);
    assert.ok(last.distanceTo(next)<.23,'no instant arm swap');
    last=next;
  }
  assert.equal(models.activeGesture,'watch');
  assert.equal(face.morphTargetInfluences[1],0);
  assert.ok(watch.getWorldDirection(new Vector3()).dot(eyes().sub(world(watch)).normalize())>.90);
  assert.ok(world(left).y>1.46);
  for(let i=0;i<120;i++) models.animate('walk',dt,0);
  assert.equal(models.activeGesture,null);
  assert.equal(models.getFirstPersonHead('walk').userData.manualGesture,null);
  shoes.forEach((shoe,i)=>assert.ok(world(shoe).distanceTo(start[i])<1e-6));
});

test('a stretch raises two hands, walking cancels it and a seated pose clears the bag',()=>{
  const models=createTravelModels();
  const hands=['-z','+z'].map(side=>models.walk.getObjectByName('hero-hand-relaxed'+side));
  assert.ok(models.gesture('stretch'));
  for(let i=0;i<78;i++) models.animate('walk',dt,0);
  const eyes=models.getEyePosition('walk',new Vector3());
  for(const hand of hands) assert.ok(world(hand).y>eyes.y+.22);
  for(let i=0;i<24;i++) models.animate('walk',dt,1.55);
  assert.equal(models.activeGesture,null);
  for(const hand of hands) assert.equal(hand.morphTargetInfluences[1],0);
  const harness=models.walk.getObjectByName('Campus satchel');
  assert.ok(harness.visible);
  models.sit(.48,dt);
  assert.equal(harness.visible,false);
  models.reset('walk');
  assert.ok(harness.visible);
});

test('idle attention respects reduced motion, travel and manually activated gestures',()=>{
  const track=createGestureTrack();
  assert.equal(track.step(30,false,true),null);
  assert.equal(track.step(30,true,false),null);
  for(let i=0;i<225;i++) track.step(.1,false,false);
  const auto=track.step(.1,false,false);
  assert.ok(auto.automatic && auto.id==='watch');
  track.reset();
  assert.ok(track.play('wave'));
  assert.equal(track.step(.1,false,true).automatic,false);
});

test('a long portrait sitting keeps eye contact until a deliberate gesture',()=>{
  const models=createTravelModels();
  for (let i=0;i<240;i++) {
    models.animate('walk',.1,0,0,0,{studio:true});
    assert.equal(models.activeGesture,null);
  }
  assert.ok(models.gesture('wave'));
  models.animate('walk',.1,0,0,0,{studio:true});
  assert.equal(models.activeGesture,'wave');
});
