import * as THREE from 'three';
import { batchStatic } from './batch.js';
import { axleOffset, rallyCoachwork, rallyWheel } from './rally-coachwork.js';

const WHEEL_RADIUS = 0.29;
const HALF_TRACK = 0.525;

function decalTexture(draw, width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// The closed-roof variant used by the coastal map has a tapered glasshouse.
function shell(rings, closeTop = true) {
  const vertices = rings.flatMap(([rear, front, halfWidth, y]) => [
    rear, y, -halfWidth, rear, y, halfWidth,
    front, y, halfWidth, front, y, -halfWidth,
  ]);
  const indices = [0, 2, 1, 0, 3, 2];
  for (let layer = 0; layer < rings.length - 1; layer += 1) {
    for (let edge = 0; edge < 4; edge += 1) {
      const a = layer * 4 + edge;
      const b = layer * 4 + (edge + 1) % 4;
      indices.push(a, b, b + 4, a, b + 4, a + 4);
    }
  }
  const last = (rings.length - 1) * 4;
  if (closeTop) indices.push(last, last + 1, last + 2, last, last + 2, last + 3);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  geometry.setIndex(indices);
  const faces = geometry.toNonIndexed();
  faces.computeVertexNormals();
  geometry.dispose();
  return faces;
}

export function createCar(scene, obstacles, canDriveOnLand, start, createCockpit, vehicleScale=1) {
  const root = new THREE.Group();
  root.name = 'Drivable rally car';
  scene.add(root);
  const body = new THREE.Group(), chassis = new THREE.Group();
  root.add(body);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const wheelGeometry = new THREE.CylinderGeometry(1, 1, 1, createCockpit ? 24 : 14);
  const paint = (color,roughness,metalness=0) => new THREE.MeshStandardMaterial({color,roughness,metalness});
  const coral = paint(0xf05025,createCockpit ? .27 : .36,createCockpit ? .30 : .17);
  const cream = paint(0xffebc4,.36,.17);
  const rubber = paint(0x252b2d,.93);
  const silver = paint(0xc2c7c2,.31,createCockpit ? .60 : .38);
  const dark = paint(0x263338,.93);
  const redLamp = paint(0xc63e33,.34);
  redLamp.emissive.setHex(0xff3824);
  redLamp.emissiveIntensity=.10;
  const amber = paint(0xfcaa43,.34);
  const headlight = new THREE.MeshStandardMaterial({color: 0xffe6a1, emissive: 0xffd777, emissiveIntensity: 0.28});

  function mesh(parent, geometry, material, x = 0, y = 0, z = 0) {
    const obj = new THREE.Mesh(geometry, material);
    obj.position.set(x, y, z);
    parent.add(obj);
    return obj;
  }
  function block(parent, material, x, y, z, lx, ly, lz) {
    const obj = mesh(parent, box, material, x, y, z);
    obj.scale.set(lx, ly, lz);
    return obj;
  }
  function disk(parent, material, x, y, z, radius, depth, axis) {
    const obj = mesh(parent, wheelGeometry, material, x, y, z);
    obj.scale.set(radius, depth, radius);
    if (axis === 'x') obj.rotation.z = Math.PI / 2;
    if (axis === 'z') obj.rotation.x = Math.PI / 2;
    return obj;
  }
  function pillar(x1, y1, z1, x2, y2, z2) {
    const start = new THREE.Vector3(x1, y1, z1);
    const end = new THREE.Vector3(x2, y2, z2);
    const line = end.clone().sub(start);
    const center = start.addScaledVector(line, 0.5);
    const obj = block(chassis, cream, center.x, center.y, center.z, 0.044, line.length(), 0.045);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), line.normalize());
  }

  const finishes={coral,cream,rubber,silver,dark};
  rallyCoachwork(chassis,finishes,block,disk,!createCockpit);
  block(chassis,rubber,0,.265,0,1.91,.10,.77);
  const cockpit = createCockpit?.(body);
  if (!cockpit) {
    const glass = new THREE.MeshStandardMaterial({color: 0x55858b, metalness: 0.15, roughness: 0.32, flatShading: true});
    mesh(chassis, shell([
      [-0.93, 0.47, 0.53, 0.64],
      [-0.70, 0.12, 0.425, 1.004],
    ]), glass).castShadow = true;
    mesh(chassis, shell([
      [-0.74, 0.16, 0.455, 0.985],
      [-0.71, 0.14, 0.44, 1.052],
      [-0.66, 0.10, 0.395, 1.069],
    ]), cream).castShadow = true;
  }

  const numberTexture = decalTexture((ctx, w, h) => {
    ctx.fillStyle = '#ffebc4';
    ctx.beginPath();
    ctx.ellipse(w / 2, h / 2, w * 0.48, h * 0.45, 0, 0, 2 * Math.PI);
    ctx.fill();
    ctx.fillStyle = '#273b3c';
    ctx.font = 'italic 900 74px Arial, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', w * 0.49, h * 0.54);
  }, 160, 100);
  const numberMaterial = new THREE.MeshBasicMaterial({map: numberTexture, transparent: true, depthWrite: false});
  const stopLamps=new THREE.Group();
  for (const side of [-1, 1]) {
    if (!cockpit) {
      pillar(0.45, 0.64, side * 0.53, 0.115, 1.0, side * 0.428);
      pillar(-0.93, 0.64, side * 0.53, -0.698, 1.0, side * 0.428);
      pillar(-0.30, 0.64, side * 0.53, -0.30, 1.0, side * 0.428);
      block(chassis, coral, -0.28, 1.073, side * 0.13, 0.68, 0.01, 0.118);
    }
    block(chassis, dark, -0.21, 0.593, side * 0.568, 0.13, 0.028, 0.028);
    block(chassis, silver, -0.21, 0.597, side * 0.584, 0.089, 0.011, 0.012);
    block(chassis, rubber, 0.28, 0.707, side * 0.57, 0.065, 0.034, 0.16);
    block(chassis, coral, 0.28, 0.722, side * 0.649, 0.13, 0.075, 0.075);
    block(chassis, cream, 0.77, 0.645, side * 0.128, 0.625, 0.012, 0.132);
    const number = mesh(chassis, new THREE.PlaneGeometry(0.40, 0.217), numberMaterial, -0.016, 0.444, side * 0.582);
    if (side < 0) number.rotation.y = Math.PI;
  }
  block(chassis, rubber, 1.157, 0.422, 0, 0.048, 0.171, 1.003);
  for (const side of [-1, 1]) {
    disk(chassis, silver, 1.182, 0.462, side * 0.393, 0.106, 0.039, 'x');
    disk(chassis, headlight, 1.206, 0.463, side * 0.393, 0.077, 0.024, 'x');
    disk(chassis, dark, 1.183, 0.485, side * 0.143, 0.103, 0.069, 'x');
    disk(chassis, headlight, 1.227, 0.487, side * 0.143, 0.081, 0.016, 'x');
    block(stopLamps, redLamp, -1.167, 0.473, side * 0.396, 0.037, 0.085, 0.172);
    block(chassis, amber, -1.167, 0.473, side * 0.49, 0.043, 0.085, 0.054);
  }
  block(chassis,dark,-1.156,.447,0,.031,.117,.305);
  block(chassis,cream,-1.175,.447,0,.013,.087,.264);
  for(const z of [-.114,.114]) block(chassis,silver,-1.184,.447,z,.005,.012,.012);
  const plateInk=decalTexture((ctx,w,h)=>{
    ctx.fillStyle='#2b4140'; ctx.textAlign='center'; ctx.textBaseline='middle';
    ctx.font='bold 58px Arial, sans-serif'; ctx.fillText('12',w/2,h/2);
  },100,64);
  const plate=mesh(chassis,new THREE.PlaneGeometry(.096,.067),
    new THREE.MeshBasicMaterial({map:plateInk,transparent:true,depthWrite:false}),-1.184,.447,0);
  plate.rotation.y=-Math.PI/2;

  batchStatic(chassis);
  batchStatic(stopLamps);
  const stopGlass=stopLamps.children[0].material;
  body.add(chassis,stopLamps);
  const wheels = [];
  const wheelTemplate=rallyWheel(finishes,disk);
  for (const x of [-axleOffset, axleOffset]) {
    for (const side of [-1, 1]) {
      const steer = new THREE.Group();
      steer.name = 'Rally wheel carrier';
      steer.position.set(x, WHEEL_RADIUS, side * HALF_TRACK);
      root.add(steer);
      const roll = new THREE.Group();
      steer.add(roll);
      const rim=wheelTemplate.clone();
      rim.scale.z=side;
      roll.add(rim);
      wheels.push({steer, roll, front: x > 0});
    }
  }
  const shadowTexture = decalTexture((ctx, w, h) => {
    const grad = ctx.createRadialGradient(w / 2, h / 2, w * 0.12, w / 2, h / 2, w / 2);
    grad.addColorStop(0, 'rgba(19,42,37,0.42)');
    grad.addColorStop(0.55, 'rgba(19,42,37,0.29)');
    grad.addColorStop(1, 'rgba(19,42,37,0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);
  }, 64);
  const shadow = mesh(root, new THREE.PlaneGeometry(3.3, 1.88), new THREE.MeshBasicMaterial({
    map: shadowTexture, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1,
  }), 0, 0.008, 0);
  shadow.rotation.x = -Math.PI / 2;

  let speed = 0;
  let heading = 0;
  let steering = 0;
  let tilt = 0;
  let pitch = 0;
  let wheelAngle = 0;
  // Collision checks only need the obstacles in the cell containing each axle.
  const cellSize = 14;
  const cells = new Map();
  const radius=.47*vehicleScale;
  const cellKey = (column, row) => column + ',' + row;
  for (const rect of obstacles) {
    const left = Math.floor((rect.x-rect.halfX-radius)/cellSize);
    const right = Math.floor((rect.x+rect.halfX+radius)/cellSize);
    const back = Math.floor((rect.z-rect.halfZ-radius)/cellSize);
    const front = Math.floor((rect.z+rect.halfZ+radius)/cellSize);
    for (let column=left; column<=right; column++) {
      for (let row=back; row<=front; row++) {
        const key=cellKey(column,row);
        if (!cells.has(key)) cells.set(key,[]);
        cells.get(key).push(rect);
      }
    }
  }
  const carFootprint = { offsets:[-.65*vehicleScale,.65*vehicleScale], radius };
  function blocked(x, z, yaw, footprint = carFootprint) {
    for (const offset of footprint.offsets) {
      const px = x + Math.cos(yaw) * offset;
      const pz = z - Math.sin(yaw) * offset;
      if (!canDriveOnLand(px, pz)) return true;
      const neighbors = cells.get(cellKey(Math.floor(px/cellSize),Math.floor(pz/cellSize)));
      if (!neighbors) continue;
      for (const rect of neighbors) {
        if (rect.enabled===false || rect===footprint.support || (rect.openToPedestrians && footprint.offsets.length===1)) continue;
        if (rect.blocksCircle) {
          if (rect.blocksCircle(px,pz,footprint.radius)) return true;
          continue;
        }
        const dx = Math.max(0, Math.abs(px - rect.x) - rect.halfX);
        const dz = Math.max(0, Math.abs(pz - rect.z) - rect.halfZ);
        if (dx * dx + dz * dz < footprint.radius * footprint.radius) return true;
      }
    }
    return false;
  }
  function reset(x = start.parkX, z = start.parkZ, yaw = 0) {
    speed = steering = pitch = tilt = wheelAngle = 0;
    heading = yaw;
    root.position.set(x, 0.13, z);
    root.rotation.y = yaw;
    body.rotation.set(0, 0, 0);
    stopGlass.emissiveIntensity=.10;
    cockpit?.pose(0);
    for (const wheel of wheels) {
      wheel.roll.rotation.z = 0;
      wheel.steer.rotation.y = 0;
    }
  }
  reset();
  function step(dt, controls) {
    const previousSpeed = speed;
    const throttle = Number(Boolean(controls.forward)) - Number(Boolean(controls.back));
    const turn = Number(Boolean(controls.left)) - Number(Boolean(controls.right));
    const friction = controls.brake ? 21 : 2.45 + Math.abs(speed) * 0.26;
    if (!controls.brake && throttle) {
      const accel = Math.sign(speed) === -throttle ? 15 : throttle > 0 ? 7.7 : 5.5;
      speed = THREE.MathUtils.clamp(speed + throttle * accel * dt, -4.2, 9);
    } else {
      speed = Math.sign(speed) * Math.max(0, Math.abs(speed) - friction * dt);
    }
    steering = THREE.MathUtils.damp(steering, turn, 9, dt);
    const nextHeading = heading + steering * 2.35 * Math.tanh(speed / 3.25) * dt;
    const nx = root.position.x + Math.cos(nextHeading) * speed * dt;
    const nz = root.position.z - Math.sin(nextHeading) * speed * dt;
    if (blocked(nx, nz, nextHeading)) {
      speed = 0;
    } else {
      heading = nextHeading;
      root.position.x = nx;
      root.position.z = nz;
    }
    tilt = THREE.MathUtils.damp(tilt, -steering * speed * 0.009, 6.8, dt);
    pitch = THREE.MathUtils.damp(pitch, THREE.MathUtils.clamp((speed - previousSpeed) / dt * 0.0035, -0.056, 0.029), 7.4, dt);
    wheelAngle -= speed * dt / (vehicleScale*WHEEL_RADIUS);
  }
  function update(dt, controls = {}) {
    let remaining = THREE.MathUtils.clamp(dt, 0, 0.15);
    while (remaining > 0.00001) {
      const interval = Math.min(1 / 60, remaining);
      step(interval, controls);
      remaining -= interval;
    }
    root.rotation.y = heading;
    body.rotation.set(tilt, 0, pitch);
    stopGlass.emissiveIntensity=controls.brake || (controls.back && speed>.15) ? 1.2 : .10;
    cockpit?.pose(steering, dt, speed);
    for (const wheel of wheels) {
      wheel.roll.rotation.z = wheelAngle;
      if (wheel.front) wheel.steer.rotation.y = steering * 0.43;
    }
  }
  function stop() {
    speed = steering = 0;
    stopGlass.emissiveIntensity=.10;
    cockpit?.pose(0);
  }
  const roadNormal=new THREE.Vector3(), up=new THREE.Vector3(0,1,0), heights=new Float64Array(4);
  let lastX=NaN, lastZ=NaN, lastHeading=NaN;
  function fitRoad(assembly,heightAt) {
    const {x,z}=root.position, yaw=root.rotation.y;
    if (x===lastX && z===lastZ && yaw===lastHeading) return;
    lastX=x; lastZ=z; lastHeading=yaw;
    const c=Math.cos(yaw), s=Math.sin(yaw);
    let height=0;
    for (let i=0;i<wheels.length;i++) {
      const p=wheels[i].steer.position;
      heights[i]=heightAt(x+vehicleScale*(c*p.x+s*p.z),z+vehicleScale*(-s*p.x+c*p.z));
      height+=heights[i]/4;
    }
    // Pitch and roll about the mean of the four contact patches. A single
    // tire on a paving lip takes up the remaining height in its suspension.
    const grade=THREE.MathUtils.clamp((heights[2]+heights[3]-heights[0]-heights[1])/(4*axleOffset*vehicleScale),-.32,.32);
    const camber=THREE.MathUtils.clamp((heights[1]+heights[3]-heights[0]-heights[2])/(4*HALF_TRACK*vehicleScale),-.28,.28);
    assembly.quaternion.setFromUnitVectors(up,roadNormal.set(-grade,1,-camber).normalize());
    assembly.position.y=height-root.position.y;
    for (let i=0;i<wheels.length;i++) {
      const p=wheels[i].steer.position;
      const travel=(heights[i]-height)/vehicleScale-grade*p.x-camber*p.z;
      p.y=WHEEL_RADIUS+THREE.MathUtils.clamp(travel,-.082,.082);
    }
  }
  return {root, update, reset, stop, blocked, fitRoad, setOccupied: cockpit?.setOccupied, updateDetail: cockpit?.updateDetail,
    firstPersonHead:cockpit?.firstPersonHead, getEyePosition:cockpit?.getEyePosition,
    get speed() { return speed; }};
}
