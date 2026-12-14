import * as THREE from 'three';
import { createHeroHead, getHeroEyePosition, heroLook, poseHeroHead } from './hero-head.js';
import { createHeroTorso } from './hero-torso.js';
import { createHeroArm, createHeroLeg, createHeroHips, heroLegReach, HERO_HIP_SEAT_DEPTH } from './hero-limbs.js';

const sides = [-1, 1];
const clamp = THREE.MathUtils.clamp;
const xAxis = new THREE.Vector3(1,0,0), yAxis = new THREE.Vector3(0,1,0), zAxis = new THREE.Vector3(0,0,1);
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

// Follow the eyes' two fixations with a delayed, slower turn of the neck.
// The gaze leads the head back to centre, too.
function followGaze(time) {
  return heroLook(time,.11,.45,.60);
}

// Sample the actual tread profile once. The contact moves from the outside
// of the heel to the toe as the rounded sneaker rolls across the pavement.
let soleHeights, flatSoleHeight;
function measureSole(shoe) {
  if (soleHeights) return;
  if (!shoe.geometry.boundingBox) shoe.geometry.computeBoundingBox();
  flatSoleHeight=-shoe.geometry.boundingBox.min.y;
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
  const jacket=createHeroTorso();
  const hem=jacket.children.filter(mesh=>mesh.userData.seatedHem);
  function fitJacket(seated) {
    for (const mesh of hem) mesh.morphTargetInfluences[0]=seated;
  }
  chest.add(jacket,head);
  head.position.set(.012,.694,0);
  head.scale.setScalar(.69);
  const arms = sides.map(side=>createHeroArm(side,mode)), legs = sides.map(createHeroLeg);
  if (mode!=='drive') measureSole(legs[0].shoe);
  chest.add(...arms.map(arm=>arm.shoulder));
  root.add(createHeroHips(),chest,...legs.map(leg=>leg.thigh));
  const reduced = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  const reachStart = Array.from({length:3},()=>new THREE.Quaternion());
  const ankles = [new THREE.Vector3(),new THREE.Vector3()];
  const pelvisInverse = new THREE.Quaternion(), solePitch = new THREE.Quaternion();

  function placeFoot(index, x, y, z, pitch, yaw=0, bank=0) {
    target.set(x,y,z).sub(root.position);
    orientation.setFromAxisAngle(yAxis,yaw).multiply(solePitch.setFromAxisAngle(zAxis,pitch));
    if (bank) orientation.premultiply(solePitch.setFromAxisAngle(xAxis,bank));
    if (mode==='walk') {
      target.applyQuaternion(pelvisInverse);
      orientation.premultiply(pelvisInverse);
    }
    const {thigh,shin,shoe} = legs[index];
    solveLimb(thigh,shin,shoe,target,pole.set(1,0,sides[index]*.055),orientation);
  }

  function grip(index, contact, rotation, elbowOut=.48) {
    // Convert the grip point into a wrist point, then into the moving chest frame.
    target.copy(contact).add(offset.set(0,.052,0).applyQuaternion(rotation)).sub(root.position);
    inverse.copy(chest.quaternion).invert();
    target.sub(chest.position).applyQuaternion(inverse);
    orientation.copy(inverse).multiply(rotation);
    const {shoulder,forearm,hand} = arms[index];
    solveLimb(shoulder,forearm,hand,target,pole.set(-.36,-1,sides[index]*elbowOut),orientation);
  }

  function poseWalk(gait, steering, reach, elapsed, floor=[0,0], lookAcross=0) {
    fitJacket(0);
    const {feet,load,activity,forward,lateral,turn,drive}=gait;
    const quiet = reduced?.matches;
    const motion = quiet ? .22 : 1;
    const rest = 1-activity;
    const idle=quiet ? 0 : rest*rest*(1-reach);
    const breath=quiet ? 0 : Math.sin(elapsed*1.83+.17*Math.sin(elapsed*.61))*(1-.72*activity);
    const settle=idle*Math.sin(elapsed*.77+.40*Math.sin(elapsed*.46));
    const counter=clamp((feet[1].x-feet[0].x)/.63,-1,1);
    const glance=idle*followGaze(elapsed);
    const pocketPose=THREE.MathUtils.smoothstep(gait.pocket,0,1)*(1-reach);
    const lean=motion*(.034*drive+.032*forward*activity);
    // Lower the swing hip and rotate the pelvis toward the incoming heel.
    // The shoulders counter-rotate; the planted soles remain world-aligned.
    root.rotation.set(-.040*load*motion,.070*counter*motion,-.017*forward*activity*motion,'YXZ');
    pelvisInverse.copy(root.quaternion).invert();
    // The traveller drives the pelvis forward. Grounded feet receive that
    // translation in the opposite direction, so their midpoint must not drive
    // the body a second time. Transfer only a small fore/aft weight shift.
    const stepCenter=(feet[0].x+feet[1].x)*.5;
    const midX=clamp(stepCenter*(rest*.58-.04),-.12,.12);
    const midZ=clamp((feet[0].z+feet[1].z)*(.08+.40*rest),-.23,.23);
    const ground=gait.supportFloor??THREE.MathUtils.lerp(floor[0],floor[1],.5+.45*load);
    // The hips rise over the supporting foot and lower as the legs split.
    const transferDepth=.036*(.75*counter*counter+.25*(1-load*load));
    root.position.set(.006*rest+.024*reach+.018*forward*activity+midX,
      ground+heroLegReach+.093+activity*(.003-transferDepth)-.050*reach,
      midZ+load*.026*motion+.010*rest+.012*lateral*activity+.016*settle);
    for (let i=0;i<2;i++) {
      const foot=feet[i], pitch=foot.pitch;
      const c=Math.cos(pitch), s=Math.sin(pitch), pivot=pitch>0 ? -.11 : .185;
      const sample=clamp((pitch+.5)*32/.75,0,32);
      const clearance=THREE.MathUtils.lerp(soleHeights[Math.floor(sample)],soleHeights[Math.ceil(sample)],sample%1);
      const roll=pivot*(1-c)-.095*s;
      const ankle=ankles[i].set(foot.x+Math.cos(foot.yaw)*roll,foot.y+floor[i]+clearance,foot.z-Math.sin(foot.yaw)*roll);
      const hip=offset.copy(legs[i].thigh.position).applyQuaternion(root.quaternion);
      const dx=ankle.x-root.position.x-hip.x, dz=ankle.z-root.position.z-hip.z;
      const hipLimit=ankle.y-hip.y+Math.sqrt(Math.max(0,(heroLegReach-.002)**2-dx*dx-dz*dz));
      // Blend into the leg's extension limit before it straightens fully.
      const band=.025, blend=Math.max(0,1-Math.abs(root.position.y-hipLimit)/band);
      root.position.y=Math.min(root.position.y,hipLimit)-.25*band*blend*blend*activity;
    }
    // Share a turn between the shoulders and neck. On a side step the feet
    // face the direction of travel while the upper body looks across it.
    chest.position.set(.0017*breath,.004*breath,0);
    chest.rotation.set(.049*load*motion+.012*rest+.018*lateral-.016*settle-.023*turn*motion,
      (-.062*counter-.071*gait.armSwing)*motion+.035*pocketPose+.085*reach
        +.041*turn+.025*glance+.21*lookAcross*(1-reach),
      .010*rest-lean-.185*reach+.005*breath);
    head.rotation.set(-.035*load*motion-.017*rest+.010*settle+.013*turn*motion,
      -chest.rotation.y-root.rotation.y+.15*turn+.073*steering+.17*glance+lookAcross,
      -.08*reach+.84*lean+.010*forward*activity+.007*rest-.006*breath+.038*glance);
    poseHeroHead(head,blink(elapsed,quiet),quiet?0:elapsed);

    for (let i=0;i<2;i++) {
      const side = sides[i], foot = feet[i], ankle = ankles[i];
      placeFoot(i,ankle.x,ankle.y,ankle.z,foot.pitch,foot.yaw);
      // As the arm passes the hip, let the elbow bend before the wrist
      // follows. A small bend remains even at the back of a long stride.
      const swing=side*gait.armSwing, elbow=side*gait.elbowSwing, wrist=side*gait.wristSwing;
      const {shoulder,forearm,hand} = arms[i];
      shoulder.rotation.set(-side*(.094+.022*activity+.085*Math.abs(lateral)*activity)
          +.018*lateral*load+.016*settle,
        -side*.033+.038*lateral*activity-.032*side*swing,
        -.081-.047*activity-.302*swing-.046*drive*motion-.012*breath);
      forearm.rotation.set(0,side*(.064+.035*elbow),.213+.088*activity-.134*elbow
        +.048*Math.abs(lateral)*activity+.013*breath);
      hand.rotation.set(-side*.023,side*.034*wrist,-.055-.082*wrist+.041*elbow);
      const pocket = side===-1 ? pocketPose : 0;
      const handCurl=.28+.16*activity+.093*wrist+.14*pocket;
      hand.morphTargetInfluences[0]=side===1 ? handCurl*(1-reach) : handCurl;
      if ((reach>0 && side===1) || pocket>.001) {
        const bones = [shoulder,forearm,hand];
        for (let k=0;k<3;k++) reachStart[k].copy(bones[k].quaternion);
        if (side===1) {
          target.set(.403,.351,.26);
          orientation.setFromAxisAngle(zAxis,1.05);
          pole.set(-.2,-1,.45);
        } else {
          // Let the thumb rest by the trouser pocket. Align the wrist with
          // the forearm instead of sharply folding it back into the waist.
          target.set(.059,.036,-.228);
          orientation.setFromEuler(boneEuler.set(-.06,.17,.33,'ZXY'));
          pole.set(-.84,-1,-.39);
        }
        solveLimb(shoulder,forearm,hand,target,pole,orientation);
        const amount=side===1 ? reach : pocket;
        for (let k=0;k<3;k++) bones[k].quaternion.slerp(reachStart[k],1-amount);
      }
    }
  }

  const contact = new THREE.Vector3(), contactRotation = new THREE.Quaternion();
  function poseSeated(height,elapsed,floorOffset,scale,hemLift=1) {
    fitJacket(hemLift);
    const quiet=reduced?.matches, breath=quiet ? 0 : Math.sin(elapsed*1.8);
    const glance=quiet ? 0 : followGaze(elapsed);
    // Align the bottom of the trouser seat with the chair cushion.
    root.rotation.set(0,0,0);
    pelvisInverse.identity();
    root.position.set(0,height+HERO_HIP_SEAT_DEPTH,0);
    chest.position.set(.012,.002*breath,0);
    chest.rotation.set(.012,-.035,-.094+.005*breath);
    head.rotation.set(-.010,.047+.093*glance,-.062+.024*glance-.004*breath);
    poseHeroHead(head,blink(elapsed,quiet),quiet?0:elapsed);
    for (let i=0;i<2;i++) {
      const side=sides[i], x=.379+.035*side, z=side*.156;
      const floor=floorOffset ? floorOffset(x*scale,z*scale)/scale : 0;
      placeFoot(i,x,floor+flatSoleHeight,z,0,side*.07);
      // Support the wrists on the thighs. Both hands remain clear of the knees.
      contact.set(.277+.036*side,root.position.y+.105,side*.145);
      contactRotation.setFromAxisAngle(zAxis,1.12);
      grip(i,contact,contactRotation);
      arms[i].hand.morphTargetInfluences[0]=.31;
    }
  }

  function poseBike(cycle, turn, effort, elapsed, rest, plantedSide=1) {
    fitJacket(1-.64*rest);
    const quiet = reduced?.matches;
    const phase = cycle.cranks.rotation.z;
    const sway = quiet ? 0 : Math.sin(phase)*effort;
    const push = quiet ? 0 : Math.sin(2*phase)*effort;
    const glance = quiet ? 0 : rest*followGaze(elapsed);
    const breath = quiet ? 0 : Math.sin(elapsed*2.05)*(.35+.65*rest);
    const sideShift=rest*plantedSide;
    // Each downstroke shifts weight through the opposite shoulder. The
    // movement fades away as the rider coasts, even with the wheels turning.
    root.position.set(-.249+.182*rest,1.174-.193*rest,sway*.012+.085*sideShift);
    chest.position.set(.012+.009*effort,.003*breath+.003*push,0);
    chest.rotation.set(-sway*.038-.065*sideShift,-.031*turn-.029*sway,
      -.350-.047*effort+.185*rest+.009*push);
    head.rotation.set(sway*.024+.038*sideShift,.22*turn+.025*sway+.125*glance,
      .272+.026*effort-.158*rest-.004*breath-.008*push+.021*glance);
    poseHeroHead(head,blink(elapsed,quiet),quiet?0:elapsed);
    for (let i=0;i<2;i++) {
      const anchor = cycle.grips[i];
      contact.copy(anchor.position).applyQuaternion(cycle.fork.quaternion).add(cycle.fork.position);
      contactRotation.copy(cycle.fork.quaternion).multiply(anchor.quaternion);
      // Roll the palm around the handlebar, keeping the grip centre fixed.
      contactRotation.multiply(solePitch.setFromAxisAngle(zAxis,1.10+.43*rest));
      grip(i,contact,contactRotation,.32-.09*rest);
      const pedal = cycle.pedals[i], pitch = sides[i]*.11*Math.cos(phase);
      // The ball of the shoe, not the ankle, bears down on the pedal tread.
      pedal.rotation.z = -phase+pitch;
      contact.copy(pedal.position).applyQuaternion(cycle.cranks.quaternion).add(cycle.cranks.position);
      contact.add(offset.set(-.072,.1115,0).applyAxisAngle(zAxis,pitch));
      const plant=sides[i]===plantedSide ? rest : 0;
      if (plant>0) {
        const lean=cycle.frame.rotation.x;
        // Invert the frame's lean at the ankle so the whole sole lands flat.
        const landedY=flatSoleHeight*Math.cos(lean)+plantedSide*.32*Math.sin(lean);
        const landedZ=plantedSide*.32*Math.cos(lean)-flatSoleHeight*Math.sin(lean);
        contact.x=THREE.MathUtils.lerp(contact.x,.005,rest);
        contact.y=THREE.MathUtils.lerp(contact.y,landedY,rest)+.065*Math.sin(Math.PI*rest);
        contact.z=THREE.MathUtils.lerp(contact.z,landedZ,rest)+plantedSide*.078*Math.sin(Math.PI*rest);
      }
      placeFoot(i,contact.x,contact.y,contact.z,pitch*(1-plant),0,-cycle.frame.rotation.x*plant);
    }
  }

  function poseDriver(steering = 0, elapsed = 0, speed = 0) {
    fitJacket(1);
    const turn = clamp(steering,-1,1), wheelAngle = turn*.43;
    const reverse=THREE.MathUtils.smoothstep(-speed,0,1.7);
    const cruise=THREE.MathUtils.smoothstep(speed,0,7);
    const quiet=reduced?.matches;
    const breath=quiet ? 0 : Math.sin(elapsed*2.08)*(1-.6*cruise);
    chest.position.set(.026+.008*reverse,.002*breath,0);
    chest.rotation.set(-turn*(.018+.011*cruise),turn*.032+.050*reverse,.018+.012*cruise);
    head.rotation.set(.017*turn,.21*turn+.24*reverse,-.035-.011*cruise-.003*breath);
    poseHeroHead(head,blink(elapsed,quiet),quiet?0:elapsed);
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
  return {root,head,chest,arms,legs,poseWalk,poseBike,poseDriver,poseSeated,
    getEyePosition:out=>getHeroEyePosition(head,out)};
}
