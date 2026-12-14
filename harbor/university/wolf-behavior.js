import { createRoadNavigator, createFootNavigator } from './navigation.js';
import { createBumpActor } from './bump-actor.js';
import { createWolfObserver } from './wolf-observer.js';

const gap = (a, b) => Math.hypot(a[0]-b[0], a[1]-b[1]);
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

// Short trips use pedestrian clearance; longer ones take the same roads and bridges as the player.
export function createWolfBehavior({model, appearance, stops, geography, obstacles, heightAt, random = Math.random}) {
  const root = model.root;
  const position = root.position;
  const base = stops.find(s => s.id === appearance.stopId);
  const roads = createRoadNavigator(geography, obstacles);
  const radius = .28;
  const here = () => [position.x, position.z];
  function canWalkAt(x,z,margin=0,nearby=obstacles) {
    const r = radius + margin;
    return geography.canDriveOnLand(x,z) && geography.canDriveOnLand(x+r,z) &&
      geography.canDriveOnLand(x-r,z) && geography.canDriveOnLand(x,z+r) &&
      geography.canDriveOnLand(x,z-r) && !nearby.some(box =>
        Math.hypot(Math.max(0,Math.abs(x-box.x)-box.halfX),
          Math.max(0,Math.abs(z-box.z)-box.halfZ)) < r);
  }
  const foot = createFootNavigator(roads,canWalkAt);
  function clearLine(a, b) {
    const d = gap(a,b);
    const dx = b[0]-a[0], dz = b[1]-a[1];
    const nearby = obstacles.filter(r =>
      r.x+r.halfX+radius >= Math.min(a[0], b[0]) && r.x-r.halfX-radius <= Math.max(a[0], b[0]) &&
      r.z+r.halfZ+radius >= Math.min(a[1], b[1]) && r.z-r.halfZ-radius <= Math.max(a[1], b[1]));
    const steps = Math.max(1, Math.ceil(d/.36));
    for (let i=0; i<=steps; i++) {
      const x = a[0]+dx*i/steps, z = a[1]+dz*i/steps;
      if (!canWalkAt(x,z,0,nearby)) return false;
    }
    return true;
  }
  let home = [appearance.x, appearance.z];
  if (!clearLine(home,home)) {
    const park = [base.parkX,base.parkZ];
    // A terrace can gain a table or a bench. Spawn on the nearest clear part
    // of its front walk so the car's parking space is still available.
    home = [.6,1.2,1.8,2.4,3].map(d => [appearance.x,appearance.z+d])
      .find(point => clearLine(park,point)) || shoulder(base);
    position.set(home[0], .115, home[1]);
  }
  let path = [], waypoint = 0, state = 'roam', following = false, rendezvous;
  let tableVisit=null;
  let pathGoal, trail = [], cooldown = 0, waited = 0, gesture = 'look', gestureTime = 0;
  let outing, untilOuting = 48 + random()*35;
  let pause = 3 + random()*2, speed = 0, playerGap = Infinity;
  let dining = null, leavingSeat = false;
  let practice=null, bumpPose=null;
  let greeting=false;
  const terrace = {home:.18, library:.37, center:.325, grill:.22}[appearance.stopId] ?? .13;
  function groundAt(x,z) {
    if (heightAt) return heightAt(x,z) - (model.soleHeight ?? 0);
    const distance=Math.hypot(x-appearance.x,z-appearance.z);
    return .112 + (terrace-.019-.112)*clamp(1-distance/3,0,1);
  }
  if (heightAt) position.y=groundAt(position.x,position.z);
  const observer = createWolfObserver({root,obstacles,canWalkAt,clearLine,groundAt,face});
  function busyWithScene() { return Boolean(practice || bumpTarget.active || dining || leavingSeat); }
  function canGreet() { return !observer.active && !busyWithScene() && !following; }
  function beginGreeting() {
    if (!canGreet()) return false;
    greeting=true;
    gesture='greet'; gestureTime=0;
    return true;
  }
  function endGreeting() {
    if (!greeting) return;
    greeting=false; gesture='look'; gestureTime=0;
  }
  function startWatching(player) {
    if (observer.active) return true;
    const occupied = busyWithScene();
    if (!observer.start(player,occupied)) return false;
    endGreeting();
    if (!occupied) { clearPath(); trail = []; }
    return true;
  }
  function stopWatching() {
    if (!observer.active) return;
    observer.stop();
    if (!busyWithScene()) resumeWalking();
  }

  function resumeWalking() {
    clearPath(); trail=[]; cooldown=0; waited=0; speed=0;
    if (state==='meeting' && rendezvous) return;
    if (state==='outing' && outing && routeTo(shoulder(outing))) return;
    state=following ? 'follow' : 'return';
  }
  const bumpTarget=createBumpActor(root,{
    id:'wolf',radius:.31,returnToSpot:false,groundAt,
    available:()=>!dining && !leavingSeat,
    begin() {
      endGreeting();
      practice=null; clearPath(); trail=[]; speed=0;
      gesture='look'; gestureTime=0;
    },
    pose(frame) { bumpPose=frame; },
    finish() {
      bumpPose=null; resumeWalking();
    },
  });
  function armBumperGame(x,z,yaw=0) {
    if (!Number.isFinite(x) || !Number.isFinite(z) || !Number.isFinite(yaw) ||
      bumpTarget.active || !canWalkAt(x,z)) return false;
    endGreeting();
    if (!practice) {
      // If practice takes him away from dinner, resume at the public end
      // of the aisle when it closes. A normal road route cannot start on the stool.
      const from = dining?.seat.approach[0] || (leavingSeat && path.at(-1)) || here();
      practice={x:from[0],z:from[1],yaw:root.rotation.y};
    }
    dining=null; leavingSeat=false; clearPath(); trail=[]; speed=0;
    gesture='look'; gestureTime=0;
    position.set(x,groundAt(x,z),z); root.rotation.y=yaw;
    return true;
  }
  function cancelBumperGame() {
    if (!practice) return;
    position.set(practice.x,groundAt(practice.x,practice.z),practice.z);
    root.rotation.y=practice.yaw;
    practice=null; resumeWalking();
  }
  const gestures = ['look','glasses','think'];
  function idleGesture() {
    const index = (gestures.indexOf(gesture)+1+Math.floor(random()*2))%gestures.length;
    gesture = gestures[index]; gestureTime = 0;
  }
  function clearPath() { path = []; waypoint = 0; pathGoal = null; }
  function routeTo(goal) {
    const from = here(), d = gap(from, goal);
    if (d < .15) { clearPath(); return true; }
    const points = d <= 9 && clearLine(from,goal) ? [from,goal] :
      (roads.plan(from,goal) || foot.plan(from,goal))?.points;
    if (!points || points.length < 2) return false;
    path = points; waypoint = 1; pathGoal = goal;
    return true;
  }
  function face(dx,dz,dt) {
    if (Math.hypot(dx,dz) < .02) return;
    const desired = Math.atan2(dx,dz);
    const turn = Math.atan2(Math.sin(desired-root.rotation.y), Math.cos(desired-root.rotation.y));
    root.rotation.y += clamp(turn,-5.5*dt,5.5*dt);
  }
  function walk(dt, pace) {
    let left = pace*dt;
    let moved = 0;
    while (left > .0001 && waypoint < path.length) {
      const goal = path[waypoint], dx = goal[0]-position.x, dz = goal[1]-position.z;
      const d = Math.hypot(dx,dz);
      if (d < .01) { waypoint++; continue; }
      const step = Math.min(left,d);
      face(dx,dz,dt);
      position.x += dx/d*step; position.z += dz/d*step;
      moved += step; left -= step;
      if (step >= d) waypoint++;
    }
    if (waypoint >= path.length) clearPath();
    return dt ? moved/dt : 0;
  }
  function closestStop() {
    let nearest=base, best=Infinity;
    for (const stop of stops) {
      const d = Math.hypot(position.x-stop.parkX,position.z-stop.parkZ);
      if (d < best) { best=d; nearest=stop; }
    }
    return {stop:nearest,distance:best};
  }
  function shoulder(stop) {
    const park = [stop.parkX, stop.parkZ];
    return [[park[0]-1.9,park[1]-.7], [park[0]+1.9,park[1]-.7], park]
      .find(p => clearLine(park,p)) || park;
  }
  function startWander() {
    if (untilOuting <= 0) {
      // These are places he already knows: a walk to the lake after reading,
      // across campus after a discussion, or along the lane between home and dinner.
      const circuits = {library:['north-lake','center'], center:['teaching','library'],
        home:['grill','center'], grill:['home','center']};
      const options = circuits[base.id] || [];
      const destination = options[Math.floor(random()*options.length)];
      const stop = stops.find(s => s.id === destination);
      untilOuting = 55 + random()*45;
      if (stop && routeTo(shoulder(stop))) {
        outing = stop; state = 'outing'; waited = 0;
        return;
      }
    }
    const goal = [base.parkX+(random()-.5)*9, base.parkZ+(random()-.55)*4.2];
    if (clearLine(here(),goal) && gap(here(),goal) > 1.8) routeTo(goal);
    else if (gap(here(),home) > 1.5) routeTo(home);
    pause = 4 + random()*5;
    idleGesture();
  }
  function visitSunTable(point,seat) {
    if(greeting || observer.active || busyWithScene() || state==='meeting') return false;
    if(tableVisit && (state==='table-walk'||state==='table-watch')) return true;
    if(!routeTo([point.x,point.z])) return false;
    tableVisit={x:seat.x,z:seat.z};state='table-walk';waited=0;gesture='look';return true;
  }
  function setFollowing(value) {
    tableVisit=null;
    endGreeting();
    practice=null;
    leaveTable();
    following = !!value;
    state = following ? 'follow' : 'return';
    if (!leavingSeat) clearPath();
    trail = []; rendezvous = null; cooldown = 0;
    gesture = 'look'; gestureTime = 0;
    return following;
  }
  function requestMeeting() {
    tableVisit=null;
    endGreeting();
    practice=null;
    const stop = closestStop().stop;
    leaveTable();
    if (!leavingSeat) clearPath();
    state = 'meeting'; trail = []; waited = 0; cooldown = 0;
    // Stand on the shoulder so a driver has room to arrive beside him.
    rendezvous = shoulder(stop);
    return stop.id;
  }
  function inviteToTable(seat) {
    const target = [seat.x,seat.z];
    if (!following || bumpTarget.active || practice || dining || leavingSeat || gap(here(),target) > 8 || playerGap > 7) return false;
    // Follow the patio aisle around the stools to the far side of the grill.
    const aisle = seat.approach;
    const approach = foot.plan(here(),aisle[0]);
    if (!approach) return false;
    const end = [...aisle,target];
    if (end.slice(1).some((point,i) => !clearLine(end[i],point))) return false;
    path = [...approach.points,...end.slice(1)];
    waypoint = 1; pathGoal = target;
    dining = {seat, target, aisleIndex:approach.points.length-1, phase:'walking', time:0, tasted:false};
    state = 'dining'; gesture = 'idle'; gestureTime = 0;
    return true;
  }
  function serveAtTable() {
    if (dining?.phase !== 'seated' || dining.tasted) return false;
    dining.tasted = true; dining.phase = 'eating'; dining.time = 0;
    return true;
  }
  function leaveTable() {
    if (!dining) return false;
    // If his invitation changes while he walks in, only retrace the part of
    // the narrow aisle that he actually used. Resume normal navigation outside it.
    const aisle = dining.seat.approach;
    const count = dining.phase === 'walking' ? Math.max(0,waypoint-dining.aisleIndex) : aisle.length;
    const out = aisle.slice(0,count).reverse();
    clearPath();
    leavingSeat = out.length > 0;
    if (leavingSeat) { path = [here(),...out]; waypoint = 1; }
    dining = null; trail = []; cooldown = 0;
    state = following ? 'follow' : 'return';
    gesture = 'look'; gestureTime = 0;
    return true;
  }
  function update(elapsed, dt, player, {paused=false, active=true, reducedMotion=false} = {}) {
    const pp = player?.root?.position;
    if (!pp) return;
    const you = [pp.x, pp.z], p = here();
    playerGap = gap(p,you);
    if (paused || dt <= 0) return;
    dt = Math.min(dt,.15);
    if (greeting) {
      if (active && player.mode==='walk' && playerGap<=3.6) {
        face(you[0]-p[0],you[1]-p[1],dt);
        gestureTime+=dt;
        model.animate(elapsed,dt,{speed:0,gesture,gestureTime,reducedMotion});
        return;
      }
      endGreeting();
    }
    if (bumpTarget.active || practice) {
      if (practice && active && playerGap>18) {
        cancelBumperGame();
        return;
      } else {
        model.animate(elapsed,dt,{speed:0,gesture:'idle',reducedMotion,bump:bumpPose});
        return;
      }
    }
    if (observer.active && active && !dining && !leavingSeat) {
      speed = observer.update(dt,player);
      model.animate(elapsed,dt,{speed,gesture:'idle',reducedMotion});
      return;
    }
    cooldown -= dt; gestureTime += dt;
    if (!dining && gestureTime > 4 + (gesture === 'think' ? 2 : 0)) idleGesture();
    if (dining && (gap(you,dining.target)>8 || (player.mode && player.mode!=='walk'))) leaveTable();
    let pace = 1.35;
    if (dining) {
      pace = 1.8;
      if (dining.phase !== 'walking') {
        face(Math.sin(dining.seat.yaw),Math.cos(dining.seat.yaw),dt);
        dining.time += dt;
        if (dining.phase === 'eating' && dining.time >= 2.8) {
          dining.phase = 'seated'; dining.time = 0;
        }
      }
    } else if (leavingSeat) {
      pace = 1.8;
    } else if(tableVisit && (state==='table-walk'||state==='table-watch')){
      pace=2.45;
      if(!path.length){
        state='table-watch';face(tableVisit.x-p[0],tableVisit.z-p[1],dt);waited+=dt;
        gesture=waited%9<4?'think':'look';
        if(waited>38 || (following && playerGap>10)){tableVisit=null;state=following?'follow':'return';cooldown=0;waited=0;}
      }
    } else if (state === 'follow') {
      const last = trail.at(-1);
      if (!last || gap(last,you) > .75) {
        if (last && gap(last,you)>12) { trail=[]; clearPath(); cooldown=0; }
        trail.push(you);
        if (trail.length > 90) trail.shift();
      }
      if (playerGap <= 2.1 && clearLine(p,you)) {
        clearPath();
        face(you[0]-p[0],you[1]-p[1],dt);
      } else if (cooldown <= 0 && (!path.length || !pathGoal || gap(pathGoal,you)>2)) {
        // Aim at the player's actual track. Their most recent accessible footfall also
        // works when they are standing tight against a bench or a doorway.
        const latest = trail.at(-1);
        if (!routeTo(latest)) {
          // A footstep beside a door may be too tight for the road navigator's
          // car clearance. Rejoin a recent visible footstep or the last safe route.
          for (let i=trail.length-2; i>=0; i--) {
            const d = gap(p,trail[i]);
            if (d > .45 && d <= 20 && clearLine(p,trail[i])) {
              routeTo(trail[i]); break;
            }
          }
        }
        cooldown = playerGap > 22 ? 2.2 : .65;
      }
      pace = playerGap > 5 ? 3.7 : 2.55;
    } else if (state === 'outing') {
      if (!path.length) {
        if (waited === 0) { gesture = 'look'; gestureTime = 0; }
        face(outing.x-p[0],outing.z-p[1],dt);
        if ((waited+=dt) >= 14) { state='return'; cooldown=0; }
      }
      pace = 1.85;
    } else if (state === 'return' || state === 'meeting') {
      const target = state === 'return' ? home : rendezvous;
      if (gap(p,target)<.38) {
        clearPath();
        if (state === 'return') { state='roam'; pause=3; }
        else if (active && playerGap < 4.1) {
          waited += dt;
          if (waited >= 4) { state=following?'follow':'roam'; pause=5; }
        }
      } else if (!path.length && cooldown <= 0) { routeTo(target); cooldown=2; }
      pace = state === 'return' ? 2.15 : 1.8;
    } else {
      untilOuting -= dt;
      if (!path.length) {
        if (gap(p,home)>15) { state='return'; cooldown=0; }
        else if ((pause-=dt) <= 0) {
          if (random()<.76) startWander();
          else { idleGesture(); pause=3+random()*3; }
        }
      }
    }
    speed = walk(dt,pace);
    if (!path.length) {
      leavingSeat = false;
      if (dining?.phase === 'walking') { dining.phase = 'seated'; dining.time = 0; }
    }
    position.y = groundAt(position.x,position.z);
    const passing=active && player.mode==='walk' && !dining && !leavingSeat && !tableVisit;
    model.animate(elapsed,dt,{speed,gesture,gestureTime,reducedMotion,
      visitor:passing && playerGap<6 && clearLine(p,you) ? pp : null,
      diningPose:dining?.phase === 'walking' ? null : dining?.phase, diningTime:dining?.time || 0});
  }
  return {position, update, visitSunTable, setFollowing, requestMeeting, inviteToTable, serveAtTable, leaveTable,
    bumpTarget, armBumperGame, cancelBumperGame, beginGreeting, endGreeting, canGreet,
    get greeting() { return greeting; },
    startWatching, stopWatching, getEyePosition:model.getEyePosition, observerRoot:root,
    get watching() { return observer.active; },
    get diningState() { return dining?.phase || null; },
    get following() { return following; }, get gesture() { return gesture; },
    get state() { return state; }, get catchingUp() { return following && playerGap>9; },
    get destinationId() { return state === 'outing' ? outing.id : base.id; },
    get stopId() { return closestStop().stop.id; },
    get dialogueStopId() { const near=closestStop(); return near.distance<14?near.stop.id:'trail'; },
  };
}
