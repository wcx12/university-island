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
  // Push the instrument binnacle forward, over the sightline to the
  // steering rim. Read its needle even with both hands at nine and three.
  const dialBlue=finish(0x1c283e), brass=finish(0xe6af59);
  const chrome=new THREE.MeshStandardMaterial({color:0xc4cbd0,roughness:.29,metalness:.53});
  const speedNeedle=new THREE.Group();
  speedNeedle.name='Speedometer needle';
  const firstMark=-2.1, markSpacing=.70;
  speedNeedle.rotation.x=firstMark;
  const cowl=block(trim,.267,.753,-.222,.115,.201,.355,.039);
  cowl.rotation.z=-.13;
  const disk=(parent,mat,x,y,z,radius,length=.006)=>{
    const layer=piece(parent,new THREE.CylinderGeometry(radius,radius,length,36),mat,x,y,z);
    layer.rotation.z=Math.PI/2;
    return layer;
  };
  // The side mirrors sit on the existing rally body. Finish the driver's
  // side of each pod with a rounded bezel and sky-tinted polished insert.
  const mirrorGlass=new THREE.MeshStandardMaterial({color:0x9ec6cc,roughness:.12,metalness:.56});
  for(const side of [-1,1]) {
    block(paint,.274,.722,side*.649,.151,.090,.117,.021);
    block(chrome,.277,.727,side*.557,.041,.012,.114,.006);
    const bezel=new THREE.Group();
    bezel.position.set(.194,.727,side*.649);
    bezel.rotation.set(0,-side*.375,-.29);
    block(trim,.001,0,0,.043,.09,.142,.018,bezel);
    block(chrome,-.019,0,0,.013,.084,.134,.006,bezel);
    block(mirrorGlass,-.025,0,0,.007,.075,.125,.004,bezel);
    cabin.add(bezel);
  }
  for(const [z,radius,main] of [[-.235,.067,true],[-.111,.038,false],[-.355,.034,false]]) {
    const y=main?.788:.757;
    disk(cabin,felt,.213,y,z,radius,.028);
    disk(cabin,chrome,.198,y,z,radius*.976);
    disk(cabin,brass,.195,y,z,radius*.889);
    disk(cabin,dialBlue,.192,y,z,radius*.84);
    const count=main?24:8;
    for(let tick=0;tick<=count;tick++) {
      const angle=firstMark+tick*markSpacing*6/count;
      const a=y+Math.cos(angle)*radius*.695,b=z+Math.sin(angle)*radius*.695;
      const long=tick%(main?4:2)===0;
      const index=block(tick>=count-2 ? red:ivory,.187,a,b,.004,radius*(long?.18:.083),long?.0032:.0017);
      index.rotation.x=angle;
    }
    if(main) {
      // Four small groups of strokes mark 0, 12, 24 and 36 km/h.
      const segments=[[0,1,1,0],[.5,.5,0,1],[.5,-.5,0,1],[0,-1,1,0],
        [-.5,-.5,0,1],[-.5,.5,0,1],[0,0,1,0]];
      const glyphs=['012345','12','01643','01236','5612','','056432'];
      for(const kmh of [0,12,24,36]) {
        const angle=firstMark+kmh*markSpacing/6, number=String(kmh);
        const cy=y+Math.cos(angle)*radius*.46,cz=z+Math.sin(angle)*radius*.46;
        for(const [i,digit] of Array.from(number).entries()) {
          const base=cz+(i-(number.length-1)/2)*.008;
          for(const k of glyphs[digit]) {
            const [u,v,dx,dy]=segments[k];
            block(ivory,.187,cy+v*.005,base+u*.004,.002,.0013+.005*dy,.0013+.004*dx);
          }
        }
      }
      speedNeedle.position.set(.181,y,z);
      block(red,0,.019,0,.004,.057,.004,0,speedNeedle);
      disk(cabin,brass,.178,y,z,.007);
    } else {
      rod(ivory,[.183,y,z],[.183,y+radius*.35,z+Math.sign(z+.22)*radius*.43],.0023);
      disk(cabin,chrome,.180,y,z,.004);
    }
  }
  block(piping,.215,.630,.012,.012,.010,.875,.004);
  for(const z of [.069,.313]) {
    block(trim,.211,.675,z,.025,.068,.157,.009);
    block(instrument,.195,.675,z,.011,.054,.143,.005);
    for(const y of [.659,.675,.691]) block(leather,.187,y,z,.011,.005,.139);
    block(steel,.181,.675,z,.009,.011,.026,.002);
  }
  disk(cabin,trim,.206,.676,.191,.026,.028);
  disk(cabin,chrome,.190,.676,.191,.024);
  disk(cabin,red,.186,.676,.191,.018);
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
  const rim=piece(wheel,new THREE.TorusGeometry(rimRadius,.0105,12,72),felt,0,0,0);
  rim.rotation.y=Math.PI/2;
  // The small central leather index rotates with the hands, so return to
  // straight ahead is visible even on the phone's narrow field of view.
  for(const [angle,arc,mat] of [[-.107,.214,brass],[-.136,.021,ivory],[.115,.021,ivory]]) {
    const band=piece(wheel,new THREE.TorusGeometry(rimRadius,.0112,10,8,arc),mat,0,0,0);
    band.rotation.set(angle,Math.PI/2,Math.PI/2);
  }
  const stitching=piece(wheel,new THREE.TorusGeometry(rimRadius-.0068,.0011,5,64),piping,-.008,0,0);
  stitching.rotation.y=Math.PI/2;
  for(const angle of [-.40,Math.PI+.40,-Math.PI*.5]) {
    const dy=Math.sin(angle), dz=Math.cos(angle);
    // Drop the outer spokes below the thumbs; the knuckles remain on the
    // leather and the heel of each palm clears the metal while steering.
    const spoke=block(chrome,.001,dy*.064,dz*.064,.011,.023,.125,.004,wheel);
    spoke.rotation.x=-angle;
    for(const r of [.061,.079,.097]) disk(wheel,felt,-.005,dy*r,dz*r,.0053,.003);
  }
  disk(wheel,felt,-.002,0,0,.043,.029);
  disk(wheel,chrome,-.018,0,0,.035);
  disk(wheel,dialBlue,-.023,0,0,.031);
  disk(wheel,brass,-.027,0,0,.021);
  disk(wheel,instrument,-.031,0,0,.018);
  // Inlaid number twelve, matching the island car's coachwork.
  for(const [y,z,h,w] of [[0,-.007,.018,.003],[.007,.005,.003,.010],[0,.005,.003,.010],
    [-.008,.005,.003,.010],[.004,.009,.007,.003],[-.004,.001,.007,.003]]) {
    block(ivory,-.035,y,z,.003,h,w,0,wheel);
  }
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
