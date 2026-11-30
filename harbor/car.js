import * as THREE from 'three';

const WHEEL_RADIUS = 0.29;

function decalTexture(draw, width, height = width) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  draw(canvas.getContext('2d'), width, height);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

// Each horizontal ring has its own length and track width, so the hood, hatch
// and wheel arches have the slightly bevelled panels of a die-cast car.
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

export function createCar(scene, obstacles, canDriveOnLand, start, createCockpit) {
  const root = new THREE.Group();
  root.name = 'Drivable rally car';
  scene.add(root);
  const chassis = new THREE.Group();
  root.add(chassis);
  const box = new THREE.BoxGeometry(1, 1, 1);
  const wheelGeometry = new THREE.CylinderGeometry(1, 1, 1, 14);
  const paint = color => new THREE.MeshStandardMaterial({color, roughness: 0.76, flatShading: true});
  const coral = paint(0xf05025);
  const cream = paint(0xffebc4);
  const rubber = paint(0x243334);
  const silver = paint(0xaab4a9);
  const dark = paint(0x293f42);
  const redLamp = paint(0xa63325);
  const amber = paint(0xf4a643);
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

  mesh(chassis, shell([
    [-1.04, 1.10, 0.50, 0.24],
    [-1.15, 1.17, 0.57, 0.33],
    [-1.16, 1.16, 0.58, 0.54],
    [-1.10, 1.08, 0.52, 0.64],
  ], !createCockpit), coral).castShadow = true;
  block(chassis, rubber, 0, 0.265, 0, 1.91, 0.10, 1.01);
  const cockpit = createCockpit?.(chassis);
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
  for (const side of [-1, 1]) {
    if (!cockpit) {
      pillar(0.45, 0.64, side * 0.53, 0.115, 1.0, side * 0.428);
      pillar(-0.93, 0.64, side * 0.53, -0.698, 1.0, side * 0.428);
      pillar(-0.30, 0.64, side * 0.53, -0.30, 1.0, side * 0.428);
      block(chassis, coral, -0.28, 1.073, side * 0.13, 0.68, 0.01, 0.118);
    }
    block(chassis, dark, -0.03, 0.594, side * 0.545, 0.13, 0.028, 0.028);
    block(chassis, rubber, 0.28, 0.707, side * 0.57, 0.065, 0.034, 0.16);
    block(chassis, coral, 0.28, 0.722, side * 0.649, 0.13, 0.075, 0.075);
    block(chassis, cream, 0.77, 0.645, side * 0.128, 0.625, 0.012, 0.132);
    const number = mesh(chassis, new THREE.PlaneGeometry(0.43, 0.245), numberMaterial, -0.04, 0.452, side * 0.582);
    if (side < 0) number.rotation.y = Math.PI;
  }
  block(chassis, rubber, 1.157, 0.422, 0, 0.048, 0.171, 1.003);
  block(chassis, silver, 1.186, 0.305, 0, 0.096, 0.075, 1.125);
  block(chassis, silver, -1.174, 0.32, 0, 0.092, 0.075, 1.095);
  for (const side of [-1, 1]) {
    disk(chassis, silver, 1.182, 0.462, side * 0.393, 0.106, 0.039, 'x');
    disk(chassis, headlight, 1.206, 0.463, side * 0.393, 0.077, 0.024, 'x');
    disk(chassis, dark, 1.183, 0.485, side * 0.143, 0.103, 0.069, 'x');
    disk(chassis, headlight, 1.227, 0.487, side * 0.143, 0.081, 0.016, 'x');
    block(chassis, redLamp, -1.165, 0.473, side * 0.41, 0.036, 0.085, 0.205);
    block(chassis, amber, -1.167, 0.473, side * 0.49, 0.043, 0.085, 0.054);
  }
  block(chassis, cream, -1.17, 0.453, 0, 0.030, 0.09, 0.23);

  const wheels = [];
  for (const x of [-0.74, 0.74]) {
    for (const side of [-1, 1]) {
      const steer = new THREE.Group();
      steer.position.set(x, WHEEL_RADIUS, side * 0.525);
      root.add(steer);
      const roll = new THREE.Group();
      steer.add(roll);
      disk(roll, rubber, 0, 0, 0, WHEEL_RADIUS, 0.245, 'z').castShadow = true;
      disk(roll, silver, 0, 0, side * 0.130, 0.19, 0.027, 'z');
      disk(roll, cream, 0, 0, side * 0.150, 0.145, 0.020, 'z');
      for (let spoke = 0; spoke < 3; spoke += 1) {
        const angle = spoke * Math.PI * 2 / 3;
        disk(roll, dark, Math.cos(angle) * 0.088, Math.sin(angle) * 0.088,
          side * 0.163, 0.027, 0.008, 'z');
      }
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
  const cellKey = (column, row) => column + ',' + row;
  for (const rect of obstacles) {
    const left = Math.floor((rect.x-rect.halfX-.47)/cellSize);
    const right = Math.floor((rect.x+rect.halfX+.47)/cellSize);
    const back = Math.floor((rect.z-rect.halfZ-.47)/cellSize);
    const front = Math.floor((rect.z+rect.halfZ+.47)/cellSize);
    for (let column=left; column<=right; column++) {
      for (let row=back; row<=front; row++) {
        const key=cellKey(column,row);
        if (!cells.has(key)) cells.set(key,[]);
        cells.get(key).push(rect);
      }
    }
  }
  const carFootprint = { offsets:[-0.65, 0.65], radius:.47 };
  function blocked(x, z, yaw, footprint = carFootprint) {
    for (const offset of footprint.offsets) {
      const px = x + Math.cos(yaw) * offset;
      const pz = z - Math.sin(yaw) * offset;
      if (!canDriveOnLand(px, pz)) return true;
      const neighbors = cells.get(cellKey(Math.floor(px/cellSize),Math.floor(pz/cellSize)));
      if (!neighbors) continue;
      for (const rect of neighbors) {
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
    chassis.rotation.set(0, 0, 0);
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
    wheelAngle -= speed * dt / WHEEL_RADIUS;
  }
  function update(dt, controls = {}) {
    let remaining = THREE.MathUtils.clamp(dt, 0, 0.15);
    while (remaining > 0.00001) {
      const interval = Math.min(1 / 60, remaining);
      step(interval, controls);
      remaining -= interval;
    }
    root.rotation.y = heading;
    chassis.rotation.set(tilt, 0, pitch);
    cockpit?.pose(steering, dt, speed);
    for (const wheel of wheels) {
      wheel.roll.rotation.z = wheelAngle;
      if (wheel.front) wheel.steer.rotation.y = steering * 0.43;
    }
  }
  function stop() {
    speed = steering = 0;
    cockpit?.pose(0);
  }
  return {root, update, reset, stop, blocked, setOccupied: cockpit?.setOccupied,
    firstPersonHead:cockpit?.firstPersonHead, getEyePosition:cockpit?.getEyePosition,
    get speed() { return speed; }};
}
