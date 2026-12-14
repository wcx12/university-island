import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {batchStatic} from '../batch.js';
import {createHeroRig} from './hero-rig.js';
import {createHeroDetail} from './hero-detail.js';

// The canvas top folds down over the boot. Both seats and the driver's upper
// body stay visible from the map's overhead camera and through the windshield.
export function createHeroCockpit(chassis) {
  const cabin = new THREE.Group();
  cabin.name = 'Open rally cockpit';
  const wheel = new THREE.Group();
  wheel.name = 'Steering wheel';
  const driver = createHeroRig('drive');
  const finish = color => new THREE.MeshStandardMaterial({color, roughness: .72});
  const paint = finish(0xf05025), ivory = finish(0xffebc4), reed = finish(0xc6a980);
  const trim = finish(0x38484a), felt = finish(0x24383b), leather = finish(0x385753);
  const upholstery = finish(0x647e72), piping = finish(0xc5ac81), steel = finish(0xb5c5bc);
  const instrument = finish(0x1b2b31), red = finish(0xef663b);
  const unit = new THREE.BoxGeometry(1, 1, 1);
  const sphere = new THREE.SphereGeometry(1, 12, 8);
  const up = new THREE.Vector3(0, 1, 0);
  function piece(parent, geometry, material, x, y, z) {
    const part = new THREE.Mesh(geometry, material);
    part.position.set(x, y, z);
    parent.add(part);
    return part;
  }
  function block(material, x, y, z, length, height, width, radius = 0, parent = cabin) {
    if (!radius) {
      const part = piece(parent, unit, material, x, y, z);
      part.scale.set(length, height, width);
      return part;
    }
    return piece(parent, new RoundedBoxGeometry(length, height, width, 1, radius), material, x, y, z);
  }
  function rod(material, a, b, radius, parent = cabin) {
    const start = new THREE.Vector3(...a), end = new THREE.Vector3(...b);
    const direction = end.clone().sub(start);
    const middle = start.addScaledVector(direction, .5);
    const part = piece(parent, new THREE.CylinderGeometry(radius, radius, direction.length(), 8),
      material, middle.x, middle.y, middle.z);
    part.quaternion.setFromUnitVectors(up, direction.normalize());
    return part;
  }
  function cushion(material, x, y, z, length, height, width, rake = 0) {
    const part = block(material, x, y, z, length, height, width, .018);
    part.rotation.z = rake;
    return part;
  }

  // Close the outer body everywhere except the passenger compartment.
  block(paint, .757, .627, 0, .646, .026, 1.04);
  block(paint, -.989, .627, 0, .222, .026, 1.04);
  block(felt, -.21, .329, 0, 1.46, .055, .985, .022);
  block(felt, -.843, .502, 0, .078, .294, .993, .018);
  block(felt, .432, .487, 0, .041, .265, .993);
  for (const side of [-1, 1]) {
    block(paint, -.222, .627, side * .503, 1.315, .026, .034);
    block(trim, -.225, .535, side * .491, 1.34, .196, .029, .012);
    block(piping, -.20, .627, side * .491, 1.28, .012, .022);
    block(leather, -.24, .551, side * .465, .24, .031, .043, .009);
    block(steel, -.055, .585, side * .468, .071, .014, .021, .005);
    rod(ivory, [.446,.643,side*.509], [.162,1.313,side*.432], .022);
    rod(trim, [.420,.648,side*.495], [.144,1.304,side*.425], .009);
  }

  // A small clear windscreen, separately drawn from the opaque interior.
  const glass = new THREE.BufferGeometry();
  glass.setAttribute('position', new THREE.Float32BufferAttribute([
    .437,.652,-.502, .437,.652,.502, .162,1.303,.429, .162,1.303,-.429,
  ], 3));
  glass.setIndex([0,1,2,0,2,3]);
  glass.computeVertexNormals();
  const windowPane = new THREE.Mesh(glass, new THREE.MeshStandardMaterial({
    color: 0x99c7cb, roughness: .17, metalness: .16, transparent: true,
    opacity: .14, depthWrite: false, side: THREE.DoubleSide,
  }));
  windowPane.name = 'Laminated windscreen';
  rod(steel, [.444,.650,-.513], [.444,.650,.513], .017);
  rod(ivory, [.162,1.313,-.438], [.162,1.313,.438], .018);
  rod(trim, [.398,.710,-.071], [.407,.694,-.326], .008);
  rod(trim, [.398,.710,.356], [.407,.694,.101], .008);
  rod(steel, [.163,1.303,.057], [.132,1.267,.057], .007);
  block(trim, .130,1.254,.057,.021,.043,.135,.009);
  block(steel, .117,1.254,.057,.005,.027,.111);

  // The pleats run across the car, with retaining straps over the canvas.
  block(trim, -.761,.669,0,.283,.059,.968,.020);
  for (let fold = 0; fold < 3; fold++) {
    const x = -.696 - fold * .077;
    const y = .704 + (2-fold) * .023;
    block(fold === 1 ? reed : ivory, x, y, 0, .124,.081,.933 - fold*.018,.032);
    for (const side of [-1,1]) {
      block(paint,x,y+.037,side*.136,.077,.012,.087,.004);
      block(trim,x,y+.035,side*.36,.079,.014,.025,.004);
    }
  }

  const backRake = .18;
  for (const z of [-.235, .235]) {
    cushion(felt, -.270,.382,z,.450,.079,.396);
    cushion(leather, -.244,.432,z,.413,.086,.365);
    cushion(upholstery, -.214,.473,z,.282,.018,.246);
    cushion(leather, -.438,.602,z,.090,.389,.344,backRake);
    cushion(upholstery, -.384,.603,z,.030,.310,.243,backRake);
    for (const side of [-1,1]) {
      const edge = z + side*.153;
      cushion(leather, -.223,.461,edge,.333,.067,.058);
      rod(piping,[-.369,.470,edge],[-.080,.480,edge],.006);
      rod(piping,[-.359,.481,edge],[-.420,.769,edge],.006);
      rod(steel,[-.468,.754,z+side*.064],[-.479,.836,z+side*.064],.009);
    }
    for (let rib=0; rib<4; rib++) {
      const y=.510+rib*.059, x=-.348-rib*.010;
      block(leather,x,y,z,.009,.008,.222);
    }
    cushion(leather,-.484,.848,z,.095,.124,.220,backRake);
    const buckleZ=z-Math.sign(z)*.188;
    rod(felt,[-.306,.424,buckleZ],[-.247,.488,buckleZ],.011);
    block(trim,-.247,.496,buckleZ,.034,.023,.028,.005);
    block(red,-.239,.508,buckleZ,.014,.004,.019);
  }
  // Dash cowl, analogue instruments, vent slots, manual shifter and boot.
  block(felt,.328,.659,0,.216,.118,.932,.030);
  block(trim,.208,.718,-.223,.072,.128,.348,.021);
  const speedNeedle=new THREE.Group();
  speedNeedle.name='Speedometer needle';
  const firstMark=-2.1, markSpacing=.68;
  speedNeedle.rotation.x=firstMark;
  for (const [z,radius,speedometer] of [[-.268,.050,true],[-.155,.040,false]]) {
    const ring=piece(cabin,new THREE.CylinderGeometry(radius,radius,.014,24),steel,.170,.726,z);
    ring.rotation.z=Math.PI/2;
    const face=piece(cabin,new THREE.CylinderGeometry(radius*.85,radius*.85,.016,24),instrument,.162,.726,z);
    face.rotation.z=Math.PI/2;
    for(let tick=0;tick<7;tick++) {
      const angle=firstMark+tick*markSpacing;
      const a=.726+Math.cos(angle)*radius*.70, b=z+Math.sin(angle)*radius*.70;
      block(ivory,.152,a,b,.008,.005,.005);
    }
    if (speedometer) {
      speedNeedle.position.set(.151,.726,z);
      rod(red,[0,0,0],[0,radius*.62,0],.0027,speedNeedle);
    } else rod(red,[.151,.726,z],[.151,.726+radius*.30,z-radius*.48],.0027);
  }
  for(const z of [.062,.306]) {
    block(trim,.211,.675,z,.025,.058,.149,.007);
    for(const y of [.663,.678,.693]) block(felt,.195,y,z,.011,.005,.125);
  }
  block(trim,-.125,.395,0,.421,.088,.080,.012);
  cushion(felt,-.027,.452,0,.071,.045,.059);
  rod(steel,[-.028,.455,0],[-.067,.566,0],.009);
  const knob=piece(cabin,sphere,reed,-.067,.571,0);
  knob.scale.set(.026,.024,.023);

  const driverScale = .65;
  driver.root.position.set(-.215,.492,-.235);
  driver.root.scale.setScalar(driverScale);
  // Tuck both ends into the backrest and the buckle. The strap passes just
  // outside the standing collar, beside the chest zip, and across the lap.
  const webPath=new THREE.CatmullRomCurve3([
    [-.37,.384,-.207],[-.21,.485,-.195],[-.12,.578,-.178],[-.024,.607,-.159],
    [.108,.577,-.149],[.178,.509,-.104],[.202,.445,-.061],[.192,.355,-.007],
    [.168,.272,.061],[.161,.190,.112],[.141,.139,.166],[.098,.093,.207],
    [.011,.061,.249],[-.073,.006,.286],
  ].map(p=>new THREE.Vector3(...p)));
  const webVertices=[], webIndices=[], webColors=[];
  const webMaterial=finish(0x3c4142);
  webMaterial.side=THREE.DoubleSide;
  webMaterial.vertexColors=true;
  for(let i=0;i<=48;i++) {
    const t=i/48, p=webPath.getPointAt(t), tangent=webPath.getTangentAt(t);
    const axis=new THREE.Vector3(0,.008,.019);
    axis.addScaledVector(tangent,-axis.dot(tangent)).setLength(.021);
    for(const [j,u] of [-1,-.84,.84,1].entries()) {
      webVertices.push(...p.clone().addScaledVector(axis,u).toArray());
      const value=Math.abs(u)===1?.57:1;
      webColors.push(value,value,value);
      if(i&&j) {
        const a=4*i+j-5;
        webIndices.push(a,a+1,a+4,a+1,a+5,a+4);
      }
    }
  }
  const web=new THREE.BufferGeometry();
  web.setAttribute('position',new THREE.Float32BufferAttribute(webVertices,3));
  web.setAttribute('color',new THREE.Float32BufferAttribute(webColors,3));
  web.setIndex(webIndices);
  web.computeVertexNormals();
  driver.chest.add(new THREE.Mesh(web,webMaterial));
  const rimRadius=.193*driverScale;
  const rim=piece(wheel,new THREE.TorusGeometry(rimRadius,.0098,8,40),trim,0,0,0);
  rim.rotation.y=Math.PI/2;
  for (const angle of [.22, Math.PI-.22, -Math.PI*.5]) {
    rod(steel,[0,0,0],[0,Math.sin(angle)*rimRadius*.96,Math.cos(angle)*rimRadius*.96],.0085,wheel);
  }
  const horn=piece(wheel,sphere,instrument,-.004,0,0);
  horn.scale.set(.019,.030,.033);
  piece(wheel,sphere,ivory,-.022,0,0).scale.set(.004,.012,.012);
  const wheelCenter=driver.root.position.clone().add(new THREE.Vector3(.445,.34,0).multiplyScalar(driverScale));
  rod(trim,[.202,.664,-.235],wheelCenter.toArray(),.023);

  batchStatic(cabin);
  batchStatic(wheel);
  wheel.position.copy(wheelCenter);
  chassis.add(cabin, windowPane, wheel, speedNeedle, driver.root);
  let elapsed = 0;
  return {
    updateDetail:createHeroDetail(driver,'drive'),
    firstPersonHead:driver.head,
    getEyePosition:driver.getEyePosition,
    pose(steering, dt = 0, speed = 0) {
      wheel.rotation.x=steering*.43;
      // The seven marks span 0–36 km/h; reverse reads road speed too.
      speedNeedle.rotation.x=firstMark+markSpacing*6*THREE.MathUtils.clamp(Math.abs(speed)/10,0,1);
      elapsed+=Math.min(dt,.15);
      if (driver.root.visible) driver.poseDriver(steering,elapsed,speed);
    },
    setOccupied(occupied) {
      driver.root.visible=occupied;
      if (occupied) driver.poseDriver(0,elapsed);
    },
  };
}
