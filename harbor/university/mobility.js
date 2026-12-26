import { createCar } from '../car.js';
import { createTravelModels } from './travel-models.js';
import { createHeroCockpit } from './hero-cockpit.js';
import { walkingSpeed, runningSpeed, walkingAcceleration, walkingDeceleration } from './walking-pace.js';
import { Group } from 'three';

const footprints = {
  walk: {offsets:[0], radius:.27},
  bike: {offsets:[-.52,.52], radius:.29},
};
const topSpeed = {walk:walkingSpeed, bike:5.6};
const walkingTurnRate=3.9, walkingTurnAcceleration=19;
const freeLookAngle=Math.PI*.23;

function approach(current, target, amount) {
  return current + Math.max(-amount, Math.min(amount, target-current));
}

function turnAngle(from, to) {
  return Math.atan2(Math.sin(to-from), Math.cos(to-from));
}

export function createCampusTraveler(scene, obstacles, onLand, start, heightAt = () => .13) {
  const vehicleScale=1.27;
  const car = createCar(scene, obstacles, onLand, start, createHeroCockpit,vehicleScale);
  const root = car.root;
  const bodywork = new Group();
  bodywork.add(...root.children.slice());
  bodywork.scale.setScalar(vehicleScale);
  root.add(bodywork);
  const parkedCar = new Group();
  parkedCar.name = 'Parked rally car';
  scene.add(parkedCar);
  root.name = 'Campus traveller';
  let models;
  let mode = 'car', speed = 0, steering = 0;
  let footVelocityX=0, footVelocityZ=0, turnVelocity=0;
  let reach = null;
  let seat = null;
  let groundCos = 1, groundSin = 0, groundVelocity = 0;
  // A lift can place a walker on a flat slab above or below the outdoor terrain
  // at the same X/Z. The walking body and both feet sample the same surface.
  let storeyHeight = null;

  function floorOffset(localX,localZ) {
    const {x,y,z} = root.position;
    if (storeyHeight!==null) return storeyHeight - y;
    return heightAt(x + groundCos*localX + groundSin*localZ, z - groundSin*localX + groundCos*localZ) - y;
  }
  function followGround(dt) {
    if (mode === 'car') { car.fitRoad(bodywork,heightAt); return; }
    groundCos = Math.cos(root.rotation.y);
    groundSin = Math.sin(root.rotation.y);
    const p = root.position;
    if (mode === 'walk') {
      const surface=storeyHeight ?? heightAt(p.x,p.z);
      if (dt===undefined || storeyHeight!==null || seat) {
        p.y=surface; groundVelocity=0;
      } else {
        // The follow target crosses a curb over a fraction of a stride. Each
        // shoe still samples its actual surface independently via floorOffset.
        const offset=p.y-surface, rate=13, decay=Math.exp(-rate*dt);
        const slope=groundVelocity+rate*offset;
        p.y=surface+(offset+slope*dt)*decay;
        groundVelocity=(groundVelocity-rate*slope*dt)*decay;
      }
      return;
    }
    const [rear,front] = models.bikeAxles;
    const rearY = heightAt(p.x+groundCos*rear,p.z-groundSin*rear);
    const frontY = heightAt(p.x+groundCos*front,p.z-groundSin*front);
    const slope = (frontY-rearY)/(front-rear);
    models.bike.rotation.z = Math.atan(slope);
    p.y = rearY - rear*slope;
  }

  function stop() {
    reach = null;
    speed=steering=footVelocityX=footVelocityZ=turnVelocity=0;
    car.stop();
    if (seat) poseAtRest(0);
    else if (mode !== 'car') models.animate(mode, 0, 0, 0, 0, {dx:0,dz:0,yaw:0,floorOffset});
  }
  function touchesParkedCar(x,z,yaw,footprint) {
    if (bodywork.parent !== parkedCar || storeyHeight!==null) return false;
    const c = Math.cos(parkedCar.rotation.y), s = Math.sin(parkedCar.rotation.y);
    for (const offset of footprint.offsets) {
      const dx = x + Math.cos(yaw)*offset - parkedCar.position.x;
      const dz = z - Math.sin(yaw)*offset - parkedCar.position.z;
      const end = Math.max(0, Math.abs(dx*c-dz*s)-1.23*vehicleScale);
      const side = Math.max(0, Math.abs(dx*s+dz*c)-.68*vehicleScale);
      if (Math.hypot(end,side) < footprint.radius) return true;
    }
    return false;
  }
  function blocked(x,z,yaw,footprint) {
    return car.blocked(x,z,yaw,footprint) || touchesParkedCar(x,z,yaw,footprint);
  }
  function canWalkAt(x,z,margin=0) {
    const foot = footprints.walk;
    return !blocked(x,z,0,margin ? {offsets:foot.offsets,radius:foot.radius+margin} : foot);
  }
  function poseAtRest(dt) {
    if(seat.pose==='lying') models.lieDown(seat.height,dt,seat.asleep);
    else if(seat.pose==='reclining') models.recline(seat.height,dt);
    else {
      seat.elapsed+=dt;
      if (reach) reach.elapsed+=dt;
      models.sit(seat.height,dt,floorOffset,seat.elapsed,reach,reach ? reachPose(reach.elapsed) : 0,seat.listening,seat.reading);
      if (reach && reach.elapsed>=.72) reach=null;
    }
  }
  function settleAt(x,z,yaw,height,{support,exit,listening=false,reading=false}={},pose='sitting') {
    if (mode!=='walk' || ![x,z,yaw,height].every(Number.isFinite) || height<=0 ||
      blocked(x,z,yaw,support ? {...footprints.walk,support} : footprints.walk)) return false;
    const approach=seat?.approach ?? {x:root.position.x,z:root.position.z,yaw:root.rotation.y};
    seat={height,approach,exit,pose,listening,reading,asleep:pose==='lying',elapsed:0};
    root.position.set(x,root.position.y,z);
    root.rotation.y=yaw;
    followGround();
    stop();
    return true;
  }
  function sitAt(x,z,yaw=0,height=.48,options) {
    return settleAt(x,z,yaw,height,options);
  }
  function reclineAt(x,z,yaw,height,options) {
    return settleAt(x,z,yaw,height,options,'reclining');
  }
  function lieDownAt(x,z,yaw,height,options) {
    return settleAt(x,z,yaw,height,options,'lying');
  }
  function wakeInBed() {
    if(seat?.pose!=='lying') return false;
    seat.asleep=false;
    poseAtRest(0);
    return true;
  }
  function standUp() {
    if (!seat) return false;
    let previous=seat.approach;
    if (!canWalkAt(previous.x,previous.z)) {
      const safe=seat.exit;
      if (safe && canWalkAt(safe.x,safe.z)) previous={...safe,yaw:previous.yaw};
      else if (!canWalkAt(root.position.x,root.position.z)) return false;
      else previous={x:root.position.x,z:root.position.z,yaw:previous.yaw};
    }
    seat=null;
    reach=null;
    root.position.set(previous.x,root.position.y,previous.z);
    root.rotation.y=previous.yaw;
    followGround();
    models.reset('walk',{floorOffset});
    return true;
  }
  function gesture(id) {
    if (mode!=='walk' || seat || reach || Math.abs(speed)>.06) return false;
    return models.gesture(id);
  }
  function reachPose(t) {
    // Lift, touch and settle. No discontinuity at the contact or release.
    return Math.sin(Math.PI*.5*Math.min(1,t/.28))**2 *
      Math.cos(Math.PI*.5*Math.min(1,Math.max(0,t-.4)/.32))**2;
  }
  function reachToward(x,z,y,kind) {
    if (mode !== 'walk' || !Number.isFinite(x) || !Number.isFinite(z)) return false;
    stop();
    const dx = x-root.position.x, dz = z-root.position.z;
    const distance=Math.hypot(dx,dz);
    // y is optional for older interactions, which indicate a direction only.
    const height=Number.isFinite(y) ? y-root.position.y : undefined;
    const quiet=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches;
    if (seat) {
      if (seat.pose==='sitting' && !quiet) {
        const c=Math.cos(root.rotation.y),s=Math.sin(root.rotation.y);
        const forward=dx*c-dz*s, side=dx*s+dz*c;
        if (forward>.06 && Math.abs(side)<forward*1.7)
          reach={distance:forward,side,height,kind,elapsed:0};
      }
      return true;
    }
    const yaw = Math.hypot(dx,dz) < .01 ? root.rotation.y : Math.atan2(-dz,dx);
    if (quiet) {
      root.rotation.y = yaw;
      followGround();
      models.reset('walk',{floorOffset});
      // The other player tracks a tangible palm even with reduced motion.
      // Show the contact pose immediately instead of animating a sweep.
      if (kind==='tap') {
        reach={yaw,distance,height,kind,hold:true,elapsed:0};
        models.animate('walk',0,0,0,1,{dx:0,dz:0,yaw:0,floorOffset,reach});
      }
      return true;
    }
    reach = {yaw,distance,height,kind,elapsed:0};
    return true;
  }
  function besideCar(x,z,yaw,footprint) {
    for (const side of [-1,1]) {
      for (const along of [0,-.65,.65]) {
        const dx = side*1.78*Math.sin(yaw) + along*Math.cos(yaw);
        const dz = side*1.78*Math.cos(yaw) - along*Math.sin(yaw);
        if ([.33,.67,1].every(t => !car.blocked(x+dx*t,z+dz*t,yaw,footprint))) {
          return [x+dx,z+dz];
        }
      }
    }
    return null;
  }
  function reset(x = start.parkX, z = start.parkZ, yaw = 0) {
    seat=null;
    storeyHeight=null;
    if (mode !== 'car' && touchesParkedCar(x,z,yaw,footprints[mode])) {
      const side = besideCar(parkedCar.position.x,parkedCar.position.z,parkedCar.rotation.y,footprints[mode]);
      if (side) [x,z] = side;
    }
    car.reset(x,z,yaw);
    followGround();
    stop();
    models?.reset(mode,{dx:0,dz:0,yaw:0,floorOffset});
  }
  function setStorey(offset=null,baseHeight=.18) {
    if (mode!=='walk' || seat) return false;
    if (offset!==null && (!Number.isFinite(offset) || !Number.isFinite(baseHeight))) return false;
    const next=offset===null ? null : baseHeight+offset;
    if (next!==null && !Number.isFinite(next)) return false;
    if (next===storeyHeight) return true;
    storeyHeight=next;
    followGround();
    stop();
    models.reset('walk',{floorOffset});
    return true;
  }
  function setMode(next) {
    if (mode === next) return true;
    if (storeyHeight!==null) return false;
    if (next !== 'car' && !Object.hasOwn(footprints, next)) return false;
    let {x,z}=seat?.approach ?? root.position;
    let yaw=seat?.approach.yaw ?? root.rotation.y;
    if (mode === 'car') {
      const side = besideCar(x,z,yaw,footprints[next]);
      if (!side) return false;
      parkedCar.position.copy(root.position);
      parkedCar.rotation.y = yaw;
      parkedCar.add(bodywork);
      [x,z] = side;
    } else if (next === 'car') {
      // Re-enter the parked car at its door; further away the transport control calls it here.
      if (Math.hypot(x-parkedCar.position.x,z-parkedCar.position.z) < 2.8) {
        ({x,z} = parkedCar.position);
        yaw = parkedCar.rotation.y;
      }
      if (car.blocked(x,z,yaw)) return false;
      root.add(bodywork);
    } else if (blocked(x,z,yaw,footprints[next])) return false;
    if (!models) {
      models = createTravelModels();
      root.add(models.walk, models.bike);
    }
    mode = next;
    car.setOccupied(next==='car');
    models.walk.visible = next === 'walk';
    models.bike.visible = next === 'bike';
    reset(x,z,yaw);
    return true;
  }
  function walkingHeading(goal,dt) {
    const yaw=root.rotation.y, delta=turnAngle(yaw,goal);
    if (Math.abs(delta)<1e-5) { turnVelocity=0; return yaw+delta; }
    const rate=Math.min(walkingTurnRate,Math.sqrt(2*walkingTurnAcceleration*Math.abs(delta)));
    turnVelocity=approach(turnVelocity,Math.sign(delta)*rate,walkingTurnAcceleration*dt);
    const turn=turnVelocity*dt;
    if (Math.sign(turn)===Math.sign(delta) && Math.abs(turn)>=Math.abs(delta)) {
      turnVelocity=0;
      return yaw+delta;
    }
    return yaw+turn;
  }
  function walkFromEyes(dt,input) {
    const view=input.firstPersonHeading;
    const forward=Number(Boolean(input.forward))-Number(Boolean(input.back));
    const right=Number(Boolean(input.right))-Number(Boolean(input.left));
    const magnitude=Math.max(1,Math.hypot(forward,right));
    const unitForward=forward/magnitude, unitSide=right/magnitude;
    const glance=turnAngle(root.rotation.y,view);
    // A stationary glance turns the head. Only a wider sweep or taking a
    // step asks the hips and feet to turn towards the direction of travel.
    const goal=forward || right ? view : view-Math.max(-freeLookAngle,Math.min(freeLookAngle,glance));
    const yaw=walkingHeading(goal,dt);
    const directionPace=1-.28*unitSide**2-.16*Math.max(-unitForward,0)**2;
    const alignment=Math.max(0,Math.cos(turnAngle(yaw,view)));
    // Run forward, including on a diagonal. The backward and strafe
    // cycles remain walking steps, so looking around cannot cause a sprint.
    const pace=input.brake ? 0 : (input.run && forward>0 ? runningSpeed : walkingSpeed)*directionPace*alignment;
    const c=Math.cos(view),s=Math.sin(view);
    const desiredX=(c*unitForward+s*unitSide)*pace, desiredZ=(-s*unitForward+c*unitSide)*pace;
    moveFeet(dt,yaw,desiredX,desiredZ);
    steering=0;
  }
  function moveFeet(dt,yaw,desiredX,desiredZ) {
    // Accelerate the velocity on the ground, so a rapid sideways look cannot
    // suddenly rotate last frame's entire stride into the new direction.
    const position=root.position;
    const difference=Math.hypot(desiredX-footVelocityX,desiredZ-footVelocityZ);
    const braking=footVelocityX*(desiredX-footVelocityX)+footVelocityZ*(desiredZ-footVelocityZ)<0;
    const quick=Math.max(Math.hypot(desiredX,desiredZ),Math.abs(speed))>walkingSpeed+.005;
    const accel=quick ? (braking?7.8:5.5) : (braking?walkingDeceleration:walkingAcceleration);
    const step=Math.min(1,accel*dt/(difference||1));
    footVelocityX+=(desiredX-footVelocityX)*step;
    footVelocityZ+=(desiredZ-footVelocityZ)*step;
    const x=position.x, z=position.z;
    const dx=footVelocityX*dt,dz=footVelocityZ*dt;
    root.rotation.y=yaw;
    if (!blocked(x+dx,z+dz,yaw,footprints.walk)) {
      position.x+=dx; position.z+=dz;
    } else if (dx && !blocked(x+dx,z,yaw,footprints.walk)) {
      position.x+=dx; footVelocityZ=0;
    } else if (dz && !blocked(x,z+dz,yaw,footprints.walk)) {
      position.z+=dz; footVelocityX=0;
    } else {
      footVelocityX=footVelocityZ=0;
    }
    speed=Math.hypot(footVelocityX,footVelocityZ);
    if (footVelocityX*Math.cos(yaw)-footVelocityZ*Math.sin(yaw)<-.02) speed=-speed;
  }
  function step(dt, input) {
    if (mode==='walk' && Number.isFinite(input.firstPersonHeading) && input.travelHeading===undefined) {
      walkFromEyes(dt,input);
      return;
    }
    const throttle = Number(Boolean(input.forward)) - Number(Boolean(input.back));
    const turn = Number(Boolean(input.left)) - Number(Boolean(input.right));
    const yaw = root.rotation.y;
    let heading = yaw, target = 0;
    if (input.travelHeading !== undefined || mode === 'walk') {
      // Walk in the on-screen arrow direction. The road follower supplies a world heading.
      if (input.travelHeading !== undefined || throttle || turn) {
        const goal = input.travelHeading ?? (input.screenForward ?? Math.PI/2) + Math.atan2(turn, throttle);
        const delta = turnAngle(yaw, goal);
        heading = mode==='walk' ? walkingHeading(goal,dt) : yaw+Math.max(-3.1*dt, Math.min(3.1*dt,delta));
        const running=input.travelHeading===undefined?input.run:input.routeJog;
        const pace=mode==='walk' && running ? runningSpeed : topSpeed[mode];
        target = Math.min(input.travelSpeed ?? pace, pace) * Math.max(0,Math.cos(goal-heading));
        steering = Math.max(-1, Math.min(1, delta*1.5));
      } else { steering=turnVelocity=0; }
    } else {
      // A bicycle coasts when the rider stops pedalling and turns as it rolls.
      steering = approach(steering, turn, 6*dt);
      target = throttle > 0 ? topSpeed.bike : throttle < 0 ? -1.55 : 0;
      heading += steering * 2.65 * Math.tanh(speed/2) * dt;
    }
    if (input.brake) target = 0;
    if (mode==='walk') {
      moveFeet(dt,heading,Math.cos(heading)*target,-Math.sin(heading)*target);
      return;
    }
    const slowing = input.brake || target*speed < 0 || (input.travelHeading !== undefined && target < speed);
    const accel=slowing?10:target?3.8:2.2;
    speed = approach(speed, target, accel*dt);
    const nx = root.position.x + Math.cos(heading)*speed*dt;
    const nz = root.position.z - Math.sin(heading)*speed*dt;
    const footprint = footprints[mode];
    if (!blocked(nx,nz,heading,footprint)) {
      root.position.x = nx;
      root.position.z = nz;
      root.rotation.y = heading;
    } else {
      speed = 0;
      if (!blocked(root.position.x,root.position.z,heading,footprint)) root.rotation.y = heading;
    }
  }
  function update(dt, input = {}) {
    if (mode === 'car') { car.update(dt,input); followGround(); return; }
    if (seat) {
      const moving=input.travelHeading!==undefined || input.forward || input.back || input.left || input.right;
      if (!moving || !standUp()) {
        poseAtRest(dt);
        return;
      }
    }
    if (reach) {
      if (input.travelHeading !== undefined || input.forward || input.back || input.left || input.right || input.turningHead) {
        reach = null;
      } else {
        const time = Math.min(.15,Math.max(0,dt));
        const oldYaw=root.rotation.y;
        root.rotation.y=walkingHeading(reach.yaw,time);
        const aimYaw=turnAngle(root.rotation.y,reach.yaw);
        if (Math.abs(aimYaw)<.08 && Math.abs(turnAngle(models.walk.rotation.y,aimYaw))<.08) reach.elapsed+=time;
        const phase=reach.elapsed;
        const facing=reach.kind==='face';
        const complete=phase>=(facing?.045:reach.hold ? .48 : .72);
        const pose=facing ? 0 : reach.hold ? Number(!complete) : reachPose(phase);
        followGround(time);
        models.animate('walk',time,0,0,pose,{dx:0,dz:0,yaw:turnAngle(oldYaw,root.rotation.y),aimYaw,floorOffset,reach});
        if (complete) reach = null;
        return;
      }
    }
    let remaining = Math.min(.15, Math.max(0,dt));
    const oldX=root.position.x, oldZ=root.position.z, oldYaw=root.rotation.y;
    while (remaining > .00001) {
      const interval = Math.min(1/60, remaining);
      step(interval, input);
      remaining -= interval;
    }
    const dx=root.position.x-oldX, dz=root.position.z-oldZ, yaw=root.rotation.y;
    const c=Math.cos(yaw), s=Math.sin(yaw);
    followGround(dt);
    models.animate(mode,dt,speed,steering,0,{
      dx:c*dx-s*dz, dz:s*dx+c*dz, yaw:turnAngle(oldYaw,yaw), floorOffset,
      pedaling:!input.brake && (input.forward || input.back || input.travelHeading!==undefined),
    });
    if(mode==='walk' && input.firstPersonHeading!==undefined && input.travelHeading===undefined) return turnAngle(oldYaw,yaw);
  }
  followGround();
  return {root, setMode, setStorey, update, reset, stop, canWalkAt, reachToward, gesture, sitAt, reclineAt, lieDownAt, wakeInBed, standUp,
    holdFruit(value) { if(models)models.holdFruit(value); },
    get activeGesture() { return mode==='walk' && !seat ? models?.activeGesture ?? null : null; },
    get walkingStoreyHeight() { return storeyHeight; },
    get isSeated() { return seat!==null; },
    get isReclining() { return seat?.pose==='reclining'; },
    get isLyingDown() { return seat?.pose==='lying'; },
    updateDetail(camera,height) {
      if (mode==='car') car.updateDetail(camera,height);
      else models.updateDetail(mode,camera,height);
    },
    getEyePosition(out) { return mode==='car' ? car.getEyePosition(out) : models.getEyePosition(mode,out); },
    get firstPersonHead() { return mode==='car' ? car.firstPersonHead : models.getFirstPersonHead(mode); },
    canDriveAt:(x,z,yaw) => !car.blocked(x,z,yaw), get mode() { return mode; },
    get speed() { return mode === 'car' ? car.speed : speed; },
    get maxSpeed() { return topSpeed[mode] ?? 9; }};
}
