import test from 'node:test';
import assert from 'node:assert/strict';
import {createCampusBumps} from './campus-bumps.js';

const frameTime = 1/30;

function campus({startX=-5, startZ=0, yaw=0, fixed=false, canLand=()=>true}={}) {
  const position = {x:0,z:0};
  const frames = [], landings = [], hits = [];
  const actor = {
    id:'neighbour', position:()=>position, radius:.3, returnToSpot:fixed,
    pose(frame) {
      frames.push({...frame});
      Object.assign(position,{x:frame.x,z:frame.z});
    },
    finish(point) {
      landings.push({...point});
      Object.assign(position,point);
    },
  };
  const targets = [actor];
  const traveler = {root:{position:{x:startX,z:startZ},rotation:{y:yaw}},mode:'car',speed:0,maxSpeed:9};
  const flags = {active:true,paused:false,reducedMotion:false};
  const bumps = createCampusBumps({targets:()=>targets,canLand,onBump:target=>hits.push(target.id)});
  function sample(dt=frameTime) { bumps.update(dt,traveler,flags); }
  function travel(speed,seconds,dt=frameTime) {
    traveler.speed=speed;
    for (let i=0;i<Math.ceil(seconds/dt);i++) {
      traveler.root.position.x+=Math.cos(traveler.root.rotation.y)*speed*dt;
      traveler.root.position.z-=Math.sin(traveler.root.rotation.y)*speed*dt;
      sample(dt);
    }
  }
  sample();
  return {actor,targets,traveler,flags,bumps,frames,landings,hits,position,sample,travel};
}

test('a moving front or rear bumper launches along the actual direction of travel',()=>{
  for (const [yaw,speed,dt] of [[0,8,1/60],[0,-4,.1],[Math.PI/2,8,.1]]) {
    const dx=Math.cos(yaw)*Math.sign(speed), dz=-Math.sin(yaw)*Math.sign(speed);
    const sim=campus({startX:-dx*5,startZ:-dz*5,yaw});
    sim.travel(speed,2,dt);
    sim.travel(0,5);
    assert.deepEqual(sim.hits,['neighbour']);
    const air=sim.frames.filter(frame=>frame.phase==='air');
    assert.ok(air.some(frame=>frame.lift>.15));
    assert.ok(air[0].dirX*dx+air[0].dirZ*dz>.5);
    assert.ok(sim.frames.some(frame=>frame.phase==='recover'));
    assert.equal(sim.landings.length,1);
    const end=sim.landings[0];
    assert.ok(end.x*dx+end.z*dz>.1);
  }
});

test('a sideways-moving pedestrian can graze a rounded bumper between two clear sampled poses',()=>{
  const sim=campus({startX:-1.51,startZ:-.78});
  // The car advances .44 units while the pedestrian sidesteps .15. At the
  // samples the disc clears the corner and then the side, but midway it clips
  // the front corner. Endpoint-only collision checks miss this contact.
  sim.position.z=.15;
  sim.traveler.root.position.x+=.44;
  sim.traveler.speed=5.5;
  sim.sample(.08);
  assert.deepEqual(sim.hits,['neighbour']);
});

test('passing beside someone, creeping, or revving against an obstruction never launches them',()=>{
  const side=campus({startZ:2});
  side.travel(8,1.5);
  assert.equal(side.hits.length,0);
  const creep=campus();
  creep.travel(1,10);
  assert.equal(creep.hits.length,0);
  const parked=campus({startX:-.75});
  parked.traveler.speed=8;
  for (let i=0;i<20;i++) parked.sample();
  assert.equal(parked.hits.length,0);
  const hidden=campus();
  hidden.actor.available=()=>false;
  hidden.travel(7,1.5);
  assert.equal(hidden.hits.length,0);
});

test('switching modes, teleports, pausing, and resetting cannot create a swept hit',()=>{
  for (const event of ['walk','jump','reset','pause','overview']) {
    const sim=campus({startX:-9});
    const car=sim.traveler;
    if (event==='walk') {car.mode='walk'; sim.sample();}
    if (event==='reset') sim.bumps.reset();
    if (event==='pause') {sim.flags.paused=true; sim.sample();}
    if (event==='overview') {sim.flags.active=false; sim.sample();}
    car.root.position.x=9;
    car.mode='car'; car.speed=8;
    sim.flags.paused=false; sim.flags.active=true;
    sim.sample();
    sim.travel(8,.3);
    assert.equal(sim.hits.length,0,event);
  }
});

test('speed changes the arc, and reduced motion avoids spins and lowers the hop',()=>{
  function arc(speed,reducedMotion) {
    const sim=campus();
    sim.flags.reducedMotion=reducedMotion;
    sim.travel(speed,2);
    sim.travel(0,5);
    assert.equal(sim.landings.length,1);
    return {height:Math.max(...sim.frames.map(frame=>frame.lift)),range:Math.hypot(sim.position.x,sim.position.z),frames:sim.frames};
  }
  const slow=arc(3,false), fast=arc(9,false), quiet=arc(9,true);
  assert.ok(fast.height>slow.height);
  assert.ok(fast.range>slow.range);
  assert.ok(quiet.height<fast.height);
  assert.ok(quiet.frames.every(frame=>frame.turn===0));
});

test('a stationary resident returns to their station and a fresh pass can bump them again',()=>{
  const sim=campus({fixed:true});
  sim.travel(7,2);
  sim.travel(0,6);
  assert.ok(sim.frames.some(frame=>frame.phase==='return'));
  assert.deepEqual(sim.landings,[{x:0,z:0}]);
  sim.travel(-4,4);
  sim.travel(0,6);
  assert.deepEqual(sim.hits,['neighbour','neighbour']);
  assert.equal(sim.landings.length,2);
});

test('cycling produces a smaller hop than the car, while walking and slow cycling stay gentle',()=>{
  function ride(mode,speed,z=0) {
    const sim=campus({startZ:z});
    sim.traveler.mode=mode;
    sim.traveler.maxSpeed=mode==='bike' ? 5.6 : mode==='walk' ? 2.35 : 9;
    sim.sample();
    sim.travel(speed,Math.max(3,10/speed));
    sim.travel(0,4);
    return sim;
  }
  const bike=ride('bike',4), car=ride('car',4);
  assert.equal(bike.hits.length,1);
  assert.ok(Math.max(...bike.frames.map(f=>f.lift))<Math.max(...car.frames.map(f=>f.lift)));
  assert.equal(ride('bike',1).hits.length,0);
  assert.equal(ride('walk',2.35).hits.length,0);
  assert.equal(ride('bike',4,1.1).hits.length,0);
});

test('landing stays on walkable ground, and removing an airborne target releases its pose',()=>{
  const canLand=(x,z)=>x<.95 && Math.abs(z)<1.1;
  const shore=campus({canLand});
  shore.travel(8,1.5);
  shore.travel(0,4);
  assert.equal(shore.landings.length,1);
  assert.ok(canLand(shore.position.x,shore.position.z));

  const scene=campus();
  scene.travel(7,.6);
  assert.equal(scene.hits.length,1);
  assert.equal(scene.landings.length,0);
  scene.targets.length=0;
  scene.travel(0,3);
  assert.equal(scene.landings.length,1);
});

test('a paused animation freezes midair and resumes to exactly one safe landing',()=>{
  const sim=campus();
  sim.travel(7,.67);
  assert.equal(sim.hits.length,1);
  const last=sim.frames.at(-1);
  assert.ok(last?.lift>0);
  sim.flags.paused=true;
  sim.travel(0,2);
  assert.equal(sim.landings.length,0);
  assert.equal(sim.frames.at(-1).lift,last.lift);
  sim.flags.paused=false;
  sim.traveler.mode='walk';
  sim.travel(0,4);
  assert.equal(sim.landings.length,1);
  assert.equal(sim.hits.length,1);
});
