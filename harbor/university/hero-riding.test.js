import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Vector3} from 'three';
import {createFirstPersonCamera} from './first-person-camera.js';
import {createHeroRig} from './hero-rig.js';
import {createHeroBicycle} from './hero-bike.js';
import {createHeroCockpit} from './hero-cockpit.js';
import {createTravelModels} from './travel-models.js';

const dt=1/60,level={yaw:0,pitch:0};

test('both grips, both wheel contact points and the road fit the default riding view',()=>{
  const bike=createHeroBicycle(), rig=createHeroRig('bike'), root=new Group();
  root.add(bike.frame);
  bike.frame.add(rig.root);
  const rider={root,mode:'bike',getEyePosition:rig.getEyePosition,firstPersonHead:rig.head};
  const chassis=new Group();
  const car={root:chassis,mode:'car',...createHeroCockpit(chassis)};
  car.pose(0);
  const wheel=chassis.getObjectByName('Steering wheel');
  for (const aspect of [390/844,1,16/9]) for(const moving of [0,1]) {
    const rest=1-moving;
    bike.frame.rotation.x=.045*rest;
    rig.poseBike(bike,0,moving,0,rest);
    rider.speed=moving*4;
    for(const person of [rider,car]) {
      const lens=createFirstPersonCamera(person).update(person,aspect,dt,false,level);
      const points=person===rider
        ? bike.grips.map(g=>g.getWorldPosition(new Vector3()))
        : [-1,1].map(s=>wheel.localToWorld(new Vector3(0,.013,s*.125)));
      for(const point of points) {
        point.project(lens);
        assert.ok(Math.abs(point.x)<.95 && point.y>-.90 && point.y<0 && Math.abs(point.z)<1,
          person.mode+' loses contact at '+aspect);
      }
      const road=new Vector3(9,0,0).project(lens);
      assert.ok(Math.abs(road.x)<.25 && road.y<.5 && road.y>0);
    }
  }
});

test('brake levers close about their pivots on deceleration and release while coasting',()=>{
  const bike=createHeroBicycle();
  const left=bike.fork.getObjectByName('Left brake lever'), right=bike.fork.getObjectByName('Right brake lever');
  const pivot=left.position.clone();
  let speed=5;
  bike.brake(speed,0);
  for (let i=0;i<12;i++) bike.brake(speed-=dt*2.2,dt);
  assert.equal(left.rotation.y,0);
  for (let i=0;i<10;i++) bike.brake(speed-=dt*10,dt);
  assert.ok(left.rotation.y>.19 && left.rotation.y===-right.rotation.y);
  assert.equal(left.position.distanceTo(pivot),0);
  for (let i=0;i<60;i++) bike.brake(speed,dt);
  assert.ok(Math.abs(left.rotation.y)<.00001);
  bike.brake(0,0);
  assert.equal(left.rotation.y,0);
});

test('head stabilisation does not smooth the travelled distance or interpolate across a teleport',()=>{
  const root=new Group(), point=new Vector3(.1,2,0);
  const player={root,mode:'walk',getEyePosition:v=>root.localToWorld(v.copy(point))};
  const view=createFirstPersonCamera(player), lens=view.update(player,1,dt,false,level);
  root.position.set(.5,.15,0);
  view.update(player,1,dt,false,level);
  assert.ok(lens.position.distanceTo(new Vector3(.6,2.15,0))<1e-8);
  point.z=.05;
  view.update(player,1,dt,false,level);
  assert.ok(lens.position.z>0 && lens.position.z<.01);
  root.position.set(30,.2,-10);
  view.update(player,1,dt,false,level);
  assert.ok(lens.position.distanceTo(player.getEyePosition(new Vector3()))<1e-8);
});

test('manual watch glance follows the crystal, respects input and restores the original view',()=>{
  const models=createTravelModels(),root=new Group();
  root.add(models.walk);
  const player={root,mode:'walk',firstPersonHead:models.getFirstPersonHead('walk'),
    getEyePosition:p=>models.getEyePosition('walk',p)};
  const timer=root.getObjectByName('Hero · left wristwatch');
  const view=createFirstPersonCamera(player), look={yaw:.17,pitch:.13};
  root.rotation.y=3.09;
  const lens=view.update(player,1.6,dt,false,look);
  const original=lens.getWorldDirection(new Vector3());
  function step(frames,reduced=false) {
    for(let i=0;i<frames;i++){
      models.animate('walk',dt,0);
      view.update(player,1.6,dt,reduced,look);
    }
  }
  models.gesture('watch'); step(56);
  const face=timer.localToWorld(new Vector3(0,0,.043)).project(lens);
  assert.ok(Math.hypot(face.x,face.y)<.12 && lens.fov<=45,'centre the visible dial');
  step(80);
  assert.ok(original.distanceTo(lens.getWorldDirection(new Vector3()))<1e-7);
  assert.deepEqual(look,{yaw:.17,pitch:.13});
  models.gesture('watch'); step(52);
  look.yaw+=.25;
  step(22);
  assert.ok(lens.fov>67 && lens.getWorldDirection(new Vector3()).y>.05);
  step(70);
  models.gesture('watch'); step(55,true);
  assert.equal(lens.fov,68);
  assert.ok(lens.getWorldDirection(new Vector3()).y>.05);
});
