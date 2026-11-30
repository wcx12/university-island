import * as THREE from 'three';
import { createHeroHead, getHeroEyePosition, poseHeroHead } from './hero-head.js';
import { createHeroTorso } from './hero-torso.js';
import { createHeroArm, createHeroLeg, createHeroHips, heroLegReach } from './hero-limbs.js';

const sides = [-1, 1];
const clamp = THREE.MathUtils.clamp;
const xAxis = new THREE.Vector3(1,0,0), zAxis = new THREE.Vector3(0,0,1);
const direction = new THREE.Vector3(), bend = new THREE.Vector3(), joint = new THREE.Vector3();
const boneDirection = new THREE.Vector3(), boneRotation = new THREE.Quaternion();
const target = new THREE.Vector3(), offset = new THREE.Vector3(), pole = new THREE.Vector3();
const orientation = new THREE.Quaternion(), inverse = new THREE.Quaternion();
const boneEuler = new THREE.Euler(0,0,0,'ZXY');

function aimDown(quaternion, vector) {
  boneEuler.x = -Math.asin(clamp(vector.z,-1,1));
  boneEuler.z = Math.atan2(vector.x,-vector.y);
  quaternion.setFromEuler(boneEuler);
}

// The target, bend direction and end orientation are all in the first joint's
// parent space. Choosing the bend plane keeps the elbows out and knees forward.
function solveLimb(upper, lower, end, goal, bendToward, endRotation) {
  const a = -lower.position.y, b = -end.position.y;
  direction.subVectors(goal,upper.position);
  const distance = clamp(direction.length(), Math.abs(a-b)+.00001, a+b-.00001);
  direction.normalize();
  const along = (a*a-b*b+distance*distance)/(2*distance);
  bend.copy(bendToward).addScaledVector(direction,-bendToward.dot(direction)).normalize();
  joint.copy(direction).multiplyScalar(along).addScaledVector(bend,Math.sqrt(Math.max(0,a*a-along*along)));
  aimDown(upper.quaternion,boneDirection.copy(joint).normalize());
  aimDown(boneRotation,boneDirection.copy(direction).multiplyScalar(distance).sub(joint).normalize());
  lower.quaternion.copy(upper.quaternion).invert().multiply(boneRotation);
  end.quaternion.copy(boneRotation).invert().multiply(endRotation);
}

function blink(time, quiet) {
  if (quiet) return 0;
  // A short close and slower reopen, with two different intervals between blinks.
  const beat = (time+1.83)%9.4;
  const t = beat < 4.2 ? beat : beat-4.2;
  return t < .056 ? t/.056 : Math.max(0,1-(t-.056)/.104);
}

// Sample the actual tread profile once. The contact moves from the outside
// of the heel to the toe as the rounded sneaker rolls across the pavement.
let soleHeights;
function measureSole(shoe) {
  if (soleHeights) return;
  const positions=shoe.geometry.attributes.position;
  soleHeights=Array.from({length:33},(_,i)=>{
    const pitch=-.5+i/32*.75, s=Math.sin(pitch), c=Math.cos(pitch);
    let height=0;
    for (let j=0;j<positions.count;j++) {
      height=Math.max(height,-positions.getX(j)*s-positions.getY(j)*c);
    }
    return height;
  });
}

export function createHeroRig(mode = 'walk') {
  const root = new THREE.Group(), chest = new THREE.Group(), head = createHeroHead();
  root.name = 'Campus traveller / '+mode;
  head.name = 'Hero head';
  chest.add(createHeroTorso({backpack:mode!=='drive'}),head);
  head.position.set(.012,.694,0);
  head.scale.setScalar(.75);
  const arms = sides.map(side=>createHeroArm(side,mode)), legs = sides.map(createHeroLeg);
  if (mode==='walk') measureSole(legs[0].shoe);
  chest.add(...arms.map(arm=>arm.shoulder));
  root.add(createHeroHips(),chest,...legs.map(leg=>leg.thigh));
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reachStart = Array.from({length:3},()=>new THREE.Quaternion());
  const ankles = [new THREE.Vector3(),new THREE.Vector3()];

  function placeFoot(index, x, y, z, pitch) {
    target.set(x,y,z).sub(root.position);
    orientation.setFromAxisAngle(zAxis,pitch);
    const {thigh,shin,shoe} = legs[index];
    solveLimb(thigh,shin,shoe,target,pole.set(1,0,sides[index]*.055),orientation);
  }

  function grip(index, contact, rotation) {
    // Convert the grip point into a wrist point, then into the moving chest frame.
    target.copy(contact).add(offset.set(0,.052,0).applyQuaternion(rotation)).sub(root.position);
    inverse.copy(chest.quaternion).invert();
    target.sub(chest.position).applyQuaternion(inverse);
    orientation.copy(inverse).multiply(rotation);
    const {shoulder,forearm,hand} = arms[index];
    solveLimb(shoulder,forearm,hand,target,pole.set(-.36,-1,sides[index]*.48),orientation);
  }

  function poseWalk(feet, weight, activity, steering, reach, elapsed) {
    const quiet = reduced?.matches;
    const breath = quiet ? 0 : Math.sin(elapsed*2.15)*(1-activity);
    const motion = quiet ? .3 : 1;
    // At double support the pelvis lowers to accommodate both extended heels.
    const spread = Math.abs(feet[1].x-feet[0].x);
    const rest = 1-activity;
    root.position.set(.006*rest+.024*reach,heroLegReach+.089-.085*Math.min(.66,spread)*activity-.052*reach,
      weight*.027*motion+.010*rest);
    for (let i=0;i<2;i++) {
      const foot=feet[i], pitch=foot.pitch;
      const c=Math.cos(pitch), s=Math.sin(pitch), pivot=pitch>0 ? -.11 : .185;
      const sample=clamp((pitch+.5)*32/.75,0,32);
      const clearance=THREE.MathUtils.lerp(soleHeights[Math.floor(sample)],soleHeights[Math.ceil(sample)],sample%1);
      const ankle=ankles[i].set(foot.x+pivot*(1-c)-.095*s,foot.y+clearance,foot.z);
      const dx=ankle.x-root.position.x;
      const dz=foot.z-root.position.z-legs[i].thigh.position.z;
      const hipLimit=ankle.y+Math.sqrt(Math.max(0,(heroLegReach-.002)**2-dx*dx-dz*dz));
      root.position.y=Math.min(root.position.y,hipLimit);
    }
    const counter = clamp((feet[1].x-feet[0].x)/.63,-1,1);
    chest.position.y = .0028*breath;
    chest.rotation.set(-weight*.043*motion+.017*rest,.093*counter*motion+.066*rest+.085*reach,
      .013*rest-.042*activity-.185*reach+.004*breath);
    head.rotation.set(weight*.021*motion-.020*rest,-.065*counter*motion-.073*rest+.19*steering,
      -.080*reach+.025*activity+.012*rest-.006*breath);
    poseHeroHead(head,blink(elapsed,quiet));

    for (let i=0;i<2;i++) {
      const side = sides[i], foot = feet[i], ankle = ankles[i];
      placeFoot(i,ankle.x,ankle.y,ankle.z,foot.pitch);
      const swing = clamp(foot.x/.31,-1,1);
      const {shoulder,forearm,hand} = arms[i];
      shoulder.rotation.set(-side*(.106+.043*activity),-side*.035,-.091-.57*swing);
      forearm.rotation.set(0,side*.045,.215-.12*swing);
      hand.rotation.set(-side*.025,0,-.066-.056*swing);
      const pocket = side===-1 ? rest*(1-reach) : 0;
      if ((reach>0 && side===1) || pocket>.001) {
        const bones = [shoulder,forearm,hand];
        for (let k=0;k<3;k++) reachStart[k].copy(bones[k].quaternion);
        if (side===1) {
          target.set(.403,.351,.26);
          orientation.setFromAxisAngle(zAxis,1.05);
          pole.set(-.2,-1,.45);
        } else {
          // Rest the far hand at the welt of the jacket's left pocket.
          target.set(.132,.211,-.173);
          orientation.setFromAxisAngle(zAxis,-.23);
          pole.set(-.65,-1,-.50);
        }
        solveLimb(shoulder,forearm,hand,target,pole,orientation);
        const amount=side===1 ? reach : pocket;
        for (let k=0;k<3;k++) bones[k].quaternion.slerp(reachStart[k],1-amount);
      }
    }
  }

  const contact = new THREE.Vector3(), contactRotation = new THREE.Quaternion();
  function poseBike(cycle, turn, effort, elapsed, rest) {
    const quiet = reduced?.matches;
    const phase = cycle.cranks.rotation.z;
    const sway = quiet ? 0 : Math.sin(phase)*effort;
    // Slide off the nose of the saddle and put the near foot down at a stop.
    root.position.set(-.249+.182*rest,1.174-.230*rest,sway*.008+.085*rest);
    chest.position.x=.012;
    chest.rotation.set(-sway*.026-.065*rest,-.023*turn,-.375-.022*effort+.205*rest);
    head.rotation.set(sway*.013+.038*rest,.18*turn,.286-.172*rest);
    poseHeroHead(head,blink(elapsed,quiet));
    for (let i=0;i<2;i++) {
      const anchor = cycle.grips[i];
      contact.copy(anchor.position).applyQuaternion(cycle.fork.quaternion).add(cycle.fork.position);
      contactRotation.copy(cycle.fork.quaternion).multiply(anchor.quaternion);
      grip(i,contact,contactRotation);
      const pedal = cycle.pedals[i], pitch = sides[i]*.11*Math.cos(phase);
      // The ball of the shoe, not the ankle, bears down on the pedal tread.
      pedal.rotation.z = -phase+pitch;
      contact.copy(pedal.position).applyQuaternion(cycle.cranks.quaternion).add(cycle.cranks.position);
      contact.add(offset.set(-.072,.1115,0).applyAxisAngle(zAxis,pitch));
      if (i===1 && rest>0) {
        const lean=cycle.frame.rotation.x;
        // Bring the planted shoe down to the road in the leaning frame.
        const landedY=.095*Math.cos(lean)+.32*Math.sin(lean);
        const landedZ=.32*Math.cos(lean)-.095*Math.sin(lean);
        contact.x=THREE.MathUtils.lerp(contact.x,.005,rest);
        contact.y=THREE.MathUtils.lerp(contact.y,landedY,rest)+.065*Math.sin(Math.PI*rest);
        contact.z=THREE.MathUtils.lerp(contact.z,landedZ,rest)+.078*Math.sin(Math.PI*rest);
      }
      placeFoot(i,contact.x,contact.y,contact.z,i===1?pitch*(1-rest):pitch);
    }
  }

  function poseDriver(steering = 0, elapsed = 0) {
    const turn = clamp(steering,-1,1), wheelAngle = turn*.43;
    chest.position.x=.026;
    chest.rotation.set(-turn*.025,turn*.032,.018);
    head.rotation.set(.017*turn,.2*turn,-.035);
    poseHeroHead(head,blink(elapsed,reduced?.matches));
    for (let i=0;i<2;i++) {
      const side = sides[i];
      contact.set(-.002,.020,side*.192).applyAxisAngle(xAxis,wheelAngle);
      contact.x+=.445; contact.y+=.34;
      contactRotation.setFromAxisAngle(xAxis,side*(Math.PI/2-.104)+wheelAngle);
      // Unlike walk/bike, root is placed and scaled by the car. These targets
      // are measured from the driver's hip in cockpit-local model coordinates.
      contact.add(root.position);
      grip(i,contact,contactRotation);
      placeFoot(i,root.position.x+.439+side*.026,root.position.y-.437,root.position.z+side*.139,.19);
    }
  }
  if (mode==='drive') poseDriver();
  return {root,head,chest,arms,legs,poseWalk,poseBike,poseDriver,
    getEyePosition:out=>getHeroEyePosition(head,out)};
}
