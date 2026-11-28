import * as THREE from 'three';
import { batchStatic } from '../batch.js';

const cube = new THREE.BoxGeometry(1, 1, 1);
const pebble = new THREE.IcosahedronGeometry(1, 1);
const palette = new Map();

function part(parent, geometry, color, x, y, z) {
  if (!palette.has(color)) {
    palette.set(color, new THREE.MeshStandardMaterial({color, roughness: .86, flatShading: true}));
  }
  const mesh = new THREE.Mesh(geometry, palette.get(color));
  mesh.position.set(x, y, z);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function box(parent, x, y, z, width, height, depth, color) {
  const piece = part(parent, cube, color, x, y, z);
  piece.scale.set(width, height, depth);
  return piece;
}

// Cut the hair, glasses and clothing from graphic silhouettes in the front plane.
function relief(parent, outline, depth, color, x = 0, y = 0, z = 0) {
  const shape = new THREE.Shape(outline.map(([px, py]) => new THREE.Vector2(px, py)));
  return part(parent, new THREE.ExtrudeGeometry(shape, {depth, bevelEnabled: false}), color, x, y, z);
}

// Join cross sections along a form. Chamfered garment sections read as fabric;
// narrow, ridged sections swept around the crown read as individual hair locks.
function loft(parent, rings, color) {
  const count = rings[0].length;
  const vertices = rings.flat();
  const indices = [];
  for (let row = 1; row < rings.length; row++) {
    const top = row*count;
    for (let i = 0; i < count; i++) {
      const j = (i+1)%count;
      indices.push(top-count+i,top+i,top+j, top-count+i,top+j,top-count+j);
    }
  }
  const top = vertices.length-count;
  for (let i=1;i<count-1;i++) indices.push(0,i,i+1,top,top+i+1,top+i);
  const geo = new THREE.BufferGeometry().setFromPoints(vertices);
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return part(parent, geo, color, 0,0,0);
}

const bevel = [[1,-.54],[1,.51],[.76,1],[-.76,1],[-1,.51],[-1,-.54],[-.72,-1],[.72,-1]];
function tailored(parent, sections, color) {
  return loft(parent, sections.map(([x,y,z,width,depth]) =>
    bevel.map(([u,v]) => new THREE.Vector3(x+width*u, y, z+depth*v))), color);
}

function lock(parent, spine, outward, color) {
  const points = spine.map(([x,y,z]) => new THREE.Vector3(x,y,z));
  const normal = new THREE.Vector3(...outward);
  const sections = points.map((p,i) => {
    const tangent = points[Math.min(i+1,points.length-1)].clone()
      .sub(points[Math.max(0,i-1)]).normalize();
    const side = new THREE.Vector3().crossVectors(tangent,normal).normalize();
    const ridge = new THREE.Vector3().crossVectors(side,tangent).normalize();
    return [[1,0],[.15,1],[-1,0],[0,-.42]].map(([u,v]) => p.clone()
      .addScaledVector(side,u*spine[i][3]).addScaledVector(ridge,v*spine[i][4]));
  });
  loft(parent, sections, color);
}

const navy = '#2c2c40', hair = '#242433', hairLight = '#3b3b51';
const skin = '#efbda4', skinShade = '#d69d8b', charcoal = '#252633';

function makeHead() {
  const head = new THREE.Group();
  // Coordinates are relative to the neck, so inclining the head also tilts the glasses.
  tailored(head,[[0,-.028,.057,.162,.127],[0,.062,.044,.303,.194],[0,.245,.02,.423,.245],
    [0,.54,.014,.436,.264],[0,.72,-.015,.398,.245]],skin);
  for (const side of [-1, 1]) {
    part(head, pebble, skinShade, side*.423, .29, .06).scale.set(.105,.147,.106);
    part(head, pebble, skin, side*.45, .30, .10).scale.set(.092,.119,.092);
  }
  box(head, -.011,.146,.254,.068,.016,.012,'#995e54').rotation.z=.06;
  part(head,pebble,'#e1a186',0,.264,.275).scale.set(.044,.048,.042);
  // The layered cap leaves a visible lower cheek and ears even from above.
  part(head, pebble, hair, -.018,.63,-.005).scale.set(.526,.385,.383);
  part(head, pebble, hair, 0,.50,-.15).scale.set(.47,.35,.27);
  const locks = [
    [[[-.50,.66],[-.34,.79],[-.21,.74],[-.27,.58],[-.42,.40],[-.49,.31]], hairLight,.09,.20],
    [[[-.43,.78],[-.22,.91],[.03,.87],[-.02,.75],[-.18,.58],[-.23,.41],[-.30,.46],[-.29,.62],[-.44,.52]], hair,.12,.247],
    [[[-.28,.83],[-.02,.94],[.14,.87],[.20,.70],[.17,.52],[.10,.57],[.05,.44],[-.055,.50],[-.01,.64],[-.17,.57]], hairLight,.11,.26],
    [[[.01,.87],[.25,.89],[.44,.77],[.56,.56],[.40,.60],[.48,.45],[.31,.53],[.19,.58],[.07,.75]], hair,.12,.215],
    [[[.28,.83],[.43,.78],[.54,.65],[.46,.66],[.50,.54],[.34,.62],[.22,.76]], hairLight,.07,.205],
    [[[-.16,.92],[-.08,1.025],[.08,1.10],[.20,1.085],[.12,1.055],[.035,.986],[.03,.917]],hairLight,.11,-.065],
  ];
  for (const [outline, color, depth, z] of locks) relief(head, outline, depth, color, 0, 0, z);
  // Swept three-dimensional locks part left of centre. Their raised spines
  // catch the overhead light and continue around the temples and the nape.
  lock(head,[[-.10,.94,-.13,.042,.032],[-.21,.985,.00,.135,.048],
    [-.35,.885,.14,.142,.06],[-.475,.73,.207,.103,.054],[-.539,.53,.22,.014,.013]],
    [-.42,.64,.66],'#404056');
  lock(head,[[-.07,.953,-.16,.035,.018],[.066,.988,-.01,.126,.065],
    [.209,.890,.15,.130,.075],[.331,.78,.235,.096,.052],[.453,.657,.273,.015,.013]],
    [.30,.71,.65],hairLight);
  lock(head,[[.01,.964,-.148,.025,.017],[.241,.924,-.106,.12,.054],
    [.393,.810,.006,.14,.072],[.526,.634,.025,.105,.046],[.566,.475,-.005,.011,.011]],
    [.85,.48,.14],'#323246');
  lock(head,[[.07,.927,-.183,.026,.02],[.24,.884,-.235,.13,.056],
    [.422,.742,-.17,.106,.062],[.491,.530,-.10,.061,.032],[.48,.287,-.025,.012,.012]],
    [.91,.29,-.28],hair);
  lock(head,[[-.10,.91,-.20,.035,.026],[-.23,.785,-.28,.14,.056],
    [-.399,.60,-.23,.115,.067],[-.457,.354,-.14,.081,.055],[-.437,.205,-.054,.01,.01]],
    [-.87,.13,-.45],'#303043');
  for (const side of [-1,1]) {
    lock(head,[[side*.04,.948,-.137,.039,.033],[side*.15,.839,-.287,.15,.055],
      [side*.225,.677,-.337,.154,.062],[side*.294,.432,-.311,.126,.048],
      [side*.328,.243,-.265,.084,.045],[side*.356,.151,-.214,.009,.011]],
      [side*.39,.18,-.90],side<0?'#303044':'#353548');
  }
  lock(head,[[-.044,.915,-.160,.046,.020],[-.085,.784,-.313,.154,.072],
    [-.034,.578,-.384,.159,.061],[.058,.38,-.386,.103,.054],[.075,.222,-.329,.013,.010]],
    [0,.18,-.98],hair);
  lock(head,[[-.043,.953,-.10,.048,.036],[-.01,1.058,-.076,.064,.043],
    [.111,1.121,-.039,.057,.033],[.198,1.132,-.012,.032,.024],[.267,1.107,.001,.004,.005]],
    [0,.54,.84],'#39394d');
  const lens = [[-.164,.107],[.156,.107],[.164,.069],[.149,-.076],
    [.110,-.121],[-.103,-.121],[-.153,-.084],[-.17,.058]];
  for (const side of [-1,1]) {
    const x = side*.194;
    relief(head, lens, .048, '#151624', x, .357, .306);
    const insert = relief(head, lens, .012, '#40485c', x, .357, .354);
    insert.scale.set(.84,.78,1);
    relief(head,[[-.127,.023],[-.106,.074],[-.016,.074],[-.061,.026]],.004,
      '#808da4',x,.357,.366);
    box(head,x-.073,.426,.370,.038,.013,.006,'#c8d7e4');
    const temple=box(head,side*.387,.38,.147,.041,.043,.374,'#252635');
    temple.rotation.y=-side*.27;
    box(head,side*.355,.391,.323,.046,.023,.026,'#95929a');
  }
  box(head,0,.389,.34,.098,.031,.025,'#201f2b');
  batchStatic(head);
  return head;
}

function makeTorso() {
  const body = new THREE.Group();
  const trousers='#c8c6ce', folded='#a5a2b1', soles='#d2cfd4';
  for (const side of [-1, 1]) {
    const x=side*.19, z=side*.037;
    tailored(body,[[x,.128,z,.142,.139],[x+side*.017,.21,z+.004,.168,.157],
      [x+side*.016,.34,z-.012,.154,.153],[x+side*.012,.44,z+.009,.172,.163],
      [x+side*.014,.575,z+.002,.182,.16],[x,.77,z-.003,.179,.172],
      [x,.945,z-.007,.151,.158]],trousers);
    const fold=relief(body,[[-.115,.040],[.107,.012],[.142,-.022],[.007,-.010]],
      .011,folded,x,.212,z+.156);
    fold.rotation.z=side*.15;
    const pocket = new THREE.Group();
    pocket.position.set(x+side*.13,.58,z+.095);
    pocket.rotation.y=side*.72;
    body.add(pocket);
    tailored(pocket,[[0,-.119,0,.088,.056],[0,-.080,.013,.108,.064],
      [0,.104,.012,.107,.064],[0,.136,.007,.107,.061]],'#b5b2c1');
    relief(pocket,[[-.109,.125],[.111,.125],[.103,.058],[.006,.040],[-.100,.056]],
      .024,'#d6d4db',0,0,.071);
    box(pocket,.048,.087,.098,.022,.019,.008,'#9391a0');
    // Black uppers, grey toe cap and a pale, stepped sole.
    tailored(body,[[x,.019,z+.061,.165,.222],[x,.071,z+.061,.172,.226]],soles);
    tailored(body,[[x,.068,z+.055,.166,.223],[x,.119,z+.045,.158,.218],
      [x,.168,z-.008,.143,.151]],charcoal);
    box(body,x,.132,z+.194,.204,.034,.094,'#424252');
    for (const offset of [0,.038]) {
      const lace=box(body,x,.154+offset*.19,z+.102-offset,.112,.012,.018,'#898794');
      lace.rotation.z=side*.065;
    }
  }
  tailored(body,[[-.008,.852,.001,.342,.212],[-.014,.892,.004,.375,.232],
    [-.013,1.011,.010,.366,.219],[.002,1.225,.003,.32,.193],
    [0,1.455,.012,.345,.206],[0,1.551,.006,.362,.171],
    [0,1.621,-.004,.165,.126]],navy);
  relief(body,[[-.30,.008],[-.13,.034],[.023,.018],[.155,.045],[.28,.037],[.12,.012],
    [.022,-.002],[-.144,.012]],.005,'#373647',0,.871,.226);
  tailored(body,[[0,1.596,.01,.105,.095],[0,1.765,.013,.103,.104]],skinShade);
  tailored(body,[[0,1.588,.014,.173,.142],[0,1.621,.013,.171,.14],[0,1.631,.012,.130,.113]],'#373746');
  const logo=relief(body,[[-.067,-.025],[-.041,-.025],[-.041,.003],[.063,.003],
    [.063,.039],[-.042,.039],[-.042,.018],[-.067,.018]],.010,'#ffc34e',.174,1.418,.222);
  logo.rotation.y=.035;
  box(body,.199,1.388,.226,.033,.029,.012,'#f8b947');
  return body;
}

function makeArm(side) {
  const upper = new THREE.Group(), lower = new THREE.Group();
  tailored(upper,[[side*.019,-.297,.003,.132,.149],[side*.019,-.251,.002,.143,.158],
    [side*.007,-.042,0,.127,.148],[0,.057,0,.102,.112],[0,.083,0,.058,.08]],navy);
  tailored(upper,[[side*.019,-.300,.003,.132,.149],[side*.019,-.271,.002,.136,.155]],'#3b3b4e');
  tailored(lower,[[0,-.296,.006,.060,.076],[0,-.155,.006,.066,.082],[0,.013,-.005,.071,.079]],skin);
  if (side===1) {
    tailored(lower,[[0,-.255,.004,.067,.083],[0,-.196,.004,.071,.085]],'#282936');
    part(lower,pebble,'#767a88',.043,-.22,.085).scale.set(.067,.066,.023);
    part(lower,pebble,'#303647',.045,-.220,.103).scale.set(.054,.053,.015);
    box(lower,.045,-.213,.120,.010,.027,.004,'#b5bdd0');
    const cord=box(lower,0,-.287,.006,.144,.028,.172,'#b34e52');
    cord.rotation.z=.075;
    part(lower,pebble,'#943e45',.068,-.286,.047).scale.set(.025,.027,.024);
  } else {
    box(lower,0,-.277,.006,.146,.026,.176,'#7e9597');
  }
  const hand=part(lower,pebble,skin,0,-.332,.013);
  hand.scale.set(.084,.111,.094);
  part(lower,pebble,skin,side*-.062,-.321,.062).scale.set(.041,.057,.040);
  if (side===1) {
    batchStatic(upper);
    batchStatic(lower);
  }
  upper.position.set(side*.349,1.520,.010);
  lower.position.set(0,-.308,0);
  upper.add(lower);
  return {upper,lower};
}

export function createWolfModel(scene, { x, z, angle = 0, stopId }) {
  const wolf = new THREE.Group();
  wolf.name = 'Lang Erxia';
  const head = makeHead(), body = makeTorso();
  head.position.set(0,1.733,.013);
  head.rotation.y=-.06;
  const left = makeArm(-1), right = makeArm(1);
  left.upper.rotation.set(-.12,0,-.11);
  left.lower.rotation.x=-.10;
  body.add(left.upper);
  batchStatic(body);
  wolf.add(body,head,right.upper);
  // Each encounter stands on its landmark's existing porch or paved terrace.
  const terrace = {home:.18,library:.37,center:.325,grill:.22}[stopId] ?? .019;
  wolf.position.set(x,terrace-.019,z);
  wolf.rotation.y=angle;
  scene.add(wolf);
  // The elbow travels outwards while the wrist turns back towards the temple.
  // Keep both bone directions in model space, then convert the forearm to its
  // parent's frame. The fingers clear the loose sleeve and the cheek mid-lift.
  const down = new THREE.Vector3(0,-1,0);
  const aim = (x,y,z) => new THREE.Quaternion().setFromUnitVectors(down,new THREE.Vector3(x,y,z).normalize());
  const elbowLow=aim(.064,-.295,.037), elbowHigh=aim(.19,.18,.163);
  const handLow=aim(-.017,-.33,.023), handHigh=aim(-.176,.324,.179);
  const wristWorld = new THREE.Quaternion();
  right.upper.quaternion.copy(elbowLow);
  right.lower.quaternion.copy(elbowLow).invert().multiply(handLow);
  return {
    animate(elapsed) {
      // Pause at the rim of the glasses before lowering the hand.
      const phase=(elapsed+2.4)%10.8;
      const gesture=THREE.MathUtils.smoothstep(phase,5.5,6.16)*
        (1-THREE.MathUtils.smoothstep(phase,6.67,7.50));
      const elbow=THREE.MathUtils.smoothstep(phase,5.43,6.11)*
        (1-THREE.MathUtils.smoothstep(phase,6.73,7.52));
      right.upper.quaternion.slerpQuaternions(elbowLow,elbowHigh,elbow);
      wristWorld.slerpQuaternions(handLow,handHigh,gesture);
      right.lower.quaternion.copy(right.upper.quaternion).invert().multiply(wristWorld);
      head.rotation.x=.047*gesture + .014*Math.sin(elapsed*1.20);
      head.rotation.z=.036*Math.sin(elapsed*.54);
      head.rotation.y=-.06 + .063*Math.sin(elapsed*.43);
    },
  };
}
