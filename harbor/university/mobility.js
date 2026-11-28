import { createCar } from '../car.js';
import { createTravelModels } from './travel-models.js';
import { Group } from 'three';

const footprints = {
  walk: {offsets:[0], radius:.27},
  bike: {offsets:[-.52,.52], radius:.29},
};
const topSpeed = { walk:2.35, bike:5.6 };

function approach(current, target, amount) {
  return current + Math.max(-amount, Math.min(amount, target-current));
}

function turnAngle(from, to) {
  return Math.atan2(Math.sin(to-from), Math.cos(to-from));
}

export function createCampusTraveler(scene, obstacles, onLand, start) {
  const car = createCar(scene, obstacles, onLand, start);
  const root = car.root;
  const bodywork = new Group();
  bodywork.add(...root.children.slice());
  root.add(bodywork);
  root.name = 'Campus traveller';
  let models;
  let mode = 'car', speed = 0, steering = 0;

  function stop() {
    speed = steering = 0;
    car.stop();
    if (mode !== 'car') models.animate(mode, 0, 0, 0);
  }
  function reset(x, z, yaw = 0) {
    car.reset(x, z, yaw);
    stop();
  }
  function setMode(next) {
    if (mode === next) return true;
    if (next !== 'car' && !Object.hasOwn(footprints, next)) return false;
    const {x,z} = root.position;
    // A pedestrian can stand in gaps too narrow to take out a bicycle or car.
    if (car.blocked(x, z, root.rotation.y, footprints[next])) return false;
    if (!models) {
      models = createTravelModels();
      root.add(models.walk, models.bike);
    }
    mode = next;
    bodywork.visible = next === 'car';
    models.walk.visible = next === 'walk';
    models.bike.visible = next === 'bike';
    reset(x, z, root.rotation.y);
    return true;
  }
  function step(dt, input) {
    const throttle = Number(Boolean(input.forward)) - Number(Boolean(input.back));
    const turn = Number(Boolean(input.left)) - Number(Boolean(input.right));
    const yaw = root.rotation.y;
    let heading = yaw, target = 0;
    if (input.travelHeading !== undefined || mode === 'walk') {
      // Walk in the on-screen arrow direction. The road follower supplies a world heading.
      if (input.travelHeading !== undefined || throttle || turn) {
        const goal = input.travelHeading ?? (input.screenForward ?? Math.PI/2) + Math.atan2(turn, throttle);
        const delta = turnAngle(yaw, goal);
        const maxTurn = dt * (mode === 'walk' ? 9 : 3.1);
        heading = yaw + Math.max(-maxTurn, Math.min(maxTurn, delta));
        target = (input.travelSpeed ?? topSpeed[mode]) * Math.max(0, Math.cos(goal-heading));
        steering = Math.max(-1, Math.min(1, delta*1.5));
      } else steering = 0;
    } else {
      // A bicycle coasts when the rider stops pedalling and turns as it rolls.
      steering = approach(steering, turn, 6*dt);
      target = throttle > 0 ? topSpeed.bike : throttle < 0 ? -1.55 : 0;
      heading += steering * 2.65 * Math.tanh(speed/2) * dt;
    }
    if (input.brake) target = 0;
    const slowing = input.brake || target*speed < 0 || (input.travelHeading !== undefined && target < speed);
    const accel = mode === 'walk' ? 17 : slowing ? 10 : target ? 3.8 : 2.2;
    speed = approach(speed, target, accel*dt);
    const nx = root.position.x + Math.cos(heading)*speed*dt;
    const nz = root.position.z - Math.sin(heading)*speed*dt;
    const footprint = footprints[mode];
    if (!car.blocked(nx,nz,heading,footprint)) {
      root.position.x = nx;
      root.position.z = nz;
      root.rotation.y = heading;
    } else {
      speed = 0;
      if (!car.blocked(root.position.x,root.position.z,heading,footprint)) root.rotation.y = heading;
    }
  }
  function update(dt, input = {}) {
    if (mode === 'car') { car.update(dt,input); return; }
    let remaining = Math.min(.15, Math.max(0,dt));
    while (remaining > .00001) {
      const interval = Math.min(1/60, remaining);
      step(interval, input);
      remaining -= interval;
    }
    models.animate(mode, dt, speed, steering);
  }
  return {root, setMode, update, reset, stop, get mode() { return mode; },
    get speed() { return mode === 'car' ? car.speed : speed; },
    get maxSpeed() { return topSpeed[mode] ?? 9; }};
}
