import * as THREE from 'three';
import { batchStatic } from '../batch.js';

const wheelY = .425, rearX = -.71, frontX = .72;
const crankX = -.034, crankY = .482, forkX = .48, forkY = .91;
const paint = '#af4c37', lightPaint = '#cf694b', cream = '#f3dcb0';
const metal = '#acb6ac', gunmetal = '#657574', rubber = '#303c3b', leather = '#6f4834';
const unitBar = new THREE.CylinderGeometry(1, 1, 1, 10);
const unitBox = new THREE.BoxGeometry();
const dome = new THREE.SphereGeometry(1, 16, 10);
const up = new THREE.Vector3(0, 1, 0), across = new THREE.Vector3(0, 0, 1);
const surfaces = new Map();

function part(group, shape, color, x = 0, y = 0, z = 0, sx = 1, sy = 1, sz = 1) {
  if (!surfaces.has(color)) {
    const alloy=color===metal || color===gunmetal, enamel=color===paint || color===lightPaint || color===cream;
    surfaces.set(color,new THREE.MeshStandardMaterial({color,
      roughness:alloy?.34:enamel?.39:color===rubber?.96:.70,metalness:alloy?.68:enamel?.22:0}));
  }
  const mesh = new THREE.Mesh(shape, surfaces.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function bar(group, color, a, b, radius) {
  const from = new THREE.Vector3(...a), to = new THREE.Vector3(...b);
  const delta = to.sub(from), length = delta.length();
  const mid = from.addScaledVector(delta, .5);
  const mesh = part(group, unitBar, color, mid.x, mid.y, mid.z, radius, length, radius);
  mesh.quaternion.setFromUnitVectors(up, delta.divideScalar(length));
  return mesh;
}

function bend(group, color, points, radius, segments = 12) {
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  return part(group, new THREE.TubeGeometry(curve, segments, radius, 6, false), color);
}

function hoop(group, color, radius, section, x = 0, y = 0, z = 0, divisions = 48) {
  return part(group, new THREE.TorusGeometry(radius, section, 8, divisions), color, x, y, z);
}

function makeWheel() {
  const wheel = new THREE.Group();
  hoop(wheel, rubber, .39, .034);
  for (const side of [-1, 1]) {
    hoop(wheel, '#bda07a', .385, .006, 0, 0, side * .031);
    hoop(wheel, metal, .36, .011, 0, 0, side * .012);
    bar(wheel, gunmetal, [0, 0, side * .031], [0, 0, side * .053], .038);
  }
  // Alternating flanges and lacing leave the rim open when seen from the side.
  for (let i = 0; i < 20; i++) {
    const angle = i / 20 * Math.PI * 2, side = i % 2 ? -1 : 1;
    const flangeAngle = angle + (i % 4 < 2 ? 1 : -1) * .88;
    bar(wheel, '#95a5a1', [.036 * Math.cos(flangeAngle), .036 * Math.sin(flangeAngle), side * .046],
      [.356 * Math.cos(angle), .356 * Math.sin(angle), side * .008], .0055);
  }
  bar(wheel, metal, [0, 0, -.084], [0, 0, .084], .025);
  part(wheel, unitBox, '#e8a44a', .236, .119, 0, .078, .022, .022).rotation.z = .45;
  bar(wheel, gunmetal, [0, -.351, 0], [0, -.320, 0], .0065);
  batchStatic(wheel);
  return wheel;
}

// A shallow crowned sheet rather than a solid ring over the tires.
function mudguard(group, x, y, start, end) {
  const edge = [[-.047,.440],[-.039,.450],[0,.454],[.039,.450],[.047,.440],
    [.042,.437],[.035,.445],[0,.448],[-.035,.445],[-.042,.437]];
  const positions = [], indices = [], steps = 28;
  for (let i = 0; i <= steps; i++) {
    const t = start + (end - start) * i / steps;
    for (const [width, radius] of edge) positions.push(x + radius * Math.cos(t), y + radius * Math.sin(t), width);
  }
  for (let i = 0; i < steps; i++) for (let j = 0; j < edge.length; j++) {
    const a = i * edge.length + j, b = i * edge.length + (j + 1) % edge.length;
    indices.push(a, a + edge.length, b, b, a + edge.length, b + edge.length);
  }
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  skin.setIndex(indices); skin.computeVertexNormals();
  part(group, skin, '#bdb5a0');
}

function saddle(group) {
  // Slices taper into a narrow nose; the slightly raised cantle cups the rider.
  const slices = [[-.432,1.106,.016,.017],[-.407,1.103,.099,.032],[-.339,1.096,.123,.040],
    [-.268,1.088,.109,.043],[-.200,1.087,.065,.034],[-.112,1.091,.043,.027],[-.083,1.094,.019,.018]];
  const positions = [], indices = [], steps = 16;
  for (const [x, y, width, height] of slices) for (let j = 0; j < steps; j++) {
    const a = j * Math.PI * 2 / steps;
    positions.push(x, y + height * Math.cos(a), width * Math.sin(a));
  }
  for (let i = 0; i < slices.length - 1; i++) for (let j = 0; j < steps; j++) {
    const a = i * steps + j, b = i * steps + (j + 1) % steps;
    indices.push(a, b, a + steps, b, b + steps, a + steps);
  }
  const last = (slices.length - 1) * steps;
  for (let j = 1; j < steps - 1; j++) indices.push(0, j+1, j, last, last+j, last+j+1);
  const skin = new THREE.BufferGeometry();
  skin.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  skin.setIndex(indices); skin.computeVertexNormals();
  part(group, skin, leather);
  for (const s of [-1, 1]) {
    bend(group, '#9d7754', slices.map(([x,y,w]) => [x, y+.003, s*w]), .004);
    bend(group, gunmetal, [[-.389,1.09,s*.071],[-.329,1.043,s*.060],
      [-.218,1.041,s*.038],[-.134,1.083,s*.029]], .009);
    part(group, dome, '#c6a07a', -.387,1.124,s*.074,.011,.009,.01);
  }
}

function frameParts(frame) {
  const bb = [crankX,crankY,0], seat = [-.22,.962,0], head = [forkX,forkY,0];
  bar(frame, paint, bb, [-.235,1.009,0], .047);
  bar(frame, paint, bb, [.503,.836,0], .052);
  bar(frame, lightPaint, seat, head, .033);
  bar(frame, paint, [.514,.820,0], [.462,.968,0], .053);
  // Two short enamel bands around the down tube follow its true direction.
  const lower = new THREE.Vector3(...bb), upper = new THREE.Vector3(.503,.836,0);
  for (const [lo, hi] of [[.672,.702],[.721,.737]]) {
    bar(frame, cream, lower.clone().lerp(upper,lo).toArray(), lower.clone().lerp(upper,hi).toArray(), .053);
  }
  bar(frame, metal, [-.222,.958,0],[-.253,1.069,0],.026);
  bar(frame, gunmetal, [-.227,.974,0],[-.234,1.000,0],.051);
  saddle(frame);
  mudguard(frame, rearX, wheelY, .27, 3.35);
  for (const s of [-1, 1]) {
    bar(frame, paint, [crankX,crankY,s*.026],[rearX,wheelY,s*.070],.021);
    bar(frame, lightPaint, [-.218,.958,s*.025],[rearX,wheelY,s*.070],.018);
    bar(frame, metal, [rearX,wheelY,s*.083],[-.948,.911,s*.093],.010);
    bar(frame, metal, [rearX,wheelY,s*.083],[-.538,.909,s*.093],.010);
    bar(frame, gunmetal, [-.986,.908,s*.090],[-.505,.908,s*.090],.012);
    bar(frame, '#a47851', [-.964,.921,s*.053],[-.520,.921,s*.053],.016);
    bend(frame, metal, [[rearX,wheelY,s*.073],[-.908,.64,s*.066],[-1.057,.707,s*.042]],.007);
  }
  for (const x of [-.957,-.565]) bar(frame, gunmetal, [x,.909,-.101],[x,.909,.101],.010);
  part(frame, unitBox, '#623d32', -.984,.882,0,.030,.075,.08);
  part(frame, dome, '#e26c53', -1.004,.883,0,.016,.030,.032);
  // The chain remains at fixed frame coordinates, the chainwheel turns with the cranks.
  hoop(frame, gunmetal, .057,.010,rearX,wheelY,.089,24);
  bar(frame, gunmetal, [rearX-.004,wheelY+.056,.089],[crankX-.008,crankY+.101,.089],.009);
  bar(frame, gunmetal, [rearX+.004,wheelY-.056,.089],[crankX+.009,crankY-.101,.089],.009);
  batchStatic(frame);
}

function forkParts(fork) {
  const grips = [], levers = [];
  const hubX = frontX-forkX, hubY = wheelY-forkY;
  mudguard(fork,hubX,hubY,.66,3.19);
  for (const s of [-1,1]) {
    bend(fork, lightPaint, [[.015,-.047,s*.044],[.095,-.241,s*.057],
      [.161,-.418,s*.066],[hubX,hubY,s*.071]],.025);
    bar(fork, metal, [hubX,hubY,s*.073],[hubX-.354,hubY+.276,s*.044],.007);
    // The old drop grips were directly below the rider's chin. A city
    // stem lifts the gently swept bar into reach of both extended wrists.
    const grip = new THREE.Object3D();
    grip.position.set(.473-forkX,1.462-forkY,s*.266);
    const axis = new THREE.Vector3(-s*.225,s*.044,1).normalize();
    grip.quaternion.setFromUnitVectors(across,axis);
    const point = t => grip.position.clone().addScaledVector(axis,s*t).toArray();
    bend(fork,metal,[[.060,.484,0],[.057,.490,s*.090],[.045,.537,s*.154],point(-.068),point(-.045)],.017);
    bar(fork,leather,point(-.062),point(.066),.026);
    // Thin turned brass ends, a recessed ridge behind the fingers.
    for(const t of [-.060,-.050,.054,.064]) {
      bar(fork,t===-.050 || t===.054 ? '#a77647' : gunmetal,point(t-.002),point(t+.002),.027);
    }
    bar(fork,cream,point(.066),point(.068),.022);
    const clamp=point(-.079);
    bar(fork,gunmetal,point(-.092),point(-.066),.025);
    const axle=[.070,.532,s*.180];
    bar(fork,gunmetal,clamp,axle,.016);
    bar(fork,metal,[axle[0],axle[1]-.021,axle[2]],[axle[0],axle[1]+.021,axle[2]],.010);
    const lever = new THREE.Group();
    lever.position.set(...axle);
    lever.name=s<0?'Left brake lever':'Right brake lever';
    bend(lever,metal,[[0,0,0],[.018,-.011,s*.034],[.006,-.016,s*.086],[-.010,-.013,s*.125]],.0085);
    part(lever,dome,metal,-.010,-.013,s*.125,.011,.011,.011);
    batchStatic(lever);
    levers.push(lever);
    bend(fork,rubber,[axle,[.172,.496,s*.120],[.180,.298,s*.067],[.099,.042,s*.068],[.082,-.103,s*.052]],.0052,18);
    bar(fork,gunmetal,[.066,-.094,s*.051],[.102,-.124,s*.038],.012);
    grips.push(grip);
  }
  // Telescoping quill, backed by the rising section of the head tube.
  bar(fork,gunmetal,[.014,-.068,0],[-.055,.251,0],.031);
  bar(fork,cream,[-.044,.203,0],[-.046,.213,0],.0316);
  bend(fork,metal,[[-.051,.231,0],[-.085,.414,0],[-.058,.458,0],[.055,.484,0]],.024);
  bar(fork,gunmetal,[.060,.484,-.035],[.060,.484,.035],.031);
  for(const side of [-1,1]) bar(fork,metal,[.048,.498,side*.021],[.046,.516,side*.021],.006);
  bar(fork,gunmetal,[-.079,.438,0],[-.079,.465,0],.021);
  bar(fork,metal,[-.079,.459,0],[-.079,.467,0],.010);
  // Domed brass bell on the left, with its pivot, base and thumb striker.
  const bell=[.042,.557,-.129];
  bar(fork,gunmetal,[.048,.513,-.129],bell,.014);
  bar(fork,gunmetal,[.042,.546,-.129],[.042,.556,-.129],.039);
  part(fork,dome,'#cb9544',...bell,.040,.028,.040);
  bar(fork,cream,[.042,.582,-.129],[.042,.587,-.129],.007);
  bend(fork,gunmetal,[[.042,.539,-.129],[-.004,.547,-.146],[-.019,.548,-.162]],.0048,6);
  part(fork,dome,rubber,-.022,.548,-.163,.012,.009,.009);
  part(fork,dome, gunmetal,.091,-.022,0,.064,.048,.051);
  part(fork,dome, '#ffe3ab',.145,-.022,0,.018,.041,.043);
  batchStatic(fork);
  fork.add(...grips,...levers);
  let previousSpeed=0, pressure=0;
  // Natural coasting decelerates at 2.2 m/s². Engage the levers only
  // under harder braking, then ease them open around their mounting pins.
  function brake(speed,dt) {
    const decel=dt>0 ? (previousSpeed-Math.abs(speed))/dt : 0;
    previousSpeed=Math.abs(speed);
    const pull=THREE.MathUtils.smoothstep(decel,2.5,8.5);
    pressure=dt>0 ? THREE.MathUtils.damp(pressure,pull,pull>pressure?22:12,dt) : 0;
    levers[0].rotation.y=pressure*.215;
    levers[1].rotation.y=-pressure*.215;
  }
  return {grips,brake};
}

function crankset() {
  const cranks = new THREE.Group(), pedals = [];
  hoop(cranks, metal, .099,.012,0,0,.088,32);
  for (let i=0;i<5;i++) {
    const a=i*2*Math.PI/5;
    bar(cranks,gunmetal,[0,0,.088],[.094*Math.cos(a),.094*Math.sin(a),.088],.013);
  }
  bar(cranks,gunmetal,[0,0,-.098],[0,0,.101],.031);
  for (const s of [-1,1]) {
    bar(cranks,metal,[0,0,s*.100],[s*.163,0,s*.125],.019);
    bar(cranks,gunmetal,[s*.163,0,s*.121],[s*.163,0,s*.182],.012);
    const pedal = new THREE.Group();
    for (const t of [-1,1]) {
      part(pedal,unitBox,rubber,t*.052,0,0,.026,.033,.103);
      part(pedal,unitBox,gunmetal,0,0,t*.043,.092,.019,.012);
      part(pedal,unitBox,'#e6aa54',t*.067,0,0,.005,.014,.063);
    }
    batchStatic(pedal);
    pedal.position.set(s*.163,0,s*.148);
    pedals.push(pedal);
  }
  batchStatic(cranks);
  cranks.position.set(crankX,crankY,0);
  cranks.add(...pedals);
  return {cranks,pedals};
}

export function createHeroBicycle() {
  const frame = new THREE.Group(), fork = new THREE.Group();
  frameParts(frame);
  const {grips,brake} = forkParts(fork);
  const rear = makeWheel(), front = rear.clone();
  const {cranks,pedals} = crankset();
  front.position.set(frontX-forkX,wheelY-forkY,0);
  rear.position.set(rearX,wheelY,0);
  fork.add(front);
  fork.position.set(forkX,forkY,0);
  frame.add(fork,rear,cranks);
  return {frame,fork,front,rear,cranks,pedals,grips,brake,crankX,crankY};
}
