import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene} from 'three';
import {createCampusTraveler} from './mobility.js';
import {createElevenModel} from './eleven-model.js';
import {createElevenPickup} from './eleven-pickup.js';

test('a last pass records the actual palm contact, including reduced-motion play', t=>{
  const paint={beginPath(){},ellipse(){},fill(){},fillText(){},fillRect(){},clearRect(){},
    createRadialGradient:()=>({addColorStop(){}})};
  let reduced=false;
  const oldMedia=globalThis.matchMedia, oldDocument=globalThis.document;
  globalThis.matchMedia=()=>({get matches(){return reduced;}});
  globalThis.document={createElement:()=>({getContext:()=>paint})};
  t.after(()=>{
    if (oldDocument) globalThis.document=oldDocument; else delete globalThis.document;
    if (oldMedia) globalThis.matchMedia=oldMedia; else delete globalThis.matchMedia;
  });
  const scene=new Scene(), host=createElevenModel(scene,{x:-38.25,y:.06,z:21.75,yaw:1.37});
  const wing=host.root.position.clone();
  const traveler=createCampusTraveler(scene,[],()=>true,{parkX:0,parkZ:0},()=>.06);
  traveler.setMode('walk');
  let taps=0,elapsed=0,poseTime=0,pose='';
  const game=createElevenPickup({scene,host,traveler,lang:'en',hoop:{x:-37,y:3,z:15},onPalmTap:()=>taps++});
  t.after(()=>{game.dispose();host.dispose();});
  function advance(count) {
    const dt=1/30;
    for (let i=0;i<count;i++) {
      elapsed+=dt; traveler.update(dt,{});
      poseTime=pose===game.gesture ? poseTime+dt : 0;
      pose=game.gesture;
      host.update(elapsed,dt,{gesture:pose,gestureTime:poseTime,reducedMotion:reduced,
        ballVisible:game.ballVisible,palmTap:game.palmTarget,speed:game.walkSpeed});
      game.update(dt,{reduced});
    }
  }
  function pass() {
    game.describe().act(); advance(22);
    game.describe().choices.find(c=>c.id==='eleven-last-pass').act();
    advance(22);
    assert.ok(game.returnSpot);
  }
  function checkBackOnWing() {
    assert.equal(game.gesture,'dribble');
    assert.ok(wing.distanceTo(host.root.position)<.00001);
  }
  traveler.root.position.set(-36,.06,22.2);
  pass(); traveler.root.position.x+=1; advance(5);
  assert.equal(taps,0); checkBackOnWing();
  for (const quiet of [false,true]) {
    reduced=quiet;
    const before=taps;
    pass(); assert.equal(taps,before); advance(150);
    assert.equal(taps,before+1); checkBackOnWing();
  }
});
