import { canDriveOnLand } from './geography.js';
import { runningSpeed } from './walking-pace.js';

// Follow the planned road with the same steering, throttle and brakes as a player.
// The car owns its position, collision tests, turning radius and wheel animation.
export function createMouseDriver(car, obstacles = []) {
  let path = [];
  let distances = [];
  let segment = 0;
  let status = 'idle';
  let gear = 1;
  let chosenGear = false;
  let bestRemaining = Infinity;
  let stalledTime = 0;
  let turnCheck = 0;
  let parkingMove = null;
  let jog = false;

  function setRoute(points, options = {}) {
    if (!points?.length) { cancel(); return; }
    jog = car.mode === 'walk' && options.jog === true;
    path = [points[0]];
    distances = [0];
    for (const point of points.slice(1)) {
      const last = path[path.length - 1];
      const length = Math.hypot(point[0] - last[0], point[1] - last[1]);
      if (length < .001) continue;
      path.push(point);
      distances.push(distances[distances.length - 1] + length);
    }
    segment = 0;
    status = 'driving';
    chosenGear = false;
    bestRemaining = Infinity;
    stalledTime = 0;
    turnCheck = 0;
    parkingMove = null;
  }
  function cancel() {
    status = 'idle';
    jog = false;
    path = [];
    distances = [];
  }
  // Project only onto the upcoming portion of the path. A distant loop can
  // run alongside the car without making it skip the remainder of that loop.
  function progressAt(x, z) {
    let nearest = Infinity;
    let progress = distances[segment];
    const start = segment;
    let end = distances[start] + 10;
    for (let i=segment; i<path.length-1 && distances[i]<end; i++) {
      const [ax, az] = path[i], [bx, bz] = path[i+1];
      const dx = bx - ax, dz = bz - az;
      const fraction = Math.max(0, Math.min(1, ((x-ax)*dx + (z-az)*dz)/(dx*dx + dz*dz)));
      const squared = (x-ax-dx*fraction)**2 + (z-az-dz*fraction)**2;
      if (squared >= nearest) continue;
      nearest = squared;
      progress = distances[i] + fraction*(distances[i+1]-distances[i]);
      // A straight connector can itself exceed the search horizon. Include
      // the turn just ahead of the walker without jumping to a distant loop.
      if (i===start) end=Math.max(end,progress+2);
      segment = i;
    }
    return progress;
  }
  function pointAt(distance) {
    let i = segment;
    while (i < path.length-1 && distances[i+1] < distance) i++;
    if (i === path.length-1) return path[i];
    const t = (distance-distances[i]) / (distances[i+1]-distances[i]);
    return [path[i][0]+(path[i+1][0]-path[i][0])*t, path[i][1]+(path[i+1][1]-path[i][1])*t];
  }
  function angleDifference(yaw, desired) {
    const angle = desired-yaw;
    return Math.atan2(Math.sin(angle),Math.cos(angle));
  }
  // A jog is opt-in per route. Look far enough ahead to brake to walking
  // pace before a bend, then let the usual close-range steering take over.
  function straightAhead(along, remaining, x, z, desired) {
    if (remaining < 1.85 || Math.abs(angleDifference(car.root.rotation.y,desired))>.22) return false;
    const [u,v]=pointAt(along+1.8);
    const dx=u-x, dz=v-z;
    return dx*Math.cos(desired)-dz*Math.sin(desired)>1.65 &&
      Math.abs(dx*Math.sin(desired)+dz*Math.cos(desired))<.19;
  }
  function hasTurningRoom(x,z) {
    const radius = 4.4;
    if (obstacles.some(rect => Math.abs(x-rect.x) < rect.halfX+radius &&
                               Math.abs(z-rect.z) < rect.halfZ+radius)) return false;
    for (let i=0; i<8; i++) {
      const angle=i*Math.PI/4;
      if (!canDriveOnLand(x+Math.cos(angle)*radius,z+Math.sin(angle)*radius)) return false;
    }
    return true;
  }
  function update(dt) {
    if (status !== 'driving') return {};
    const { x, z } = car.root.position;
    const [endX, endZ] = path[path.length - 1];
    const gap = Math.hypot(endX-x, endZ-z);
    const along = progressAt(x,z);
    const length = distances[distances.length - 1];
    const remaining = Math.max(gap,length-along);
    const speed = Math.abs(car.speed);
    const arrivalRadius=car.mode==='walk' ? .18 : .55;
    if (remaining < arrivalRadius) {
      if (speed < .08) status = 'arrived';
      return {brake:true};
    }
    if (remaining < bestRemaining-.18) {
      bestRemaining = remaining;
      stalledTime = 0;
    } else if ((stalledTime += dt) > 4.5) {
      status = 'blocked';
      return {brake:true};
    }

    // A pedestrian can turn tightly around a car door, a counter or a grill table.
    const lookahead = car.mode === 'walk' ? .40+speed*.04 : 2.3+speed*.22;
    const aim = pointAt(Math.min(length, along+lookahead));
    const desired = Math.atan2(z-aim[1], aim[0]-x);
    const forwardAngle = angleDifference(car.root.rotation.y,desired);
    if (car.mode === 'walk' || car.mode === 'bike') {
      // People turn to face a waypoint; a bike can also be turned at walking pace.
      // Keep the same route when changing transport, without the car's parking manoeuvre.
      chosenGear = false;
      parkingMove = null;
      const stoppingDistance=car.mode==='walk' ? remaining-arrivalRadius*.65 : remaining;
      const routeJog=jog && car.mode==='walk' && straightAhead(along,remaining,x,z,desired);
      return {travelHeading:desired, routeJog,
        travelSpeed:Math.min(routeJog?runningSpeed:car.maxSpeed,Math.sqrt(10*stoppingDistance))};
    }
    if (!chosenGear) {
      // Reverse into nearby points behind the car. Longer trips use the
      // forward gear unless there is only room to back out (e.g. a bridge).
      gear = Math.abs(forwardAngle)>1.85 && (remaining<18 || !hasTurningRoom(x,z)) ? -1 : 1;
      chosenGear = true;
    } else if (gear < 0 && remaining > 18 && (turnCheck -= dt) <= 0) {
      turnCheck = .7;
      if (hasTurningRoom(x,z)) gear = 1;
    } else if (remaining<3 && Math.abs(forwardAngle)>(Math.PI-.30) && speed<1.4) {
      gear = -1;
    }
    const heading = car.root.rotation.y + (gear < 0 ? Math.PI : 0);
    const turn = angleDifference(heading,desired);
    const angle = Math.abs(turn);
    // A point close to the door of the car can sit inside its turning circle.
    // Make room with the opposite gear, then steer back toward the point.
    if (!parkingMove && remaining < 3 && angle > .7 && gap < 3.25*Math.sin(angle)) {
      parkingMove = {x, z, gear:-gear};
    }
    if (parkingMove) {
      if (Math.hypot(x-parkingMove.x,z-parkingMove.z) < 2.4) {
        if (car.speed*parkingMove.gear < -.1) return {brake:true};
        return {forward:parkingMove.gear>0 && speed<2, back:parkingMove.gear<0 && speed<2};
      }
      parkingMove = null;
    }
    if (car.speed*gear < -.1) return {brake:true};
    const cornerSpeed = angle > .9 ? 1.5 : angle > .46 ? 2.65 : angle > .19 ? 4.8 : 7.8;
    const stoppingSpeed = Math.sqrt(22*Math.max(0,remaining-.28));
    const target = Math.min(cornerSpeed,stoppingSpeed,gear < 0 ? 3.8 : 8);
    const steering = turn*gear;
    return {
      forward: gear > 0 && speed < target,
      back: gear < 0 && speed < target,
      left: steering > .033,
      right: steering < -.033,
      brake: speed > target+.65,
    };
  }
  return {setRoute, cancel, update,
    get active() { return status === 'driving'; },
    get status() { return status; },
  };
}
