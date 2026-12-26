import assert from 'node:assert/strict';
import test from 'node:test';
import { Box3, BoxGeometry, Group, Matrix4, Mesh, Scene, Vector3 } from 'three';
import { createCampusGround } from './ground.js';
import { createCampusTraveler } from './mobility.js';
import { createMouseDriver } from './mouse-driver.js';
import { runningSpeed, walkingSpeed } from './walking-pace.js';
import { canDriveOnLand, isLand, residenceSite } from './geography.js';

test('the overhanging terrace extends travel only as far as its constructed edge', () => {
  const deck = [residenceSite.x+12,residenceSite.z-30];
  const inlet = [residenceSite.x+16,residenceSite.z-33];
  assert.equal(isLand(...deck),false);
  assert.equal(isLand(...inlet),false);
  assert.equal(canDriveOnLand(...deck),true);
  assert.equal(canDriveOnLand(...inlet),false);
});

test('only registered upward faces support the traveler, including a rotated ramp', () => {
  const ground = createCampusGround(), plot = new Group();
  plot.position.set(-17,0,32);
  plot.rotation.y = Math.PI/2;
  const base = new Mesh(new BoxGeometry(8,.4,6));
  const ramp = new Mesh(new BoxGeometry(3,.1,1));
  ramp.position.y = .75;
  ramp.rotation.z = .18;
  const canopy = new Mesh(new BoxGeometry(4,.3,4));
  canopy.position.y = 4;
  plot.add(base,ramp,canopy);
  ground.add(base); ground.add(ramp);
  const point = ramp.localToWorld(new Vector3(.7,.05,.2));
  assert.ok(Math.abs(ground.heightAt(point.x,point.z)-point.y)<1e-7);
  assert.ok(Math.abs(ground.heightAt(-15,32)-.2)<1e-7);
  assert.equal(ground.heightAt(-8,42),0);
});

function makeWalker(t) {
  const oldDocument = globalThis.document;
  const ctx = {beginPath(){}, ellipse(){}, fill(){}, fillText(){}, fillRect(){},
    createRadialGradient:() => ({addColorStop(){}})};
  globalThis.document = {createElement:() => ({getContext:() => ctx})};
  t.after(() => { if (oldDocument) globalThis.document=oldDocument; else delete globalThis.document; });
  const traveler = createCampusTraveler(new Scene(), [], () => true, {parkX:0,parkZ:0}, () => .36);
  assert.equal(traveler.setMode('walk'),true);
  traveler.reset(20,20,0);
  return traveler;
}

test('the first steps after a pause keep the pelvis moving without a crouch and rebound',t=>{
  const traveler=makeWalker(t), hip=traveler.root.getObjectByName('Campus traveller / walk');
  const point=new Vector3(), dt=1/60, forward={travelHeading:.3};
  for(const stopFrame of [132,141,150,158]) {
    traveler.reset(20,20,0);
    for(let frame=0;frame<104;frame++) traveler.update(dt,{travelHeading:.3+Math.PI/2});
    for(let frame=0;frame<30;frame++) traveler.update(dt);
    for(let frame=0;frame<stopFrame;frame++) traveler.update(dt,forward);
    for(let frame=0;frame<60;frame++) traveler.update(dt);
    let previous=hip.getWorldPosition(point).y;
    for(let frame=0;frame<100;frame++) {
      traveler.update(dt,forward);
      const y=hip.getWorldPosition(point).y;
      assert.ok(Math.abs(y-previous)<dt*.94,'the hips rebound as the second leg catches up');
      previous=y;
    }
  }
});

test('neither shoe passes through the other when pivoting or starting a side step', t => {
  const traveler=makeWalker(t);
  const shoes=traveler.root.getObjectByName('Student on foot').getObjectsByProperty('name','海岛步行鞋');
  assert.equal(shoes.length,2);
  // A solid region inside the actual sneaker between its heel and forefoot.
  const insideShoe=new Box3(new Vector3(-.052,-.055,-.04),new Vector3(.09,-.014,.04));
  const point=new Vector3(), relative=new Matrix4();
  for (const input of [{screenForward:0,back:true},{firstPersonHeading:0,left:true},{firstPersonHeading:0,right:true}]) {
    traveler.reset(20,20,0);
    for(let i=0;i<70;i++) {
      traveler.update(1/60,input);
      for (const shoe of shoes) shoe.updateWorldMatrix(true,false);
      for (const [j,shoe] of shoes.entries()) {
        relative.copy(shoes[1-j].matrixWorld).invert().multiply(shoe.matrixWorld);
        const vertices=shoe.geometry.attributes.position;
        for(let k=0;k<vertices.count;k+=7) {
          point.fromBufferAttribute(vertices,k).applyMatrix4(relative);
          assert.ok(!insideShoe.containsPoint(point),'a vertex of one shoe entered the other');
        }
      }
    }
  }
});

test('the first-person movement controller plants its support foot through a turn', t => {
  const traveler=makeWalker(t);
  const shoes = traveler.root.getObjectByName('Student on foot').getObjectsByProperty('name','海岛步行鞋');
  const feet = () => shoes.map(shoe => shoe.getWorldPosition(new Vector3()));
  assert.equal(shoes.length,2);
  assert.equal(traveler.root.position.y,.36);
  let previous=feet();
  for (let i=1;i<=5;i++) {
    traveler.update(1/60,{firstPersonHeading:i*.04,forward:true});
    const next=feet();
    const drift=next.map((p,j) => Math.hypot(p.x-previous[j].x,p.z-previous[j].z));
    assert.ok(Math.min(...drift)<.001);
    previous=next;
  }
  for (const [input,pace] of [[{forward:true},1.55],[{back:true},1.302],
    [{right:true},1.116],[{forward:true,right:true},1.333]]) {
    traveler.reset(20,20,0);
    for (let i=0;i<30;i++) traveler.update(1/60,{firstPersonHeading:0,...input});
    assert.ok(Math.abs(Math.abs(traveler.speed)-pace)<.001);
  }
  assert.equal(traveler.setMode('car'),true);
  assert.equal(traveler.root.position.y,.13);
});

test('walking eases into and out of pace and unloads before reversing',t=>{
  const traveler=makeWalker(t), dt=1/60;
  for(let tick=0;tick<12;tick++) traveler.update(dt,{screenForward:0,forward:true});
  assert.ok(traveler.speed>.65 && traveler.speed<.8);
  for(let tick=0;tick<24;tick++) traveler.update(dt,{screenForward:0,forward:true});
  const cruise=traveler.speed;
  assert.ok(cruise>=1.5 && cruise<=1.6);
  // Opening first-person view mid-stride preserves the current velocity.
  traveler.update(dt,{firstPersonHeading:0,forward:true});
  assert.ok(Math.abs(traveler.speed-cruise)<.001);
  let previous=0, minSpeed=cruise, elapsed=0;
  while(previous<Math.PI-.01 && elapsed<2) {
    traveler.update(dt,{screenForward:0,back:true});
    const yaw=traveler.root.rotation.y;
    assert.ok(yaw-previous<=4*dt && yaw>=previous);
    previous=yaw; elapsed+=dt;
    minSpeed=Math.min(minSpeed,Math.abs(traveler.speed));
  }
  assert.ok(elapsed>.72 && elapsed<1.2);
  assert.ok(minSpeed<.1);
  for(let tick=0;tick<30;tick++) traveler.update(dt,{screenForward:0,back:true});
  const release=traveler.root.position.clone();
  let braking=0;
  while(traveler.speed>.001 && braking<1) { traveler.update(dt,{}); braking+=dt; }
  assert.ok(braking>.25 && braking<.4);
  const stoppingDistance=release.distanceTo(traveler.root.position);
  assert.ok(stoppingDistance>.17 && stoppingDistance<.3);
});

test('looking around holds the planted body and right-click walking stops near its destination',t=>{
  const traveler=makeWalker(t), dt=1/60;
  const p=traveler.root.position, start=p.clone();
  for(let tick=0;tick<60;tick++) traveler.update(dt,{firstPersonHeading:.35});
  assert.equal(traveler.root.rotation.y,0);
  for(let tick=0;tick<100;tick++) traveler.update(dt,{firstPersonHeading:1.65});
  assert.ok(traveler.root.rotation.y>.7 && traveler.root.rotation.y<1.1);
  assert.equal(start.distanceTo(p),0);
  const route=createMouseDriver(traveler);
  route.setRoute([[20,20],[22,20],[22,23],[24,23]]);
  for(let tick=0;tick<700 && route.active;tick++) traveler.update(dt,route.update(dt));
  assert.equal(route.status,'arrived');
  assert.ok(Math.hypot(p.x-24,p.z-23)<.18);
  assert.ok(Math.abs(traveler.speed)<.08);
});

test('jogging is per route, eases into turns and stops at the same target at different frame rates',t=>{
  const walker=makeWalker(t), path=createMouseDriver(walker);
  const points=[[20,20],[33,20],[33,28],[39,28]];
  for (const fps of [15,30,60]){
    for (const jog of [true,false]){
      walker.reset(20,20,0);
      path.setRoute(points,jog ? {jog} : undefined);
      let peak=0, corner=0, frames=0;
      const p=walker.root.position;
      while(path.active && frames<fps*30){
        walker.update(1/fps,path.update(1/fps));
        if (Math.hypot(p.x-33,p.z-20)<.65) corner=Math.max(corner,Math.abs(walker.speed));
        peak=Math.max(peak,Math.abs(walker.speed));
        frames++;
      }
      assert.equal(path.status,'arrived',JSON.stringify({fps,jog,x:p.x,z:p.z,peak,corner,frames}));
      assert.ok(Math.hypot(p.x-39,p.z-28)<.18);
      assert.ok(Math.abs(peak-(jog?runningSpeed:walkingSpeed))<.001);
      assert.ok(corner>0 && corner<=walkingSpeed+.01);
      assert.ok(Math.abs(walker.speed)<.08);
      if(jog)assert.ok(frames/fps<13);
    }
  }
});

test('the rally car keeps four wheels on a sloping road when driven or parked', t => {
  const document=globalThis.document;
  const brush={beginPath(){},ellipse(){},fill(){},fillText(){},fillRect(){},
    createRadialGradient:()=>({addColorStop(){}})};
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if(document) globalThis.document=document; else delete globalThis.document;});
  const road=(x,z)=>.11+.10*x-.06*z;
  const scene=new Scene();
  const traveler=createCampusTraveler(scene,[],()=>true,{parkX:0,parkZ:0},road);
  function checkWheels() {
    const wheels=scene.getObjectsByProperty('name','Rally wheel carrier');
    assert.equal(wheels.length,4);
    for(const wheel of wheels) {
      const foot=wheel.localToWorld(new Vector3(0,-.29,0));
      assert.ok(Math.abs(road(foot.x,foot.z)-foot.y)<.002);
    }
  }
  checkWheels();
  traveler.reset(4,3,Math.PI*.34);
  traveler.update(.1,{forward:true});
  checkWheels();
  assert.equal(traveler.setMode('walk'),true);
  traveler.update(.1,{forward:true});
  checkWheels();
  assert.equal(traveler.setMode('car'),true);
  checkWheels();
});
