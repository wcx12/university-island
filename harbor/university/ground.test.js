import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Group, Mesh, Scene, Vector3 } from 'three';
import { createCampusGround } from './ground.js';
import { createCampusTraveler } from './mobility.js';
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

test('the first-person movement controller plants its support foot through a turn', t => {
  const oldDocument = globalThis.document;
  const ctx = {beginPath(){}, ellipse(){}, fill(){}, fillText(){}, fillRect(){},
    createRadialGradient:() => ({addColorStop(){}})};
  globalThis.document = {createElement:() => ({getContext:() => ctx})};
  t.after(() => { if (oldDocument) globalThis.document=oldDocument; else delete globalThis.document; });
  const traveler = createCampusTraveler(new Scene(), [], () => true, {parkX:0,parkZ:0}, () => .36);
  assert.equal(traveler.setMode('walk'),true);
  const shoes = traveler.root.getObjectByName('Student on foot').getObjectsByProperty('name','海岛步行鞋');
  const feet = () => shoes.map(shoe => shoe.getWorldPosition(new Vector3()));
  assert.equal(shoes.length,2);
  traveler.reset(20,20,0);
  assert.equal(traveler.root.position.y,.36);
  let previous=feet();
  for (let i=1;i<=5;i++) {
    traveler.update(1/60,{firstPersonHeading:i*.04,forward:true});
    const next=feet();
    const drift=next.map((p,j) => Math.hypot(p.x-previous[j].x,p.z-previous[j].z));
    assert.ok(Math.min(...drift)<.001);
    previous=next;
  }
  for (const [input,pace] of [[{forward:true},2.35],[{back:true},1.974],
    [{right:true},1.692],[{forward:true,right:true},2.021]]) {
    traveler.reset(20,20,0);
    for (let i=0;i<30;i++) traveler.update(1/60,{firstPersonHeading:0,...input});
    assert.ok(Math.abs(Math.abs(traveler.speed)-pace)<.001);
  }
  assert.equal(traveler.setMode('car'),true);
  assert.equal(traveler.root.position.y,.13);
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
