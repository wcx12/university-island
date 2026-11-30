const rangeFor = mode => mode === 'walk' ? 4.2 : mode === 'bike' ? 4.7 : 4.9;
const directions = [0, -.62, .62, -1.23, 1.23, -1.88, 1.88, -2.52, 2.52, Math.PI];

// A companion can stand on either side of the traveller. Reject sightlines
// through buildings or trees before moving him to the roadside.
function blocksView(box, x, z, dx, dz, limit) {
  const padding = box.halfX < .48 && box.halfZ < .48 ? .62 : .12;
  let enter = 0, leave = limit;
  for (const [start, step, centre, half] of [[x, dx, box.x, box.halfX], [z, dz, box.z, box.halfZ]]) {
    const offset = start - centre, extent = half + padding;
    if (Math.abs(step) < .00001) {
      if (Math.abs(offset) > extent) return false;
    } else {
      const a = (-extent-offset)/step, b = (extent-offset)/step;
      enter = Math.max(enter, Math.min(a,b));
      leave = Math.min(leave, Math.max(a,b));
      if (enter > leave) return false;
    }
  }
  return true;
}

export function createWolfObserver({root, obstacles, canWalkAt, clearLine, groundAt, face}) {
  const pos = root.position;
  let active = false, bearing = 0, checkIn = 0, goal = null, lastPlayer = null;
  let lastMode;
  function hasView(x, z, player) {
    const dx = player.x-x, dz = player.z-z, distance = Math.hypot(dx,dz);
    // The traveller can stand close enough to a wall to touch it.
    const limit = 1-.18/Math.max(.18,distance);
    return !obstacles.some(box => blocksView(box,x,z,dx,dz,limit));
  }
  function clearFooting(player, x, z) {
    return canWalkAt(x,z,.08) && (!player.canWalkAt || player.canWalkAt(x,z,.08));
  }
  function chooseSpot(player, angle, reachable) {
    const p = player.root.position, dist = rangeFor(player.mode);
    for (const range of [dist, dist*.76, dist*1.27]) {
      for (const offset of directions) {
        const heading = angle+offset, x = p.x+Math.cos(heading)*range, z = p.z+Math.sin(heading)*range;
        if (clearFooting(player,x,z) && hasView(x,z,p) &&
            (!reachable || clearLine([pos.x,pos.z],[x,z]))) return {x,z,heading};
      }
    }
    return null;
  }
  function start(player, holdPosition) {
    if (active) return true;
    if (!player?.root) return false;
    const p = player.root.position, dx = pos.x-p.x, dz = pos.z-p.z, distance = Math.hypot(dx,dz);
    const forward = -player.root.rotation.y;
    // Keep his existing place in a shared scene. Otherwise invite him to the
    // front quarter, where the driver or walker's face is immediately visible.
    bearing = distance > .01 ? Math.atan2(dz,dx) : forward+.63;
    if (!holdPosition && !(distance >= 3 && distance <= 6.1 &&
        Math.cos(bearing-forward) > .2 && hasView(pos.x,pos.z,p) && clearFooting(player,pos.x,pos.z))) {
      const spot = chooseSpot(player,forward+.63,false);
      if (!spot) return false;
      pos.set(spot.x,groundAt(spot.x,spot.z),spot.z);
      bearing = spot.heading;
    }
    if (!holdPosition) root.rotation.y = Math.atan2(p.x-pos.x,p.z-pos.z);
    lastPlayer = {x:p.x,z:p.z};
    lastMode = player.mode; checkIn = 0; goal = null; active = true;
    return true;
  }
  function update(dt, player) {
    const p = player.root.position;
    const jumped = Math.hypot(p.x-lastPlayer.x,p.z-lastPlayer.z)>12;
    const distance = Math.hypot(p.x-pos.x,p.z-pos.z);
    lastPlayer.x = p.x; lastPlayer.z = p.z;
    checkIn -= dt;
    if (jumped || checkIn<=0 || player.mode!==lastMode) {
      lastMode = player.mode;
      checkIn = .21;
      const visible = distance < 13 && hasView(pos.x,pos.z,p);
      const spot = chooseSpot(player,bearing,visible && !jumped);
      if (spot) {
        // A change of island stop or a blind corner is a cut back to his
        // eyes. In open space he walks, leaving the ground view continuous.
        if (!visible || jumped) pos.set(spot.x,groundAt(spot.x,spot.z),spot.z);
        bearing = spot.heading;
        goal = spot;
      } else goal = null;
    }
    let speed = 0;
    if (goal) {
      const dx = goal.x-pos.x, dz = goal.z-pos.z, d = Math.hypot(dx,dz);
      // Let the traveller cross part of his field of view before he follows.
      const room = distance < 2.9 ? .08 : .85;
      const step = Math.min(Math.max(0,d-room), (3.8+Math.abs(player.speed || 0))*dt);
      if (step>.0001) {
        const x = pos.x+dx/d*step, z = pos.z+dz/d*step;
        if (clearFooting(player,x,z)) {
          pos.set(x,groundAt(x,z),z);
          speed = step/dt;
        }
      }
    }
    face(p.x-pos.x,p.z-pos.z,dt);
    return speed;
  }
  return {
    start, update,
    get active() { return active; },
    stop() { active=false; goal=null; lastPlayer=null; },
  };
}
