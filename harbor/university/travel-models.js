import * as THREE from 'three';
import { createHeroRig } from './hero-rig.js';
import { createHeroBicycle } from './hero-bike.js';

const scale = 1.14;
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;
const smooth = value => value*value*(3-2*value);
const restX = [-.022,.022], restZ = [-.141,.141];

function groundPoint(point, cos, sin, dx, dz) {
  const {x,z} = point;
  point.x=cos*x+sin*z-dx;
  point.z=-sin*x+cos*z-dz;
}

function createGait() {
  const feet = restX.map((x,i)=>({x,z:restZ[i],y:0,pitch:0}));
  const start={x:0,z:0}, landing={x:0,z:0};
  let swing=-1, next=1, progress=0, duration=.32, heel=0, height=0, activity=0, settled=true;
  function reset() {
    swing=-1; next=1; progress=0; activity=0; settled=true;
    feet.forEach((foot,i)=>Object.assign(foot,{x:restX[i],z:restZ[i],y:0,pitch:0}));
  }
  function step(dt, dx, dz, yaw, speed) {
    const cos=Math.cos(yaw), sin=Math.sin(yaw);
    // Recover last frame's world-space shoe placements in the new body frame.
    // Only the swinging foot is allowed to leave its mark on the ground.
    feet.forEach(foot=>groundPoint(foot,cos,sin,dx,dz));
    groundPoint(start,cos,sin,dx,dz);
    groundPoint(landing,cos,sin,dx,dz);
    const strength=clamp(Math.abs(speed)/1.35+Math.abs(yaw)*2,0,1);
    activity=damp(activity,strength,11,dt);
    const moving=Math.hypot(dx,dz)>.0001 || Math.abs(yaw)>.002;
    const error = i=>Math.hypot(feet[i].x-restX[i],feet[i].z-restZ[i]);
    if (swing<0) {
      const a=error(0), b=error(1);
      if (Math.max(a,b)>(moving?.013:.064)) {
        swing=Math.abs(a-b)>.067 ? Number(b>a) : next;
        next=1-swing; progress=0;
        duration=settled || !moving ? .23 : .338-.053*strength;
        settled=false;
        const foot=feet[swing];
        start.x=foot.x; start.z=foot.z;
        heel=foot.pitch;
        height=moving ? .064+.079*strength : .055;
      }
    }
    if (swing<0) {
      settled=true;
      for (const foot of feet) foot.pitch=damp(foot.pitch,0,16,dt);
      return 0;
    }
    const foot=feet[swing], support=feet[1-swing];
    const oldProgress=progress;
    progress=Math.min(1,progress+dt/duration);
    // Predict one landing in world space. Allow course corrections early in
    // the swing, then lock the landing point before the heel touches down.
    if (oldProgress<.87) {
      const remaining=duration*(1-progress);
      const timeAhead=remaining+duration*.48;
      const targetX=restX[swing]+clamp(dx/Math.max(dt,.001)*timeAhead,-.78,.87);
      const targetZ=restZ[swing]+clamp(dz/Math.max(dt,.001)*timeAhead,-.12,.12);
      const prediction=clamp(-yaw/Math.max(dt,.001)*timeAhead,-.46,.46);
      const c=Math.cos(prediction), s=Math.sin(prediction);
      const x=c*targetX+s*targetZ, z=-s*targetX+c*targetZ;
      if (oldProgress===0) {landing.x=x; landing.z=z;}
      else {landing.x=damp(landing.x,x,13,dt); landing.z=damp(landing.z,z,13,dt);}
    }
    const t=smooth(progress), arch=Math.sin(Math.PI*progress);
    foot.x=THREE.MathUtils.lerp(start.x,landing.x,t);
    foot.z=THREE.MathUtils.lerp(start.z,landing.z,t)+(swing===1?1:-1)*.017*arch;
    foot.y=height*arch**1.5;
    foot.pitch=THREE.MathUtils.lerp(heel,.145*activity,t)-.17*arch*activity;
    const roll=smooth(clamp((progress-.50)/.50,0,1));
    support.pitch=damp(support.pitch,-.33*roll*activity,18,dt);
    if (progress===1) swing=-1;
    return (next===1?1:-1)*arch;
  }
  return {feet,step,reset,get activity(){return activity;}};
}

export function createTravelModels() {
  const walk=new THREE.Group(), bike=new THREE.Group();
  walk.name='Student on foot'; bike.name='Student on a campus bicycle';
  walk.scale.setScalar(scale); bike.scale.setScalar(scale);
  const walker=createHeroRig('walk'), rider=createHeroRig('bike'), cycle=createHeroBicycle();
  walk.add(walker.root); bike.add(cycle.frame); cycle.frame.add(rider.root);
  const gait=createGait(), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let elapsed=0, crank=-.53, roll=0, steerAngle=0, effort=0, cadence=0, held=1, rest=1;
  function animate(mode,dt,speed,steer=0,reach=0,motion) {
    dt=clamp(dt,0,.15); elapsed+=dt;
    if (mode==='walk') {
      const weight=gait.step(dt,(motion?.dx ?? speed*dt)/scale,(motion?.dz ?? 0)/scale,motion?.yaw ?? 0,speed);
      walker.poseWalk(gait.feet,weight,gait.activity,steer,reach,elapsed);
    } else if (mode==='bike') {
      steerAngle=damp(steerAngle,steer,12,dt);
      if (Math.abs(speed)>.11) held=0;
      else held+=dt;
      rest=damp(rest,Number(held>.38),held>.38?6:12,dt);
      const moving=Math.min(1,Math.abs(speed)/2);
      const pedaling=motion?.pedaling!==false;
      effort=damp(effort,pedaling?moving:0,8,dt);
      cadence=damp(cadence,pedaling?speed/1.04:0,10,dt);
      const distance=motion ? Math.sign(speed)*Math.hypot(motion.dx,motion.dz) : speed*dt;
      roll=(roll-distance/(.424*scale))%(2*Math.PI);
      crank=(crank-cadence*dt)%(2*Math.PI);
      cycle.front.rotation.z=cycle.rear.rotation.z=roll;
      cycle.fork.rotation.y=steerAngle*.24;
      cycle.frame.rotation.x=.045*rest+(reduced?.matches?0:.052*steerAngle*moving);
      cycle.cranks.rotation.z=crank;
      rider.poseBike(cycle,steerAngle,effort,elapsed,rest);
    }
  }
  function reset(mode) {
    if (mode==='walk') gait.reset();
    if (mode==='bike') {held=1; rest=1; effort=cadence=steerAngle=0;}
    animate(mode,0,0);
  }
  reset('walk'); reset('bike');
  const rigs = {walk:walker, bike:rider};
  return {walk,bike,animate,reset,
    getEyePosition:(mode,out)=>rigs[mode].getEyePosition(out),
    getFirstPersonHead:mode=>rigs[mode].head};
}
