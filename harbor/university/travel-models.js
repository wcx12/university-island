import * as THREE from 'three';
import { createHeroRig } from './hero-rig.js';
import { createHeroBicycle } from './hero-bike.js';
import { createHeroGait } from './hero-gait.js';
import { createHeroDetail } from './hero-detail.js';

const scale = 1.14;
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;

export function createTravelModels() {
  const walk=new THREE.Group(), bike=new THREE.Group();
  walk.name='Student on foot'; bike.name='Student on a campus bicycle';
  walk.scale.setScalar(scale); bike.scale.setScalar(scale);
  const walker=createHeroRig('walk'), rider=createHeroRig('bike'), cycle=createHeroBicycle();
  walk.add(walker.root); bike.add(cycle.frame); cycle.frame.add(rider.root);
  const gait=createHeroGait(), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const floor=[0,0];
  let elapsed=0, crank=-.53, roll=0, steerAngle=0, effort=0, cadence=0, held=1, rest=1;
  function animate(mode,dt,speed,steer=0,reach=0,motion) {
    dt=clamp(dt,0,.15); elapsed+=dt;
    if (mode==='walk') {
      gait.advance(dt,(motion?.dx ?? speed*dt)/scale,(motion?.dz ?? 0)/scale,motion?.yaw ?? 0);
      for (let i=0;i<2;i++) {
        const foot=gait.feet[i];
        floor[i]=motion?.floorOffset ? motion.floorOffset(foot.x*scale,foot.z*scale)/scale : 0;
      }
      walker.poseWalk(gait,steer,reach,elapsed,floor);
    } else if (mode==='bike') {
      steerAngle=damp(steerAngle,steer,12,dt);
      if (Math.abs(speed)>.11) held=0;
      else held+=dt;
      rest=damp(rest,Number(held>.38),held>.38?6:12,dt);
      const moving=Math.min(1,Math.abs(speed)/2);
      const pedaling=motion?.pedaling!==false;
      effort=damp(effort,pedaling?moving:0,8,dt);
      cadence=damp(cadence,pedaling?speed/1.04:0,10,dt);
      const distance=motion?.dx!==undefined
        ? Math.sign(speed)*Math.hypot(motion.dx,motion.dz ?? 0) : speed*dt;
      roll=(roll-distance/(.424*scale))%(2*Math.PI);
      crank=(crank-cadence*dt)%(2*Math.PI);
      cycle.front.rotation.z=cycle.rear.rotation.z=roll;
      cycle.fork.rotation.y=steerAngle*.24;
      cycle.frame.rotation.x=.045*rest+(reduced?.matches?0:.052*steerAngle*moving);
      cycle.cranks.rotation.z=crank;
      rider.poseBike(cycle,steerAngle,effort,elapsed,rest);
    }
  }
  function reset(mode,motion) {
    if (mode==='walk') gait.reset();
    if (mode==='bike') {held=1; rest=1; effort=cadence=steerAngle=0;}
    animate(mode,0,0,0,0,motion);
  }
  function sit(height,dt,floorOffset) {
    elapsed+=clamp(dt,0,.15);
    walker.poseSeated(height/scale,elapsed,floorOffset,scale);
  }
  reset('walk'); reset('bike');
  const rigs = {walk:walker, bike:rider};
  const detail = {walk:createHeroDetail(walker,'walk'),bike:createHeroDetail(rider,'bike')};
  return {walk,bike,animate,reset,sit,
    updateDetail:(mode,camera,height)=>detail[mode](camera,height),
    bikeAxles:[cycle.rear.position.x*scale,(cycle.fork.position.x+cycle.front.position.x)*scale],
    getEyePosition:(mode,out)=>rigs[mode].getEyePosition(out),
    getFirstPersonHead:mode=>rigs[mode].head};
}
