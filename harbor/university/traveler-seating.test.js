import test from 'node:test';
import assert from 'node:assert/strict';
import { Box3, Scene, Vector3 } from 'three';
import { createCampusTraveler } from './mobility.js';
import { createFirstPersonCamera } from './first-person-camera.js';
import { runningSpeed, walkingSpeed } from './walking-pace.js';

function makeTraveler(t, floor, obstacles = []) {
  const previous = globalThis.document;
  const brush = {beginPath(){},ellipse(){},fill(){},fillText(){},fillRect(){},
    createRadialGradient:()=>({addColorStop(){}})};
  globalThis.document = {createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if (previous) globalThis.document=previous; else delete globalThis.document;});
  return createCampusTraveler(new Scene(),obstacles,()=>true,{parkX:0,parkZ:0},floor);
}

function lowestVertex(mesh) {
  mesh.updateWorldMatrix(true,false);
  const point = new Vector3(), position = mesh.geometry.attributes.position;
  let low = Infinity;
  for (let i=0;i<position.count;i++) {
    point.fromBufferAttribute(position,i).applyMatrix4(mesh.matrixWorld);
    low = Math.min(low,point.y);
  }
  return low;
}

test('sprint follows the controls, respects walls, and does not speed up auto walking',t=>{
  const wall={x:18,z:12,halfX:.18,halfZ:1};
  const traveler=makeTraveler(t,()=>0,[wall]),dt=1/60;
  assert.equal(traveler.gesture('wave'),false);
  traveler.setMode('walk');
  traveler.reset(12,12);
  assert.ok(traveler.gesture('wave'));
  for (let n=0;n<76;n++) traveler.update(dt,{forward:true,screenForward:0,run:true});
  assert.ok(Math.abs(traveler.speed-runningSpeed)<1e-6);
  assert.equal(traveler.activeGesture,null);
  assert.equal(traveler.gesture('watch'),false);
  for (let n=0;n<80;n++) traveler.update(dt,{forward:true,firstPersonHeading:0,run:true});
  assert.equal(traveler.speed,0);
  assert.ok(traveler.root.position.x>17 && traveler.root.position.x<=17.55);
  traveler.reset(12,12);
  for (let n=0;n<80;n++) traveler.update(dt,{travelHeading:0,travelSpeed:runningSpeed,run:true});
  assert.ok(Math.abs(traveler.speed-walkingSpeed)<1e-6);
  traveler.reset(12,12);
  for (let n=0;n<76;n++) traveler.update(dt,{forward:true,firstPersonHeading:0,run:true});
  assert.ok(Math.abs(traveler.speed-runningSpeed)<1e-6);
  for (let n=0;n<60;n++) traveler.update(dt,{firstPersonHeading:0,run:true});
  assert.equal(traveler.speed,0);
});

test('a real contact height positions the pointing fingertip on the target, also after sitting',t=>{
  const traveler=makeTraveler(t,()=>.32),dt=1/60;
  traveler.setMode('walk');
  const model=traveler.root.getObjectByName('Student on foot');
  const hand=model.getObjectByName('hero-hand-relaxed+z');
  const touch=()=>hand.localToWorld(new Vector3(.036,-.118,-.001));
  for(const [height,yaw] of [[.83,0],[1.36,.72],[1.97,-1.13],[1.25,-2.2]]) {
    traveler.reset(12,12,yaw);
    const goal=new Vector3(12+.66*Math.cos(yaw),.32+height,12-.66*Math.sin(yaw));
    assert.ok(traveler.reachToward(goal.x,goal.z,goal.y));
    for(let n=0;n<20;n++) traveler.update(dt);
    assert.ok(hand.morphTargetInfluences[2]>.99);
    assert.ok(touch().distanceTo(goal)<.012);
    for(let n=0;n<32;n++) traveler.update(dt);
    assert.equal(hand.morphTargetInfluences[2],0);
  }
  assert.ok(traveler.sitAt(12,12,0,.48));
  assert.equal(traveler.gesture('stretch'),false);
  traveler.reachToward(12.68,12.12,1.34);
  for(let i=0;i<21;i++) traveler.update(dt);
  assert.ok(touch().distanceTo(new Vector3(12.68,1.34,12.12))<.012);
  assert.equal(traveler.isSeated,true);
});

test('after strafing, the reaching arm and the planted body face the interaction in the world', t=>{
  const traveler=makeTraveler(t,()=>0), dt=1/60;
  traveler.setMode('walk');
  const model=traveler.root.getObjectByName('Student on foot');
  const wrist=model.getObjectByName('hero-hand-relaxed+z'), shoulder=wrist.parent.parent;
  const shoes=model.getObjectsByProperty('name','海岛步行鞋');
  const angle=value=>Math.atan2(Math.sin(value),Math.cos(value));
  for(const [side,targetYaw] of [['left',0],['right',0],['left',-2.8],['right',2.8]]) {
    traveler.reset(12,12,0);
    for(let n=0;n<100;n++) traveler.update(dt,{firstPersonHeading:0,[side]:true});
    for(let n=0;n<35;n++) traveler.update(dt,{firstPersonHeading:0});
    const origin=traveler.root.position.clone();
    const target=origin.clone().add(new Vector3(Math.cos(targetYaw),0,-Math.sin(targetYaw)).multiplyScalar(.7));
    let previous=model.rotation.y, longest=0, pointingError=Infinity;
    assert.ok(Math.abs(previous)>1.25);
    traveler.reachToward(target.x,target.z);
    for(let n=0;n<125;n++) {
      traveler.update(dt);
      const facing=traveler.root.rotation.y+model.rotation.y;
      assert.ok(Math.abs(angle(facing-previous))<3.81*dt);
      assert.ok(Math.min(...shoes.map(lowestVertex))<.003,'a shoe stays supported throughout the turn');
      const arm=wrist.getWorldPosition(new Vector3()).sub(shoulder.getWorldPosition(new Vector3()));
      const extended=Math.hypot(arm.x,arm.z);
      if(extended>longest) {
        longest=extended;
        pointingError=Math.abs(angle(Math.atan2(-arm.z,arm.x)-targetYaw));
      }
      previous=facing;
    }
    assert.ok(longest>.40 && pointingError<.05);
    assert.ok(Math.abs(angle(previous-targetYaw))<1e-5);
    assert.ok(traveler.root.position.distanceTo(origin)<1e-8);
  }
});

test('a reach can be interrupted by walking and reduced motion aligns a side stance immediately', t=>{
  const traveler=makeTraveler(t,()=>0), dt=1/60;
  traveler.setMode('walk');
  traveler.reset(12,12,0);
  const model=traveler.root.getObjectByName('Student on foot');
  for(let n=0;n<100;n++) traveler.update(dt,{firstPersonHeading:0,right:true});
  traveler.reachToward(10,13);
  traveler.update(dt);
  const x=traveler.root.position.x;
  for(let n=0;n<12;n++) traveler.update(dt,{firstPersonHeading:0,forward:true});
  assert.ok(traveler.root.position.x>x+.04);
  for(let n=0;n<90;n++) traveler.update(dt,{firstPersonHeading:0,left:true});
  assert.ok(model.rotation.y>1.25);
  const original=globalThis.matchMedia;
  globalThis.matchMedia=()=>({matches:true});
  t.after(()=>{if(original) globalThis.matchMedia=original; else delete globalThis.matchMedia;});
  const {x:cx,z:cz}=traveler.root.position;
  traveler.reachToward(cx,cz-1);
  assert.equal(model.rotation.y,0);
  assert.ok(Math.abs(traveler.root.rotation.y-Math.PI/2)<1e-8);
});

test('a rotated chair supports the pelvis and both shoes, including a step under just one foot', t=>{
  // At a quarter turn the traveler's right/left map to positive/negative X.
  const floor=(x,z)=>x>12.05 && z<14.8 ? .48 : .28;
  const traveler=makeTraveler(t,floor);
  traveler.setMode('walk');
  traveler.reset(12.7,15.9,.37);
  const standing=traveler.getEyePosition(new Vector3());
  const yaw=Math.PI/2, height=.48;
  assert.equal(traveler.sitAt(12,15,yaw,height),true);
  const rig=traveler.root.getObjectByName('Campus traveller / walk');
  const waistband=rig.children[0].children[0];
  assert.ok(Math.abs(lowestVertex(waistband)-(.28+height))<.0001);
  const shoes=rig.getObjectsByProperty('name','海岛步行鞋');
  assert.equal(shoes.length,2);
  for (const shoe of shoes) {
    const ankle=shoe.getWorldPosition(new Vector3());
    const knee=shoe.parent.getWorldPosition(new Vector3());
    assert.ok(knee.y-ankle.y>.34);
    assert.ok(knee.z<14.66);
    const sole=lowestVertex(shoe), expected=floor(ankle.x,ankle.z);
    assert.ok(Math.abs(sole-expected)<.001,`seated shoe at ${sole} on floor at ${expected}`);
  }
  const seated=traveler.getEyePosition(new Vector3());
  assert.ok(standing.y-seated.y>.40);
  const view=createFirstPersonCamera(traveler);
  const camera=view.update(traveler,1.25,1/60,false,{yaw:.21,pitch:0});
  assert.ok(camera.position.distanceTo(seated)<1e-7);
  const axis=camera.getWorldDirection(new Vector3());
  assert.ok(Math.abs(Math.atan2(-axis.z,axis.x)-yaw-.21)<1e-7);
  traveler.stop();
  traveler.reachToward(50,30);
  traveler.update(.1,{turningHead:true});
  assert.ok(traveler.isSeated);
  assert.equal(traveler.root.rotation.y,yaw);
  assert.ok(traveler.standUp());
  assert.ok(traveler.root.position.distanceTo(new Vector3(12.7,.28,15.9))<1e-7);
  assert.ok(traveler.getEyePosition(new Vector3()).y-seated.y>.40);
});

test('blocked seats are rejected and leaving a seat resumes movement from the clear approach',t=>{
  const traveler=makeTraveler(t,()=>.18,[{x:10,z:10,halfX:.65,halfZ:.65}]);
  assert.equal(traveler.sitAt(14,13,0,.50),false);
  assert.ok(traveler.setMode('walk'));
  traveler.reset(12,11,0);
  assert.equal(traveler.sitAt(10,10,0,.50),false);
  assert.equal(traveler.sitAt(NaN,13,0,.50),false);
  assert.ok(traveler.sitAt(12,12,.2,.50));
  traveler.update(1/60,{travelHeading:0,travelSpeed:1});
  assert.equal(traveler.isSeated,false);
  assert.ok(traveler.root.position.x>12);
  assert.equal(traveler.root.position.z,11);
  const approachX=traveler.root.position.x;
  assert.ok(traveler.sitAt(12,12,.2,.50));
  assert.ok(traveler.setMode('bike'));
  assert.equal(traveler.isSeated,false);
  assert.equal(traveler.root.position.z,11);
  assert.equal(traveler.root.position.x,approachX);
  traveler.setMode('walk');
  assert.ok(traveler.sitAt(12,12,.2,.50));
  traveler.reset(20,21,.5);
  assert.equal(traveler.isSeated,false);
  assert.equal(traveler.root.position.z,21);
});

test('a solid chair admits the seated pose and has a walkable exit when the approach closes',t=>{
  const chair={x:12,z:15,halfX:.32,halfZ:.35};
  const door={x:12,z:16.1,halfX:.45,halfZ:.09,openToPedestrians:true};
  const traveler=makeTraveler(t,()=>.18,[chair,door]);
  traveler.setMode('walk');
  traveler.reset(door.x,door.z,.31);
  assert.equal(traveler.canWalkAt(chair.x,chair.z),false);
  assert.ok(traveler.sitAt(chair.x,chair.z,0,.55,{support:chair,exit:{x:13,z:15}}));
  assert.equal(traveler.canWalkAt(chair.x,chair.z),false,'the seat stays solid to everyone else');
  door.openToPedestrians=false;
  assert.ok(traveler.standUp());
  assert.equal(traveler.root.position.x,13);
  assert.equal(traveler.root.position.z,15);
});

test('a sunbed supports a reclining body and keeps its low pool view through head turns',t=>{
  const bed={x:12,z:15,halfX:.75,halfZ:1.19};
  const traveler=makeTraveler(t,()=>.18,[bed]);
  const yaw=Math.PI/2, height=.442, cushion=.18+height;
  assert.equal(traveler.reclineAt(12,14.98,yaw,height,{support:bed}),false);
  traveler.setMode('walk');
  traveler.reset(13.15,15,.22);
  assert.equal(traveler.reclineAt(12,14.98,yaw,height),false);
  assert.ok(traveler.reclineAt(12,14.98,yaw,height,{support:bed,exit:{x:13.1,z:15}}));
  traveler.stop();
  traveler.update(1/60,{turningHead:true});
  assert.ok(traveler.isReclining && traveler.isSeated);
  const body=traveler.root.getObjectByName('Campus traveller / walk');
  const hem=body.getObjectsByProperty('isMesh',true).filter(mesh=>mesh.userData.seatedHem);
  assert.ok(hem.length && hem.every(mesh=>mesh.morphTargetInfluences[0]>0 && mesh.morphTargetInfluences[0]<1));
  const eyes=traveler.getEyePosition(new Vector3());
  assert.ok(eyes.z>15.65 && eyes.z<16);
  assert.ok(eyes.y>cushion+.43 && eyes.y<cushion+.62);
  for(const shoe of body.getObjectsByProperty('name','海岛步行鞋')) {
    const ankle=shoe.getWorldPosition(new Vector3()), knee=shoe.parent.getWorldPosition(new Vector3());
    assert.ok(ankle.z<14.25 && ankle.z>13.95);
    assert.ok(knee.y>ankle.y+.22);
    assert.ok(Math.abs(lowestVertex(shoe)-cushion)<.025);
  }
  const cam=createFirstPersonCamera(traveler);
  const shot=cam.update(traveler,1.6,1/60,false,{yaw:0,pitch:0});
  const direction=shot.getWorldDirection(new Vector3());
  assert.ok(shot.position.distanceTo(eyes)<1e-7);
  assert.ok(direction.y>.04 && direction.y<.12 && direction.z<-.98);
  traveler.update(1/60,{forward:true,firstPersonHeading:0});
  assert.equal(traveler.isReclining,false);
  assert.equal(traveler.isSeated,false);
  assert.ok(hem.every(mesh=>mesh.morphTargetInfluences[0]===0),'jacket hem drops back after standing up');
  assert.ok(traveler.root.position.x>13.14 && traveler.canWalkAt(traveler.root.position.x,traveler.root.position.z));
  assert.ok(traveler.getEyePosition(new Vector3()).y>eyes.y+.80);
});

test('the upstairs bed keeps the head on its pillow and socked heels on the duvet until the player rises',t=>{
  const floor=4.38,bed={x:-12.25,z:-9.35,halfX:1.97,halfZ:1.40};
  const x=-11.724,z=-9.43,yaw=Math.PI/2;
  const traveler=makeTraveler(t,()=>.18,[bed]);
  traveler.setMode('walk');
  traveler.reset(-9.85,z);
  traveler.setStorey(4.20);
  const rig=traveler.root.getObjectByName('Campus traveller / walk');
  const shoes=rig.getObjectsByProperty('name','海岛步行鞋'), footwear=shoes.map(s=>s.geometry);
  const head=rig.getObjectByName('Hero head');
  const eyes=head.getObjectByName('hero-eyes');
  assert.equal(traveler.wakeInBed(),false);
  assert.equal(traveler.lieDownAt(x,z,yaw,.61),false,'the bed stays solid to standing visitors');
  assert.ok(traveler.lieDownAt(x,z,yaw,.61,{support:bed,exit:{x:-9.85,z}}));
  traveler.stop();
  for(let i=0;i<20;i++) traveler.update(.1,{turningHead:true});
  assert.ok(traveler.isLyingDown && traveler.isSeated && !traveler.isReclining);
  assert.equal(eyes.morphTargetInfluences[0],1);
  assert.equal(traveler.walkingStoreyHeight,floor);
  rig.updateWorldMatrix(true,true);
  const bounds=new Box3().setFromObject(head,true);
  assert.ok(bounds.min.y>floor+.74 && bounds.min.y<floor+.84);
  assert.ok(bounds.max.z<bed.z+1.20 && bounds.getCenter(new Vector3()).z>bed.z+.65);
  shoes.forEach((shoe,i)=>{
    assert.notEqual(shoe.geometry,footwear[i]);
    assert.ok(Math.abs(lowestVertex(shoe)-(floor+.63))<.026);
    const sole=new Box3().setFromObject(shoe,true);
    assert.ok(sole.min.z>bed.z-1.22);
  });
  const eye=traveler.getEyePosition(new Vector3());
  assert.ok(traveler.wakeInBed() && eyes.visible && traveler.isLyingDown);
  assert.equal(eyes.morphTargetInfluences[0],0);
  assert.ok(traveler.getEyePosition(new Vector3()).distanceTo(eye)<1e-7);
  const camera=createFirstPersonCamera(traveler).update(traveler,1.6,.016,false,{yaw:0,pitch:0});
  assert.ok(camera.position.distanceTo(eye)<1e-7 && eye.y>floor+1 && eye.y<floor+1.15);
  assert.ok(camera.getWorldDirection(new Vector3()).z<-.97,'eyes face the glazing at the foot of the bed');
  traveler.update(1/60,{travelHeading:0,travelSpeed:1});
  assert.ok(!traveler.isLyingDown && !traveler.isSeated);
  assert.ok(traveler.root.position.x>-9.85 && traveler.root.position.y===floor);
  shoes.forEach((shoe,i)=>assert.equal(shoe.geometry,footwear[i]));
  assert.ok(traveler.lieDownAt(x,z,yaw,.61,{support:bed}));
  assert.equal(eyes.visible,false);
  assert.ok(traveler.standUp());
  assert.ok(eyes.visible && traveler.canWalkAt(traveler.root.position.x,traveler.root.position.z));
  shoes.forEach((shoe,i)=>assert.equal(shoe.geometry,footwear[i]));
});

test('a lift keeps the eyes, walking feet and seats on the selected storey until exit or reset',t=>{
  const wall={x:12,z:11,halfX:.5,halfZ:.3,enabled:false};
  const traveler=makeTraveler(t,()=>.37,[wall]);
  assert.equal(traveler.setStorey(4.6),false);
  traveler.setMode('walk');
  traveler.reset(10,11);
  const eye=()=>traveler.getEyePosition(new Vector3()).y;
  const standingEye=eye();
  assert.equal(traveler.canWalkAt(wall.x,wall.z),true);
  assert.equal(traveler.setStorey(4.6),true);
  wall.enabled=true;
  assert.equal(traveler.canWalkAt(wall.x,wall.z),false);
  assert.ok(Math.abs(eye()-standingEye-(4.78-.37))<.001);
  assert.equal(traveler.setMode('car'),false);
  assert.equal(traveler.setMode('bike'),false);
  traveler.update(.1,{firstPersonHeading:0,forward:true});
  assert.ok(traveler.root.position.x>10);
  assert.ok(Math.abs(traveler.root.position.y-4.78)<.001);
  assert.ok(traveler.sitAt(9,12,.4,.50));
  assert.equal(traveler.setStorey(-3.1),false);
  for(const shoe of traveler.root.getObjectByName('Campus traveller / walk').getObjectsByProperty('name','海岛步行鞋')) {
    assert.ok(Math.abs(lowestVertex(shoe)-4.78)<.001);
  }
  assert.ok(traveler.standUp());
  assert.equal(traveler.setStorey(-3.1,.2),true);
  assert.ok(Math.abs(traveler.root.position.y+2.9)<.001);
  assert.equal(traveler.setStorey(Infinity),false);
  assert.equal(traveler.setStorey(3,null),false);
  assert.ok(traveler.setStorey(0));
  assert.equal(traveler.walkingStoreyHeight,.18);
  assert.equal(traveler.setMode('bike'),false);
  assert.ok(traveler.setStorey(null));
  assert.equal(traveler.walkingStoreyHeight,null);
  assert.equal(traveler.root.position.y,.37);
  assert.ok(traveler.setStorey(4.6));
  traveler.reset(17,19);
  assert.equal(traveler.root.position.y,.37);
  assert.ok(traveler.setMode('bike'));
});
