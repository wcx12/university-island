import * as THREE from 'three';
import { batchStatic } from '../batch.js';

function shelter({group,box,beam,obstacles}, x, z) {
  const house = group();
  house.position.set(x,0,z);
  const timber = '#986646', framing = '#d0ab77', roof = '#aa634b';
  box(house,0,.09,0,2.97,.18,2.32,'#b4a387');
  box(house,0,.94,-1.05,2.72,1.54,.18,timber);
  for (const side of [-1,1]) {
    box(house,side*1.28,.94,0,.16,1.54,2.05,'#b68a60');
    box(house,side*.99,.94,1.00,.69,1.54,.14,'#bd9264');
    box(house,side*.65,.96,1.10,.13,1.6,.12,framing);
    for (const offset of [-.18,.12]) {
      box(house,side*(1+offset),.92,1.08,.035,1.42,.035,timber);
    }
    box(house,side*1.33,.94,1.04,.16,1.63,.17,framing);
  }
  // The opening and low stable door remain visible under the projecting gable.
  box(house,0,.46,1.02,1.19,.58,.12,timber);
  beam(house,[-.55,.21,1.10],[.54,.70,1.10],.048,framing);
  box(house,0,.76,1.05,1.23,.09,.17,framing);
  box(house,0,1.72,1.02,2.79,.15,.19,framing);
  for (const end of [-1,1]) {
    const front=end*1.06;
    for (const side of [-1,1]) {
      beam(house,[side*1.37,1.74,front],[0,2.53,front],.095,framing);
    }
    box(house,0,2.10,front,.12,.75,.14,framing);
  }
  const pitch=Math.atan2(.86,1.53);
  for (const side of [-1,1]) {
    const roofPanel=box(house,side*.77,2.14,0,1.82,.16,2.60,roof);
    roofPanel.rotation.z=-side*pitch;
    for (const rz of [-1.19,-.63,0,.63,1.19]) {
      beam(house,[0,2.63,rz],[side*1.55,1.77,rz],.033,'#c28666');
    }
  }
  box(house,0,2.61,0,.16,.12,2.62,'#945541');
  // Fresh hay shows through the open upper half of the door.
  box(house,-.70,.42,.32,.88,.46,.72,'#d8b76d');
  for (const offset of [-.25,.18]) {
    box(house,-.70+offset,.43,.32,.05,.47,.74,'#92764d');
  }
  obstacles.push({x,z,halfX:1.49,halfZ:1.16});
}

function alpaca(kit, animatedRoot, x, z) {
  const { cylinder } = kit;
  const fleece = new THREE.IcosahedronGeometry(1,1);
  const materials = new Map();
  const ivory='#f4e3b7', wool='#ead4a7', cream='#f8eccd', tan='#cbb588';
  const muzzle='#ddc9a4', dark='#483e39';
  function tuft(parent, color, px,py,pz, sx,sy,sz) {
    if (!materials.has(color)) {
      materials.set(color,new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
    }
    const mesh=new THREE.Mesh(fleece,materials.get(color));
    mesh.position.set(px,py,pz);
    mesh.scale.set(sx,sy,sz);
    mesh.castShadow=mesh.receiveShadow=true;
    parent.add(mesh);
    return mesh;
  }

  const body=new THREE.Group(), neck=new THREE.Group();
  for (const front of [-1,1]) {
    for (const side of [-1,1]) {
      const legX=.51*front+.06*side;
      cylinder(body,legX,.49,side*.22,.105,.08,.68,tan,8);
      tuft(body,wool,legX,.72,side*.22,.15,.26,.14);
      tuft(body,dark,legX-.04,.135,side*.22,.13,.12,.095);
    }
  }
  tuft(body,wool,.02,1.02,0,.86,.50,.42);
  for (const side of [-1,1]) {
    for (const [px,py,color] of [[-.48,1.08,ivory],[-.10,1.12,cream],[.3,1.10,ivory],[.55,1.02,wool]]) {
      tuft(body,color,px,py,side*.16,.36,.39,.30);
    }
  }
  tuft(body,ivory,.78,1.13,0,.19,.27,.17).rotation.z=.68;
  tuft(neck,wool,-.12,.46,0,.25,.62,.24).rotation.z=.20;
  tuft(neck,ivory,-.21,.73,0,.23,.42,.22);
  tuft(neck,cream,-.30,1.04,0,.29,.31,.26);
  tuft(neck,muzzle,-.52,1.00,0,.24,.16,.19);
  tuft(neck,dark,-.715,1.033,0,.067,.054,.100);
  for (const side of [-1,1]) {
    const ear=tuft(neck,ivory,-.18,1.37,side*.155,.09,.255,.073);
    ear.rotation.x=.22*side; ear.rotation.z=-.15;
    const inner=tuft(neck,'#c1947f',-.240,1.39,side*.16,.044,.164,.043);
    inner.rotation.x=.22*side; inner.rotation.z=-.15;
    tuft(neck,dark,-.425,1.119,side*.207,.047,.052,.035);
  }
  tuft(neck,ivory,-.415,1.24,0,.20,.119,.18);

  // Bake each rigid part in its local coordinates, then join them at the shoulder.
  batchStatic(body);
  batchStatic(neck);
  neck.position.set(-.54,1.10,0);
  body.add(neck);
  body.position.set(x,0,z);
  body.rotation.y=.28;
  body.scale.setScalar(1.09);
  animatedRoot.add(body);
  kit.obstacles.push({x,z,halfX:1.10,halfZ:.49});

  function lookAround(elapsed) {
    const dip=Math.max(0,Math.sin(elapsed*.47-.8));
    neck.rotation.z=.055+.63*dip**3;
    neck.rotation.y=.07+.25*Math.sin(elapsed*.63);
  }
  lookAround(0);
  return lookAround;
}

export function addAlpacaHome(kit, x, z, animatedRoot) {
  shelter(kit,x,z);
  return alpaca(kit,animatedRoot,x-2.9,z+.30);
}
