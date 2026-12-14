import * as THREE from 'three';
import { createHeroRig } from './hero-rig.js';
import { poseHeroHead } from './hero-head.js';
import { createHeroBicycle } from './hero-bike.js';
import { createHeroGait } from './hero-gait.js';
import { createStepTerrain } from './step-terrain.js';
import { createHeroDetail } from './hero-detail.js';
import { createBedRest } from './bed-rest.js';

const scale = 1.14;
const damp = THREE.MathUtils.damp, clamp = THREE.MathUtils.clamp;
const wrapYaw=value=>Math.atan2(Math.sin(value),Math.cos(value));

export function createTravelModels() {
  const walk=new THREE.Group(), bike=new THREE.Group();
  walk.name='Student on foot'; bike.name='Student on a campus bicycle';
  walk.scale.setScalar(scale); bike.scale.setScalar(scale);
  const walker=createHeroRig('walk'), rider=createHeroRig('bike'), cycle=createHeroBicycle();
  walk.add(walker.root); bike.add(cycle.frame); cycle.frame.add(rider.root);
  const gait=createHeroGait(), reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  Object.defineProperty(walk,'swingFoot',{get:()=>gait.swingFoot});
  const bedRest=createBedRest(walker,scale);
  const terrain=createStepTerrain(walker.legs);
  let elapsed=0, crank=1.12, roll=0, steerAngle=0, effort=0, cadence=0, held=1, rest=1;
  let plantedSide=1;
  let neckYaw=0, lookAhead=0;
  function animate(mode,dt,speed,steer=0,reach=0,motion) {
    dt=clamp(dt,0,.15); elapsed+=dt;
    if (mode==='walk') {
      bedRest.undo();
      const dx=motion?.dx ?? speed*dt, dz=motion?.dz ?? 0;
      const previousYaw=walk.rotation.y, distance=Math.hypot(dx,dz);
      // On a sustained strafe the feet turn into the walk while the eyes can
      // still look across it. On a diagonal backward step the hips stay open
      // toward the direction the player is watching.
      // Keep the planted stance when the player releases a strafe key.
      let footHeading=previousYaw;
      if(distance>dt*.07) {
        const backward=THREE.MathUtils.smoothstep(-dx/distance,.25,.85);
        footHeading=clamp(-Math.atan2(dz,Math.abs(dx))*(1-2*backward),-1.37,1.37);
      }
      const parentTurn=motion?.yaw ?? 0;
      if (motion?.aimYaw!==undefined) {
        // The parent is turning the view toward the interaction. Turn the
        // planted body from its own world bearing, which may still face sideways.
        const previousFacing=previousYaw-parentTurn;
        walk.rotation.y=wrapYaw(previousFacing+clamp(wrapYaw(motion.aimYaw-previousFacing),-3.8*dt,3.8*dt));
      } else {
        walk.rotation.y=wrapYaw(previousYaw+clamp(wrapYaw(footHeading-previousYaw),-3.8*dt,3.8*dt));
      }
      const c=Math.cos(walk.rotation.y),s=Math.sin(walk.rotation.y);
      const stepX=(c*dx-s*dz)/scale,stepZ=(s*dx+c*dz)/scale,turn=wrapYaw(parentTurn+walk.rotation.y-previousYaw);
      gait.advance(dt,stepX,stepZ,turn);
      const step=terrain.pose(gait,motion,c,s,scale,dt,(walk.parent?.position.y??0)/scale,stepX,stepZ,turn);
      const glance=clamp(walk.rotation.y,-1.37,1.37);
      neckYaw+=clamp(glance-neckYaw,-3.8*dt,3.8*dt);
      lookAhead=damp(lookAhead,steer,12,dt);
      walker.poseWalk(step,lookAhead,reach,elapsed,terrain.floor,-neckYaw*.71);
    } else if (mode==='bike') {
      steerAngle=damp(steerAngle,steer,12,dt);
      if (Math.abs(speed)>.11) held=0;
      else {
        // Step off the higher pedal once, leaving the weight-bearing leg
        // extended. Keep that choice during brief stop/start corrections.
        if (held<=.38 && held+dt>.38 && rest<.02) plantedSide=Math.sin(crank)>=0 ? 1 : -1;
        held+=dt;
      }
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
      cycle.frame.rotation.x=.045*rest*plantedSide+(reduced?.matches?0:.052*steerAngle*moving);
      cycle.cranks.rotation.z=crank;
      rider.poseBike(cycle,steerAngle,effort,elapsed,rest,plantedSide);
    }
  }
  function reset(mode,motion) {
    if (mode==='walk') {walk.rotation.y=neckYaw=lookAhead=0;gait.reset();terrain.reset();}
    if (mode==='bike') {
      held=1; rest=1; effort=cadence=steerAngle=0;
      plantedSide=Math.sin(crank)>=0 ? 1 : -1;
    }
    animate(mode,0,0,0,0,motion);
  }
  function sit(height,dt,floorOffset) {
    walk.rotation.y=0;
    elapsed+=clamp(dt,0,.15);
    bedRest.undo();
    walker.poseSeated(height/scale,elapsed,floorOffset,scale);
  }
  function recline(height,dt) {
    walk.rotation.y=0;
    elapsed+=clamp(dt,0,.15);
    bedRest.undo();
    const breath=reduced?.matches ? 0 : Math.sin(elapsed*1.55);
    // Keep the rig's blinks and cloth pose. Align the back with the raised
    // cushion, curl the neck toward the water and rest the heels on the pad.
    walker.poseSeated(height/scale,elapsed,null,scale,.46);
    walker.root.position.y=height/scale+.138;
    walker.chest.position.set(0,.002*breath,0);
    walker.chest.rotation.set(-.012,.018,1.38+.004*breath);
    walker.head.rotation.set(.018,-.035,-.54);
    for(let i=0;i<2;i++) {
      const side=i ? 1 : -1, thighPitch=i ? 2.25 : 2.12, shinPitch=i ? .90 : 1.03;
      const {thigh,shin,shoe}=walker.legs[i];
      thigh.rotation.set(-side*.045,0,thighPitch);
      shin.rotation.set(0,0,shinPitch-thighPitch);
      shoe.rotation.set(0,-side*.04,.85-shinPitch);
      const {shoulder,forearm,hand}=walker.arms[i];
      shoulder.rotation.set(-side*.15,side*.06,-.06);
      forearm.rotation.set(0,-side*.15,.41);
      hand.rotation.set(0,side*.03,-.12);
    }
  }
  function lieDown(height,dt,asleep) {
    walk.rotation.y=0;
    elapsed+=clamp(dt,0,.15);
    walker.poseSeated(height/scale,elapsed,null,scale,0);
    bedRest.pose(height,reduced?.matches?0:Math.sin(elapsed*1.3));
    if(asleep) poseHeroHead(walker.head,1);
  }
  reset('walk'); reset('bike');
  const rigs = {walk:walker, bike:rider};
  const detail = {walk:createHeroDetail(walker,'walk'),bike:createHeroDetail(rider,'bike')};
  return {walk,bike,animate,reset,sit,recline,lieDown,
    updateDetail:(mode,camera,height)=>detail[mode](camera,height),
    bikeAxles:[cycle.rear.position.x*scale,(cycle.fork.position.x+cycle.front.position.x)*scale],
    getEyePosition:(mode,out)=>rigs[mode].getEyePosition(out),
    getFirstPersonHead:mode=>rigs[mode].head};
}
