import * as THREE from 'three';
import { batchStatic } from '../batch.js';

// Model space matches the rally car: +X faces forward, Z spans the shoulders.
const cube = new THREE.BoxGeometry();
const tube = new THREE.CylinderGeometry(1, 1, 1, 8);
const round = new THREE.IcosahedronGeometry(1, 1);
const up = new THREE.Vector3(0, 1, 0);
const paints = new Map();
const skin = '#dbab88', hair = '#3b3430', ink = '#283c41', jade = '#377d72';
const jacket = '#428d81', cream = '#ffebc8', denim = '#43576a', ochre = '#d89340';

function piece(group, shape, color, x, y, z, sx = 1, sy = 1, sz = 1) {
  if (!paints.has(color)) paints.set(color, new THREE.MeshStandardMaterial({color, roughness: .85, flatShading: true}));
  const mesh = new THREE.Mesh(shape, paints.get(color));
  mesh.position.set(x, y, z);
  mesh.scale.set(sx, sy, sz);
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
  return mesh;
}

function rod(group, color, from, to, radius) {
  const a = new THREE.Vector3(...from), b = new THREE.Vector3(...to);
  const direction = b.clone().sub(a);
  const middle = a.lerp(b, .5);
  const mesh = piece(group, tube, color, middle.x, middle.y, middle.z, radius, direction.length(), radius);
  mesh.quaternion.setFromUnitVectors(up, direction.normalize());
}

// Horizontal tailored sections, listed from the hem up as [y, depth, width, offset X].
function cut(group, color, rings, z = 0) {
  const vertices = [], indices = [];
  const sides = 8;
  for (const [height, depth, width, x = 0] of rings) {
    for (let j = 0; j < sides; j++) {
      const azimuth = (j + .5) / sides * Math.PI * 2;
      vertices.push(x + depth * Math.cos(azimuth), height, width * Math.sin(azimuth));
    }
  }
  for (let row = 0; row < rings.length - 1; row++) {
    for (let j = 0; j < sides; j++) {
      const a = row * sides + j, b = row * sides + (j + 1) % sides;
      indices.push(a, a+sides, b, b, a+sides, b+sides);
    }
  }
  const last = (rings.length - 1) * sides;
  for (let j = 1; j < sides - 1; j++) indices.push(0, j, j+1, last, last+j+1, last+j);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return piece(group,geometry,color,0,0,z);
}

function studentBody() {
  const body = new THREE.Group();
  cut(body,jacket,[[0,.158,.229], [.07,.171,.243], [.39,.173,.246], [.55,.15,.285], [.62,.115,.19]]);
  cut(body,jade,[[.008,.16,.232], [.045,.169,.246]]);
  piece(body,cube,cream,.158,.293,0,.023,.49,.047);
  for (const side of [-1,1]) {
    rod(body,jade,[.137,.57,side*.12],[.169,.48,side*.062],.042);
    rod(body,'#384c43',[.055,.587,side*.205],[.145,.335,side*.198],.033);
    rod(body,'#655542',[.145,.335,side*.198],[.105,.105,side*.199],.028);
  }
  piece(body,cube,'#dfa645',.161,.391,.108,.019,.039,.06);
  // The roll-top and square patch make the same daypack readable from behind on either rig.
  cut(body,'#976536',[[.045,.076,.149,-.175],[.11,.113,.196,-.210],[.45,.109,.204,-.208],[.52,.081,.186,-.198]]);
  piece(body,round,ochre,-.226,.287,0,.119,.222,.207);
  piece(body,cube,'#e9b45d',-.215,.486,0,.215,.112,.354).rotation.z=-.08;
  piece(body,cube,'#775439',-.314,.368,0,.026,.164,.047);
  piece(body,cube,cream,-.334,.332,0,.024,.041,.062);
  piece(body,round,'#b98243',-.302,.154,0,.052,.085,.137);
  cut(body,skin,[[.57,.088,.088,.005],[.76,.092,.091,.005]]);
  cut(body,skin,[[.704,.104,.101,.031],[.739,.162,.155,.034],[.83,.199,.194,.009],
    [.97,.202,.199,.001],[1.036,.181,.187,-.008],[1.082,.117,.136,-.014]]);
  for (const side of [-1,1]) {
    piece(body,round,skin,-.012,.853,side*.178,.053,.069,.042);
    piece(body,round,'#43382f',.178,.873,side*.081,.018,.025,.022);
    piece(body,cube,hair,.179,.92,side*.085,.02,.018,.064).rotation.x=side*.10;
  }
  piece(body,round,'#cf9678',.188,.835,0,.033,.039,.039);
  cut(body,hair,[[.928,.195,.201,-.012],[1.016,.214,.216,-.018],
    [1.104,.177,.183,-.033],[1.134,.078,.090,-.057]]);
  piece(body,round,hair,-.139,.929,0,.112,.136,.182);
  for (const side of [-1,1]) piece(body,round,hair,-.028,.946,side*.166,.121,.091,.05);
  piece(body,round,'#51423a',.109,1.041,.032,.121,.096,.145).rotation.x=-.26;
  piece(body,round,hair,.149,.982,.091,.077,.077,.079).rotation.z=.25;
  batchStatic(body);
  return body;
}

function arm(side, riding) {
  const shoulder = new THREE.Group(), forearm = new THREE.Group();
  const elbow = riding ? [.155,-.253,side*.04] : [-.041,-.272,side*.034];
  const palm = riding ? [.392,-.299,side*.036] : [.048,-.444,side*.047];
  const wrist = palm.map((v,i)=>v-elbow[i]);
  rod(shoulder,jacket,[0,0,0],elbow,.098);
  piece(shoulder,round,jacket,...elbow,.089,.089,.089);
  rod(forearm,jade,[0,0,0],wrist,.074);
  piece(forearm,round,skin,...wrist,.069,.074,.064);
  batchStatic(shoulder); batchStatic(forearm);
  forearm.position.set(...elbow);
  shoulder.add(forearm);
  shoulder.position.set(-.003,.523,side*.217);
  return {shoulder,forearm};
}

const thighLength = .44, shinLength = .44;
function leg(side) {
  const thigh = new THREE.Group(), shin = new THREE.Group(), shoe = new THREE.Group();
  cut(thigh,denim,[[-thighLength,.084,.091],[-.31,.11,.106],[-.10,.124,.127],[.045,.104,.117]]);
  cut(shin,denim,[[-shinLength,.079,.087],[-.365,.090,.092],[-.12,.097,.099],[.038,.089,.094]]);
  cut(shin,'#738492',[[-.422,.088,.094],[-.35,.096,.099]]);
  cut(shoe,'#e8d9b8',[[-.095,.158,.093,.041],[-.052,.162,.097,.04]]);
  cut(shoe,'#344a49',[[-.054,.162,.096,.04],[-.014,.154,.091,.038],[.066,.105,.08,.006]]);
  piece(shoe,cube,cream,.084,.031,0,.069,.018,.115).rotation.z=-.24;
  batchStatic(thigh); batchStatic(shin); batchStatic(shoe);
  shin.position.y=-thighLength; shoe.position.y=-shinLength;
  thigh.add(shin); shin.add(shoe); thigh.position.z=side*.126;
  return {thigh,shin,shoe};
}

// Analytic two-link knees keep soles on the pavement or planted on the pedals.
function poseLeg({thigh,shin,shoe}, dx, dy, footAngle = 0) {
  const d = THREE.MathUtils.clamp(Math.hypot(dx,dy), .02, thighLength+shinLength-.0001);
  const bend = Math.acos(THREE.MathUtils.clamp((d*d-thighLength**2-shinLength**2)/(2*thighLength*shinLength),-1,1));
  thigh.rotation.z=Math.atan2(dx,-dy)+Math.atan2(shinLength*Math.sin(bend),thighLength+shinLength*Math.cos(bend));
  shin.rotation.z=-bend;
  shoe.rotation.z=footAngle-thigh.rotation.z-shin.rotation.z;
}

function student(riding) {
  const hips=new THREE.Group(), body=studentBody();
  const arms=[arm(-1,riding),arm(1,riding)], legs=[leg(-1),leg(1)];
  body.add(...arms.map(a=>a.shoulder));
  hips.add(body,...legs.map(l=>l.thigh));
  return {hips,body,arms,legs};
}

const tireRadius=.424, wheelY=.425;
function wheel() {
  const disc=new THREE.Group();
  piece(disc,new THREE.TorusGeometry(.391,.033,6,32),ink,0,0,0);
  piece(disc,new THREE.TorusGeometry(.362,.018,5,32),'#dbcba4',0,0,0);
  for (let i=0;i<8;i++) {
    const angle=i*Math.PI/4;
    rod(disc,'#8eaaa7',[.041*Math.cos(angle+.65),.041*Math.sin(angle+.65),0],
      [.355*Math.cos(angle),.355*Math.sin(angle),0],.009);
  }
  rod(disc,'#778c88',[0,0,-.086],[0,0,.086],.043);
  piece(disc,cube,'#d58e3d',.209,.162,0,.073,.035,.023).rotation.z=.65;
  batchStatic(disc);
  return disc;
}

function bicycle() {
  const frame=new THREE.Group(), fork=new THREE.Group();
  const red='#bc6244', copper='#e29463', alloy='#b6c4b3';
  const backX=-.71, frontX=.72, crankX=-.034, crankY=.482, forkX=.48, forkY=.91;
  // Open tubes leave the diamond, rear stays and drive train visible against the road.
  rod(frame,red,[crankX,crankY,0],[-.235,1.011,0],.05);
  rod(frame,red,[crankX,crankY,0],[forkX,.836,0],.062);
  rod(frame,copper,[-.211,.941,0],[forkX,forkY,0],.042);
  rod(frame,red,[forkX+.028,.828,0],[forkX-.015,.961,0],.055);
  for (const side of [-1,1]) {
    rod(frame,red,[crankX,crankY,side*.029],[backX,wheelY,side*.073],.026);
    rod(frame,copper,[-.221,.956,side*.033],[backX,wheelY,side*.073],.026);
    rod(frame,alloy,[-.848,.865,side*.086],[backX,wheelY,side*.076],.014);
  }
  rod(frame,ink,[-.25,1.098,0],[-.221,.955,0],.034);
  piece(frame,round,'#614b40',-.265,1.091,0,.175,.051,.121);
  piece(frame,cube,alloy,-.739,.876,0,.424,.032,.177);
  piece(frame,new THREE.TorusGeometry(.456,.022,5,24,Math.PI*.92),'#c39a70',backX,wheelY,0).rotation.z=.13;
  const chainRing = new THREE.TorusGeometry(.098,.013,5,16);
  piece(frame,chainRing,'#afaaa0',crankX,crankY,.077);
  rod(frame,ink,[backX,.462,.074],[crankX,crankY+.089,.077],.011);
  rod(frame,ink,[backX,.386,.074],[crankX,crankY-.089,.077],.011);
  batchStatic(frame);
  for (const side of [-1,1]) {
    rod(fork,copper,[0,-.037,side*.029],[frontX-forkX,wheelY-forkY,side*.07],.029);
    rod(fork,alloy,[-.037,.243,0],[-.09,.273,side*.148],.022);
    rod(fork,alloy,[-.09,.273,side*.148],[-.235,.286,side*.234],.022);
    rod(fork,ink,[-.235,.286,side*.234],[-.301,.285,side*.257],.029);
  }
  rod(fork,alloy,[0,-.051,0],[-.037,.243,0],.028);
  piece(fork,round,'#f2d39b',.084,-.042,0,.065,.052,.055);
  piece(fork,new THREE.TorusGeometry(.454,.02,5,18,Math.PI*.73),'#c39a70',frontX-forkX,wheelY-forkY,0).rotation.z=.39;
  batchStatic(fork);
  const front=wheel(), rear=wheel();
  front.position.set(frontX-forkX,wheelY-forkY,0);
  rear.position.set(backX,wheelY,0);
  fork.add(front); fork.position.set(forkX,forkY,0);
  const cranks=new THREE.Group(), pedals=[];
  for (const side of [-1,1]) {
    rod(cranks,'#8d968a',[0,0,side*.098],[side*.163,0,side*.137],.022);
    const pedal=new THREE.Group();
    piece(pedal,cube,ink,0,0,0,.120,.035,.095);
    piece(pedal,cube,'#eab56a',.061,.002,0,.009,.014,.056);
    batchStatic(pedal);
    pedals.push(pedal);
  }
  batchStatic(cranks);
  for (let i=0;i<2;i++) {
    const side=i===0?-1:1;
    pedals[i].position.set(side*.163,0,side*.148);
    cranks.add(pedals[i]);
  }
  cranks.position.set(crankX,crankY,0);
  frame.add(fork,rear,cranks);
  return {frame,front,rear,fork,cranks,pedals,crankX,crankY};
}

export function createTravelModels() {
  const walk=new THREE.Group(), bike=new THREE.Group();
  walk.name='Student on foot'; bike.name='Student on a campus bicycle';
  const walker=student(false), rider=student(true), cycle=bicycle();
  walk.add(walker.hips); bike.add(cycle.frame); cycle.frame.add(rider.hips);
  walk.scale.setScalar(1.14); bike.scale.setScalar(1.14);
  let stride=0, gait=0, crank=-.53, roll=0, steerAngle=0;

  function animate(mode, dt, speed, steer=0, reach=0) {
    if (mode==='walk') {
      gait=THREE.MathUtils.damp(gait, Math.min(1,Math.abs(speed)/1.25),11,dt);
      stride+=Math.PI*2*speed*dt/1.45;
      const hipY=.927+.014*gait*Math.cos(2*stride)-.06*reach;
      walker.hips.position.y=hipY;
      walker.body.rotation.x=.04*gait*Math.sin(stride);
      walker.body.rotation.z=-.046*gait-.16*reach;
      for (let i=0;i<2;i++) {
        const angle=stride+i*Math.PI;
        const forward=Math.sin(angle)*gait;
        const lift=Math.max(0,Math.cos(angle))**1.8*gait;
        poseLeg(walker.legs[i],-.014+.232*forward,.096+.14*lift-hipY,.13*lift);
        const workingArm = i===1;
        walker.arms[i].shoulder.rotation.z=-.47*forward+(workingArm ? .99 : .18)*reach;
        walker.arms[i].forearm.rotation.z=(workingArm ? .25 : .10)*reach;
      }
    } else if (mode==='bike') {
      steerAngle=THREE.MathUtils.damp(steerAngle,steer,12,dt);
      roll-=speed*dt/(tireRadius*1.14);
      crank-=speed*dt/1.04;
      cycle.front.rotation.z=cycle.rear.rotation.z=roll;
      cycle.fork.rotation.y=steerAngle*.24;
      cycle.frame.rotation.x=.032*steerAngle*Math.min(1,Math.abs(speed)/2);
      cycle.cranks.rotation.z=crank;
      rider.hips.position.set(-.251,1.104,0);
      rider.body.rotation.z=-.315;
      for (let i=0;i<2;i++) {
        const side=i===0?-1:1;
        const dx=cycle.crankX+side*.163*Math.cos(crank)-.026-rider.hips.position.x;
        const dy=cycle.crankY+side*.163*Math.sin(crank)+.107-rider.hips.position.y;
        poseLeg(rider.legs[i],dx,dy);
        cycle.pedals[i].rotation.z=-crank;
      }
    }
  }
  animate('walk',0,0); animate('bike',0,0);
  return {walk,bike,animate};
}
