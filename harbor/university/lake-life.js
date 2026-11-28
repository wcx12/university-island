import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { addAlpacaHome } from './lake-alpaca.js';

function addDuckHouse({ group, box, beam, cylinder, polygon }) {
  const house = group();
  house.position.set(39.1, 0, -80.6);
  house.rotation.y = -.24;
  const wood = '#a96a42', trim = '#efd7a6', roof = '#537e8c';
  // An enclosed low shelter on a floating deck, with its own ramp into the lake.
  box(house, 0,.25,0, 4.32,.27,2.86, '#765842');
  for (let i=0; i<12; i++) {
    box(house,-1.94+.35*i,.42,0, .33,.12,2.84, i%3===0?'#cf9d69':'#d8ad78');
  }
  box(house,0,.98,-.90, 2.65,1.12,.15,wood);
  for (const x of [-1.25,1.25]) {
    box(house,x,1.01,-.12, .16,1.17,1.61,wood);
  }
  for (const x of [-.94,.94]) {
    box(house,x,1.01,.66, .79,1.15,.16,'#d29a62');
    for (const dx of [-.23,0,.23]) box(house,x+dx,1.01,.76, .04,1.11,.03,wood);
  }
  box(house,0,1.49,.68, 2.67,.27,.20,'#c68b59');
  for (const x of [-.53,.53]) box(house,x,.92,.78, .10,.89,.10,trim);
  box(house,0,1.37,.78, 1.14,.10,.10,trim);
  box(house,0,.53,.36, 1.17,.05,1.22,'#845d47');
  const gable=polygon(house,[[-1.38,0],[1.38,0],[0,-.84]],0,'#d39a65');
  gable.rotation.x=0;
  gable.position.set(0,1.58,.67);
  const rise=.92, run=1.58;
  for (const side of [-1,1]) {
    const panel=box(house,side*run/2,1.99,-.10,Math.hypot(run,rise),.15,1.98,roof);
    panel.rotation.z=-side*Math.atan2(rise,run);
    beam(house,[0,2.49,.93],[side*run,1.57,.93],.079,trim);
    box(house,side*run,1.55,-.1,.10,.12,2.01,'#436673');
  }
  box(house,0,2.51,-.11, .13,.11,2.02,'#72929a');
  const ramp=group(house);
  ramp.position.set(0,.34,1.93);
  ramp.rotation.x=.19;
  box(ramp,0,0,0, 1.10,.13,1.72,'#a97d54');
  for (const z of [-.55,-.26,.03,.32,.61]) box(ramp,0,.072,z,1.09,.044,.055,trim);
  for (const x of [-1.96,1.96]) {
    for (const z of [-1.16,1.17]) cylinder(house,x,.32,z,.066,.076,.58,'#715941',8);
  }
}

export function addLakeLife(kit) {
  addDuckHouse(kit);
  const animals = new THREE.Group();
  animals.name = 'North Lake animals';
  // The terrain gets merged once. Swimming birds and fish must keep their transforms.
  kit.root.parent.add(animals);
  const rounded = new THREE.IcosahedronGeometry(1,1);
  const facet = new THREE.IcosahedronGeometry(1,0);
  const ripple = new THREE.MeshBasicMaterial({color:'#7eafa5'});
  const paints = new Map();
  function part(parent, x,y,z, sx,sy,sz, color, geometry=rounded) {
    if (!paints.has(color)) {
      paints.set(color,new THREE.MeshStandardMaterial({color,roughness:.98,flatShading:true}));
    }
    const obj = new THREE.Mesh(geometry,paints.get(color));
    obj.position.set(x,y,z);
    obj.scale.set(sx,sy,sz);
    obj.castShadow = obj.receiveShadow = true;
    parent.add(obj);
    return obj;
  }
  function duck(drake, duckling=false) {
    const body = new THREE.Group();
    const plumage=duckling?'#edc870':drake?'#a49886':'#e9dfc5';
    const wings=duckling?'#ca934d':drake?'#766959':'#d6c8a8';
    const head=drake?'#355c4f':plumage;
    part(body,0,.31,0, .69,.33,.36,plumage);
    part(body,-.55,.38,0, .30,.14,.25,wings,facet).rotation.z=-.30;
    for(const side of [-1,1]) {
      part(body,-.14,.35,side*.26, .42,.17,.11,wings).rotation.z=.08;
      if(drake) part(body,-.35,.34,side*.33,.19,.065,.044,'#566879');
    }
    part(body,.34,.56,0, .25,.32,.23,drake?'#965f45':head);
    if(drake) part(body,.365,.65,0,.218,.063,.222,'#f3e3b6');
    part(body,.42,.82,0,.30,.28,.26,head);
    part(body,.74,.76,0,.22,.075,.17,drake?'#dfae4e':'#d99047',facet);
    for(const side of [-1,1]) part(body,.53,.86,side*.227,.038,.04,.029,'#403d35');
    for(const side of [-1,1]) {
      kit.polygon(body,[[.06,.28*side],[-.49,.41*side],[-1.18,.47*side],[-.51,.46*side]],.035,ripple);
    }
    batchStatic(body);
    return body;
  }

  const tail = new THREE.BufferGeometry();
  // A flat forked tail reads clearly through the water from the map camera.
  tail.setAttribute('position',new THREE.Float32BufferAttribute([
    -.44,.015,0, -.86,.035,-.27, -.72,.025,0,
    -.44,.015,0, -.72,.025,0, -.86,.035,.27,
  ],3));
  tail.computeVertexNormals();
  function koi(color, patchColor) {
    const body=new THREE.Group();
    part(body,0,0,0,.56,.088,.195,color);
    part(body,.34,.01,0,.27,.075,.16,color);
    part(body,.11,.072,0,.17,.03,.13,patchColor);
    part(body,-.21,.063,0,.13,.026,.105,patchColor);
    const fin = part(body,0,.022,0,1,1,1,color,tail);
    fin.material.side=THREE.DoubleSide;
    for (const side of [-1,1]) {
      part(body,.065,0,side*.19,.17,.026,.14,patchColor,facet).rotation.y=side*.5;
      part(body,.47,.051,side*.11,.033,.018,.025,'#564938');
    }
    batchStatic(body);
    return body;
  }

  const swimmers = [];
  function swim(model, x,z,rx,rz,height,scale,speed,phase,bob) {
    const animal=model.clone();
    animal.scale.setScalar(scale);
    animals.add(animal);
    swimmers.push({animal,x,z,rx,rz,height,speed,phase,bob});
  }
  const cream=duck(false), mallard=duck(true), young=duck(false,true);
  swim(cream,29.7,-79.7,3.8,2.05,.13,1.10,.135,2.45,.027);
  swim(young,29.7,-79.7,3.70,2.05,.13,.61,.135,1.62,.021);
  swim(young,29.7,-79.7,3.77,1.98,.13,.56,.135,.79,.018);
  swim(mallard,44.8,-79.3,2.45,1.16,.13,1.02,-.155,1.45,.029);
  const orange=koi('#d98246','#e6d0a2'), white=koi('#e4d1ac','#c96f43');
  swim(orange,33.15,-68.30,1.15,.37,.16,1.04,.26,1.2,.008);
  swim(white,35.30,-68.85,1.22,.42,.16,.88,.21,1.7,.009);
  swim(orange,37.40,-68.09,.72,.22,.16,.78,.30,2.9,.008);
  swim(white,48.10,-76.2,1.60,.69,.16,1.07,.27,2.45,.008);
  swim(orange,50.10,-77.15,1.26,.62,.16,.93,.22,.65,.008);

  const animateAlpaca=addAlpacaHome(kit,47.3,-64.6,animals);
  function animate(time) {
    for(const s of swimmers) {
      const a=s.phase+time*s.speed, c=Math.cos(a), n=Math.sin(a);
      s.animal.position.set(s.x+s.rx*c,s.height+s.bob*Math.sin(time*2.2+s.phase),s.z+s.rz*n);
      s.animal.rotation.y=Math.atan2(-s.rz*c*s.speed,-s.rx*n*s.speed);
    }
    animateAlpaca(time);
  }
  animate(0);
  return animate;
}
