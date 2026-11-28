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

const navy = '#292939', hair = '#242330', hairLight = '#3b394c';
const skin = '#efbda4', skinShade = '#d69d8b', charcoal = '#252633';

function makeHead() {
  const head = new THREE.Group();
  // Coordinates are relative to the neck, so inclining the head also tilts the glasses.
  const face = [[-.40,.72],[.38,.72],[.44,.56],[.41,.19],[.27,.04],[.13,-.025],
    [-.16,-.025],[-.34,.065],[-.43,.22],[-.44,.57]];
  relief(head, face, .49, skin, 0, 0, -.21);
  for (const side of [-1, 1]) {
    part(head, pebble, skinShade, side*.423, .29, .06).scale.set(.105,.147,.106);
    part(head, pebble, skin, side*.45, .30, .10).scale.set(.092,.119,.092);
  }
  box(head, -.013,.149,.287,.068,.016,.018,'#9c645b');
  // The layered cap leaves a visible lower cheek and ears even from above.
  part(head, pebble, hair, -.018,.63,-.005).scale.set(.526,.385,.383);
  part(head, pebble, hairLight, -.027,.782,-.037).scale.set(.436,.209,.309);
  relief(head,[[-.46,.65],[-.28,.84],[.16,.86],[.43,.73],[.50,.50],[.45,.12],
    [.32,.19],[.17,.33],[-.15,.29],[-.43,.13],[-.49,.28]],.29,hair,0,0,-.34);
  const locks = [
    [[[-.50,.66],[-.34,.79],[-.21,.74],[-.27,.58],[-.42,.40],[-.49,.31]], hairLight,.09,.20],
    [[[-.43,.78],[-.22,.91],[.03,.87],[-.02,.75],[-.18,.58],[-.23,.41],[-.30,.46],[-.29,.62],[-.44,.52]], hair,.12,.247],
    [[[-.28,.83],[-.02,.94],[.14,.87],[.20,.70],[.17,.52],[.10,.57],[.05,.44],[-.055,.50],[-.01,.64],[-.17,.57]], hairLight,.11,.26],
    [[[.01,.87],[.25,.89],[.44,.77],[.56,.56],[.40,.60],[.48,.45],[.31,.53],[.19,.58],[.07,.75]], hair,.12,.215],
    [[[.28,.83],[.43,.78],[.54,.65],[.46,.66],[.50,.54],[.34,.62],[.22,.76]], hairLight,.07,.205],
    [[[-.16,.92],[-.08,1.025],[.08,1.10],[.20,1.085],[.12,1.055],[.035,.986],[.03,.917]],hairLight,.11,-.065],
  ];
  for (const [outline, color, depth, z] of locks) relief(head, outline, depth, color, 0, 0, z);
  const lens = [[-.164,.107],[.156,.107],[.164,.069],[.149,-.076],
    [.110,-.121],[-.103,-.121],[-.153,-.084],[-.17,.058]];
  for (const side of [-1,1]) {
    const x = side*.194;
    relief(head, lens, .048, '#181923', x, .357, .306);
    const insert = relief(head, lens, .012, '#34394b', x, .357, .354);
    insert.scale.set(.84,.78,1);
    box(head,x-.064,.391,.368,.067,.020,.006,'#949fac').rotation.z=.19;
    box(head,side*.402,.402,.105,.031,.032,.39,'#282634');
  }
  box(head,0,.389,.34,.098,.031,.025,'#201f2b');
  batchStatic(head);
  return head;
}

function makeTorso() {
  const body = new THREE.Group();
  const trousers='#b9b4b4', folded='#a59fa6', soles='#d2caca';
  for (const side of [-1, 1]) {
    const x=side*.189;
    relief(body,[[-.16,0],[.155,0],[.175,.13],[.168,.48],[.19,.58],[.155,.84],
      [-.145,.84],[-.193,.59],[-.172,.38],[-.181,.14]], .285,trousers,x,.115,-.149);
    box(body,x,.162,.005,.286,.082,.312,folded);
    const pocket=box(body,x+side*.158,.62,.016,.077,.24,.197,folded);
    pocket.rotation.z=-side*.026;
    box(body,x+side*.176,.725,.024,.067,.048,.228,'#d1cbca');
    box(body,x,.094,.060,.325,.138,.424,charcoal);
    box(body,x,.043,.064,.34,.050,.437,soles);
    box(body,x,.166,.165,.259,.03,.119,'#4a4853');
  }
  relief(body,[[-.337,.88],[-.36,1.00],[-.327,1.39],[-.331,1.54],[-.215,1.63],
    [.195,1.63],[.326,1.54],[.321,1.39],[.365,.98],[.329,.88],[.088,.85],[-.19,.861]],
    .412,navy,0,0,-.19);
  box(body,0,1.66,.011,.203,.25,.20,skinShade);
  box(body,0,1.619,.016,.278,.075,.255,charcoal);
  box(body,.174,1.423,.227,.090,.032,.014,'#f4b849');
  box(body,.127,1.394,.227,.035,.039,.014,'#e6a936');
  batchStatic(body);
  return body;
}

function makeArm(side) {
  const upper = new THREE.Group(), lower = new THREE.Group();
  const sleeve=box(upper,side*.032,-.123,0,.241,.326,.293,navy);
  sleeve.rotation.z=side*.118;
  box(upper,side*.056,-.266,.002,.232,.050,.283,'#333344');
  box(lower,0,-.117,.006,.134,.273,.165,skin);
  if (side===1) {
    box(lower,0,-.244,.006,.147,.067,.174,'#322f37');
    part(lower,pebble,'#414452',.014,-.237,.099).scale.set(.055,.054,.021);
    box(lower,0,-.289,.006,.145,.024,.175,'#aa5755');
  } else {
    box(lower,0,-.277,.006,.146,.026,.176,'#7e9597');
  }
  const hand=part(lower,pebble,skin,0,-.340,.014);
  hand.scale.set(.092,.134,.103);
  batchStatic(upper);
  batchStatic(lower);
  upper.position.set(side*.337,1.507,.014);
  lower.position.set(side*.052,-.266,.01);
  upper.add(lower);
  return {upper,lower};
}

export function createWolfModel(scene, { x, z, angle = 0 }) {
  const wolf = new THREE.Group();
  wolf.name = 'Lang Erxia';
  const head = makeHead(), body = makeTorso();
  head.position.set(0,1.733,.013);
  head.rotation.y=-.06;
  const left = makeArm(-1), right = makeArm(1);
  wolf.add(body,head,left.upper,right.upper);
  wolf.position.set(x,.11,z);
  wolf.rotation.y=angle;
  scene.add(wolf);
  return {
    animate(elapsed) {
      // Pause at the rim of the glasses before lowering the hand.
      const phase=(elapsed+2.4)%10.8;
      const gesture=THREE.MathUtils.smoothstep(phase,5.5,6.0)*
        (1-THREE.MathUtils.smoothstep(phase,6.65,7.3));
      right.upper.rotation.x=-2.45*gesture;
      right.upper.rotation.z=-.11*gesture;
      right.lower.rotation.x=-.36*gesture;
      head.rotation.x=.047*gesture + .014*Math.sin(elapsed*1.20);
      head.rotation.z=.036*Math.sin(elapsed*.54);
      head.rotation.y=-.06 + .063*Math.sin(elapsed*.43);
    },
  };
}
