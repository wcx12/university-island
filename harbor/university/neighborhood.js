import * as THREE from 'three';
import {parkBicycle} from './parked-bicycle.js';

const cream = '#fff0cf', timber = '#785140', dark = '#294a48';
const pebble = new THREE.IcosahedronGeometry(1, 0);

function group(parent, x, y, z, angle = 0) {
  const node = new THREE.Group();
  node.position.set(x, y, z);
  node.rotation.y = angle;
  parent.add(node);
  return node;
}

// Cross sections are drawn on the front elevation and extend back from it.
function relief(kit, parent, outline, depth, color, x, y, front) {
  const shape = new THREE.Shape();
  outline.forEach(([px, py], i) => i ? shape.lineTo(px, py) : shape.moveTo(px, py));
  shape.closePath();
  return kit.solid(parent, new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, curveSegments: 2
  }), color, x, y, front - depth);
}

function leaf(kit, parent, x, y, z, sx, sy, sz, color) {
  const stone = kit.solid(parent, pebble, color, x, y, z);
  stone.scale.set(sx, sy, sz);
  return stone;
}

function planter(kit, parent, x, z, scale = 1) {
  const g = group(parent, x, .15, z);
  g.scale.setScalar(scale);
  kit.cyl(g, 0, .28, 0, .39, .28, .55, '#b7674c', 7);
  kit.cyl(g, 0, .54, 0, .42, .41, .13, '#d78b65', 7);
  for (const [dx, dy, dz, tone] of [[-.22,.80,-.06,'#497c60'], [.16,.9,.09,'#508764'], [0,1.21,-.07,'#87a568']]) {
    leaf(kit, g, dx, dy, dz, .26, .40, .26, tone);
  }
}

function frontWindow(kit, parent, x, y, z, w, h, frame, glass) {
  const { box } = kit;
  box(parent, x, y, z, w, h, .15, frame);
  box(parent, x, y, z+.09, w-.20, h-.20, .08, glass);
  box(parent, x, y, z+.15, .10, h-.15, .07, frame);
  box(parent, x, y-.04, z+.15, w-.15, .08, .07, frame);
  box(parent, x, y-h/2, z+.13, w+.2, .13, .28, frame);
}

function lantern(kit, parent, x, y, z, color) {
  const { cyl } = kit;
  cyl(parent,x,y+.48,z,.035,.035,.30,timber,6);
  cyl(parent,x,y+.31,z,.19,.23,.09,'#584539',10);
  cyl(parent,x,y+.15,z,.21,.36,.24,color,10);
  cyl(parent,x,y-.09,z,.36,.30,.24,color,10);
  cyl(parent,x,y-.24,z,.27,.18,.12,color,10);
  cyl(parent,x,y-.32,z,.19,.15,.08,'#624339',10);
  cyl(parent,x,y-.45,z,.055,.065,.19,'#fac46b',6);
}

// The two restaurants are shells. The view through the open frontage reaches
// the counter or dining booth before the back wall, even from an oblique angle.
function shopShell(kit,g,x,z,width,depth,height,wall,inside,base) {
  const back=z-depth/2, front=z+depth/2, floor=.34, thickness=.22;
  kit.box(g,x,(height+floor)/2,back,width,height-floor,thickness,inside);
  for (const side of [-1,1]) {
    kit.box(g,x+side*(width-thickness)/2,(height+floor)/2,z,thickness,height-floor,depth,wall);
    kit.box(g,x+side*(width-.24)/2,1.52,front,.24,2.45,.25,wall);
  }
  kit.box(g,x,.33,z,width,.20,depth,base);
  kit.box(g,x,height-.32,front,width,.70,.24,wall);
}

function lampShade(kit,g,x,z,top,drop,radius) {
  const y=top-drop;
  kit.cyl(g,x,top-drop/2,z,.019,.019,drop,'#443b32',7);
  kit.cyl(g,x,y-.11,z,.065,radius,.24,'#4b554a',12);
  kit.cyl(g,x,y-.24,z,radius*.90,radius*.93,.035,'#f4d296',12);
}

// Service elevations also face footpaths. A door, fan louvres and visible
// pipe bends distinguish the kitchen side when approaching from the back.
function kitchenEntrance(kit,g,x,z,metal) {
  const rear=group(g,x,0,z,Math.PI);
  kit.box(rear,-1.19,1.40,.035,1.26,2.20,.12,'#505853');
  kit.box(rear,-1.19,1.42,.102,1.10,2.03,.054,metal);
  kit.box(rear,-1.19,1.82,.139,.77,.55,.038,'#6c8583');
  kit.box(rear,-1.54,1.19,.175,.20,.055,.096,'#dac899');
  kit.box(rear,-1.19,2.58,.16,1.49,.12,.39,metal);
  kit.box(rear,.85,2.01,.08,1.22,.86,.17,'#666c61');
  for(const y of [1.76,1.91,2.06,2.21]) {
    kit.box(rear,.85,y,.19,1.09,.074,.095,metal).rotation.x=.24;
  }
}

function rental(kit) {
  const { plot, box, beam, cyl, block } = kit;
  const plotRoot = plot('home');
  const g = kit.cutaway(plotRoot,'Home · exterior cutaway');
  const sage = '#729589', tile = '#416563', mortar = '#e8c99d', brick = '#c58262';
  const courtyard=kit.groundBox(plotRoot,0,.09,-.8,13.9,.18,7.3,'#c8b496');
  parkBicycle(kit,courtyard,2.73,2.03,-.11,'#b36148');
  parkBicycle(kit,courtyard,3.68,2.38,-.31,'#619584');
  // The occupied ground-floor bay is open from the threshold to the rear wall.
  // Its two far walls remain visible in the close overhead view.
  box(plotRoot,-3.99,1.30,-1.24,.12,2.24,4.70,mortar);
  box(plotRoot,-2.47,1.30,-3.54,3.16,2.24,.12,'#d6b98f');
  box(g,.425,1.30,-1.25,2.65,2.24,4.70,mortar);
  box(g,-1.15,3.50,-1.25,5.80,2.23,4.70,mortar);
  for (const [x,width] of [[-3.625,.85],[.055,3.39]]) {
    box(g,x,1.32,1.04,width,2.28,.12,mortar);
    box(g,x,.47,1.095,width,.58,.11,brick);
  }
  box(g,-3.995,.47,-1.25,.11,.58,4.7,brick);
  box(g,-1.15,2.42,-1.24,5.98,.16,4.85,'#d9af80');

  // A tiled gable facing the lane, its ridge running back from the facade.
  relief(kit,g,[[-2.9,0],[0,1.72],[2.9,0]],4.70,mortar,-1.15,4.58,1.10);
  const pitch = Math.atan2(1.93,3.38);
  for (const side of [-1,1]) {
    const panel = box(g,-1.15+side*1.67,5.45,-1.23,3.91,.22,5.67,tile);
    panel.rotation.z = -side*pitch;
    for (let i=0; i<11; i++) {
      const z=-3.93+i*.54;
      beam(g,[-1.15,6.53,z],[-1.15+side*3.42,4.57,z],.058,i%3===0?'#719187':'#598079');
    }
    box(g,-1.15+side*3.34,4.57,-1.22,.14,.22,5.72,'#385752');
  }
  box(g,-1.15,6.53,-1.22,.23,.18,5.78,sage);
  box(g,-.02,5.95,-2.84,.69,1.44,.72,brick);
  box(g,-.02,6.68,-2.84,.81,.14,.85,'#e6bf96');
  frontWindow(kit,g,-1.15,5.19,1.15,.73,.71,cream,'#839f9a');

  const front=1.14;
  frontWindow(kit,g,-2.52,3.50,front,1.44,1.32,cream,'#efb66c');
  frontWindow(kit,g,.17,3.50,front,1.39,1.32,cream,'#648e90');
  // A projecting study window has a real desk, curtains and angled cheeks.
  const bay=group(g,.22,0,front+.04);
  box(bay,0,1.47,.01,1.90,1.48,.06,'#986f53');
  for(const side of [-1,1]) {
    box(bay,side*.89,1.4,.30,.07,1.34,.64,'#bcc5ac').rotation.y=side*.15;
    box(bay,side*.75,1.57,.16,.15,1.04,.11,'#d9b284').rotation.z=-side*.07;
    box(bay,side*.82,1.43,.59,.09,1.38,.10,cream);
  }
  box(bay,0,.75,.30,2.03,.15,.74,'#a27b5a');
  box(bay,0,2.13,.28,2.04,.16,.79,tile);
  box(bay,0,.97,.30,1.72,.08,.49,'#b18a62');
  for(const [x,w,h,color] of [[-.59,.11,.27,sage],[-.47,.09,.25,'#aa664e'],[-.34,.13,.23,'#e5c487']]) {
    box(bay,x,1.02+h/2,.24,w,h,.21,color);
  }
  beam(bay,[.40,1.02,.24],[.40,1.37,.24],.027,dark);
  cyl(bay,.40,1.42,.24,.12,.22,.19,'#e0b65d',10);
  box(bay,0,1.89,.59,1.74,.065,.09,cream);
  for (const x of [-3.255,-1.585]) box(g,x,1.38,front,.11,2.22,.20,timber);
  box(g,-2.42,2.48,front,1.78,.12,.20,timber);
  const awning=box(g,-2.42,2.56,1.43,1.83,.14,1.06,'#bd7756');
  awning.rotation.x=.13;
  kit.groundBox(plotRoot,-2.42,.19,1.57,1.74,.22,.86,'#b59a83');

  // A lower adjoining brick volume, a side window and the little walled yard.
  box(g,2.59,1.24,-1.12,1.72,2.15,3.16,'#d59a77');
  box(g,2.58,2.37,-1.12,2.04,.19,3.53,tile);
  // The flat side roof doubles as a small drying terrace.
  for(const z of [-2.62,-1.14,.38]) box(g,3.45,2.80,z,.055,.76,.055,'#607873');
  for(const x of [1.90,2.68]) box(g,x,2.80,.38,.055,.76,.055,'#607873');
  for (const y of [2.71,3.14]) {
    box(g,3.45,y,-1.12,.067,.055,3.07,sage);
    box(g,2.67,y,.38,1.62,.055,.067,sage);
  }
  for(const x of [2.11,2.54]) {
    cyl(g,x,2.60,.08,.14,.095,.25,'#ac7860',8);
    leaf(kit,g,x,2.84,.08,.18,.22,.15,'#7c955d');
  }
  frontWindow(kit,g,2.57,1.4,.49,1.11,.92,cream,'#769899');
  const sideWindow=group(g,3.45,0,-1.17,Math.PI/2);
  frontWindow(kit,sideWindow,0,1.36,0,1.53,1.11,cream,'#688b8c');
  const upstairs=group(g,1.78,0,-1.25,Math.PI/2);
  frontWindow(kit,upstairs,0,3.51,0,1.60,1.22,cream,'#91aca0');
  const gardenWall=group(g,-1.15,0,-3.63,Math.PI);
  for (const x of [-1.30,1.25]) frontWindow(kit,gardenWall,x,3.47,.025,1.37,1.22,mortar,'#829b91');
  frontWindow(kit,gardenWall,1.24,1.44,.025,1.34,1.20,mortar,'#adb6a2');
  for(const x of [-2.57,2.55]) {
    beam(gardenWall,[x,4.55,.18],[x,.54,.18],.058,'#759286');
    beam(gardenWall,[x,.54,.18],[x,.35,.36],.058,'#759286');
  }
  for (const z of [-2.85,.39]) box(g,5.88,.91,z,.20,1.49,.22,'#b18462');
  for (const y of [.44,1.03]) box(g,5.88,y,-1.22,.13,.15,3.34,'#cd9e73');
  planter(kit,plotRoot,-3.74,1.69,.95);
  planter(kit,g,3.44,1.12,.77);
  beam(g,[3.75,2.21,-1.45],[5.74,2.03,-1.45],.027,'#755c49');
  box(g,5.74,1.19,-1.45,.10,2.12,.10,'#9c7859');
  box(g,4.37,1.87,-1.45,.52,.50,.045,'#e6bc79');
  box(g,5.07,1.79,-1.45,.42,.61,.045,'#e5ddbb');
  block(plotRoot,-3.99,-1.24,.07,2.35);
  block(plotRoot,-2.46,-3.54,1.58,.07);
  block(plotRoot,-3.625,1.04,.425,.08);
  block(plotRoot,-1.27,1.04,.37,.08);
  block(plotRoot,1.29,-1.19,2.19,2.30);
  block(plotRoot,-1.50,-1.50,.42,.80);
  block(plotRoot,-2.46,-3.05,.70,.33);
  // A bicycle or a summoned car stays outside even when the door is open.
  const indoorFloor=block(plotRoot,-2.46,-1.20,1.58,2.35);
  indoorFloor.openToPedestrians=true;
  const threshold=block(plotRoot,-2.42,1.12,.78,.07);
  threshold.name='Home · doorway';
  block(plotRoot,5.85,-1.23,.12,1.75);
}

function barbecue(kit) {
  const { plot, box, cyl, sign, block }=kit;
  const g=plot('grill');
  const coal='#413e38', oxblood='#a54439', ember='#e97945', honey='#f7c374';
  kit.groundBox(g,0,.11,-.91,14.4,.22,7.2,'#c9aa88');
  shopShell(kit,g,-.45,-1.58,8.50,4.03,3.70,'#913c34','#916c51','#685247');
  kitchenEntrance(kit,g,-.65,-3.71,'#8e8070');
  // The booths, hood and flue are visible from the pavement through tall
  // openings. A single exhaust line links the three grills on the roof.
  for(const x of [-3.38,-1.54,1.93]) {
    box(g,x,.81,-1.83,1.32,.83,.24,'#735949');
    box(g,x,.60,-1.65,1.32,.18,.44,'#ac704e');
    cyl(g,x,.64,-1.10,.11,.19,.46,coal,8);
    box(g,x,.91,-1.10,1.22,.13,.62,'#bf8b60');
    cyl(g,x,1.006,-1.10,.22,.23,.045,'#5f5751',12);
    cyl(g,x,1.034,-1.10,.155,.155,.025,'#cf7146',12);
    cyl(g,x,2.94,-1.10,.075,.075,1.42,'#af8261',10);
    cyl(g,x,2.11,-1.10,.105,.33,.34,'#a9704b',12);
    cyl(g,x,1.932,-1.10,.33,.32,.043,'#e1a46b',12);
  }
  for(const x of [-4.47,-2.47,-.57,.88,3.60]) {
    box(g,x,1.63,.47,.13,2.40,.21,coal);
  }
  for(const [x,w] of [[-2.61,3.66],[2.24,2.69]]) {
    box(g,x,.64,.48,w,.46,.24,'#a95343');
    box(g,x,.87,.55,w,.085,.25,'#d5a278');
    box(g,x,2.36,.48,w,.09,.16,'#866446');
  }
  box(g,-.45,3.83,-1.52,9.18,.36,4.61,coal);
  box(g,-.45,4.04,-1.54,8.96,.16,4.42,'#796858');
  box(g,1.69,3.07,-2.71,2.05,5.54,1.60,'#ac5c46');
  box(g,1.69,5.86,-2.71,2.23,.22,1.80,coal);
  for(const x of [-3.38,-1.54]) {
    box(g,x,4.19,-1.95,.88,.16,.79,'#5e665f');
    cyl(g,x,4.45,-1.95,.27,.29,.45,'#af9d82',10);
    cyl(g,x,4.69,-1.95,.295,.295,.07,'#655f53',10);
    cyl(g,x,4.82,-1.95,.17,.37,.18,'#ad9d87',10);
  }
  box(g,-.86,4.29,-2.52,4.67,.30,.39,'#938978');
  for(const x of [-2.69,-1.63,-.57,.48]) box(g,x,4.29,-2.52,.07,.34,.43,'#686955');
  for(let row=0;row<3;row++) for(let column=0;column<3;column++){
    box(g,1.02+column*.56+(row%2)*.16,4.48+row*.38,-1.895,.40,.16,.035,'#c18867');
  }
  for (const y of [4.34,5.15]) box(g,1.69,y,-1.88,2.03,.09,.055,'#c68a64');
  box(g,.17,1.42,.48,1.34,2.41,.16,'#4e4240');
  box(g,.17,1.69,.58,1.04,1.61,.08,'#b68258');
  box(g,-.42,3.18,.57,7.36,.86,.28,coal);
  sign(g,'火 炉 火',-.42,3.19,.724,4.80,.76,'#ffda91',coal);
  const canopy=box(g,-.42,2.68,1.13,8.41,.15,1.36,oxblood);
  canopy.rotation.x=.14;
  for (let x=-4.24; x<=3.53; x+=.97) {
    box(g,x,2.48,1.76,.70,.34,.10,ember);
    box(g,x,2.31,1.77,.7,.066,.105,honey);
  }
  for(const x of [-4.32,3.48]) {
    box(g,x,1.41,1.55,.14,2.30,.14,coal);
    lantern(kit,g,x+.17,2.03,1.63,'#e79351');
  }
  const side=group(g,3.85,0,-1.72,Math.PI/2);
  frontWindow(kit,side,0,1.61,0,2.21,1.58,honey,'#685447');
  // The freestanding sign has a two-tone flame visible above the roofs.
  box(g,-5.75,1.17,-.14,.43,2.05,.45,'#684a3c');
  cyl(g,-5.75,2.25,-.14,.72,.41,.48,coal,9);
  relief(kit,g,[[-.76,0],[-.96,.62],[-.67,1.29],[-.47,1.04],[-.16,2.34],[.25,1.67],[.23,1.24],[.70,1.55],[.94,.70],[.63,.12],[.27,-.09]],.48,ember,-5.75,2.40,.08);
  relief(kit,g,[[-.38,0],[-.44,.44],[-.12,.91],[.03,1.24],[.17,.65],[.42,.76],[.39,.22],[.18,0]],.03,honey,-5.75,2.44,.106);
  // The host station faces the pavement. The ticket feeds over the front lip.
  const host = group(g,4.24,.22,.85,-.12);
  box(host,0,.13,0,1.29,.26,.89,coal);
  box(host,0,.80,0,1.14,1.18,.70,oxblood);
  box(host,0,1.41,0,1.33,.15,.88,honey);
  box(host,0,1.66,-.13,.87,.40,.41,coal);
  box(host,0,1.69,.091,.58,.073,.035,'#271f22');
  box(host,0,1.64,.29,.36,.045,.42,cream).rotation.x=.12;
  box(host,0,1.49,.495,.36,.27,.037,cream);
  for (const y of [1.45,1.51]) box(host,0,y,.518,.22,.018,.012,timber);
  box(host,0,2.06,-.29,.12,1.03,.13,coal);
  box(host,0,2.46,-.26,1.80,.67,.17,oxblood);
  sign(host,'等位取号',0,2.46,-.16,1.66,.54,cream,coal);

  block(g,-.42,-1.04,4.43,2.79);
  block(g,-5.75,-.14,.82,.50);
  block(g,4.24,.85,.67,.46);
  // The grill is drawn by the live restaurant. Keep its street-facing edge free.
  block(g,-4.10,3.20,1.72,.72);
  for (const end of [-2.05,2.05]) block(g,-4.10+end,3.20,.29,.29);
}

function fishHouse(kit) {
  const { plot, box, cyl, beam, sign, block }=kit;
  const g=plot('fish');
  const sea='#347c80', indigo='#304e69', foam='#f5e7bb', ocher='#d87948';
  kit.groundBox(g,0,.14,-.77,13.30,.28,7.02,'#c5ab8b');
  // The narrow upper story gives the corner a vertical silhouette.
  shopShell(kit,g,-1.04,-1.56,7.37,3.84,3.45,'#d1d8ba','#779790','#b7ad87');
  kitchenEntrance(kit,g,-.75,-3.59,'#a6b8a4');
  // Ceramic kitchen tiles, bowls and the service hatch sit behind the awning.
  box(g,-1.30,1.19,-3.25,6.26,1.42,.12,'#a5b6a2');
  for(const y of [.69,1.08,1.47,1.86]) box(g,-1.30,y,-3.174,6.22,.026,.024,'#749591');
  for(let x=-4.30;x<1.8;x+=.43) box(g,x,1.26,-3.175,.023,1.20,.024,'#789a94');
  box(g,-1.03,1.04,-1.18,6.53,1.18,.67,'#60968b');
  box(g,-1.03,1.66,-1.18,6.65,.13,.82,foam);
  for(const x of [-3.39,-2.60,.52]){
    for(let i=0;i<3;i++) cyl(g,x,1.74+i*.075,-1.17,.20,.128,.11,'#f3e0b1',12);
    cyl(g,x,1.94,-1.17,.156,.156,.024,'#a28d6f',12);
  }
  for(const x of [-3.2,.95]) lampShade(kit,g,x,-.64,3.30,.81,.27);
  for(const x of [-4.50,-2.24,.05,2.47]) box(g,x,1.66,.40,.12,2.47,.19,sea);
  for(const [x,w] of [[-3.38,2.11],[1.29,2.26]]) box(g,x,.76,.43,w,.92,.18,'#668e85');
  box(g,-2.67,4.17,-1.93,3.46,1.48,2.97,'#95bcb0');
  box(g,-2.67,4.98,-1.93,4.01,.22,3.31,indigo);
  // Overlapping blue tiles run down a shallow lantern roof above the kitchen.
  const roofRidge=group(g,-2.67,5.08,-1.93);
  for(const side of [-1,1]){
    const roof=group(roofRidge,0,0,0);
    roof.rotation.z=side*-.23;
    box(roof,side*1.02,.40,0,2.09,.13,3.37,'#496b76');
    for(let row=0;row<3;row++) {
      box(roof,side*(.34+.67*row),.475,0,.052,.066,3.38,'#668184');
    }
  }
  box(roofRidge,0,.48,0,.15,.14,3.46,indigo);
  frontWindow(kit,g,-2.65,4.16,-.411,2.26,1.02,foam,sea);
  box(g,-1.00,3.44,-1.56,7.79,.24,4.16,indigo);
  box(g,-.61,1.52,.44,1.18,2.48,.16,indigo);
  box(g,-.61,1.60,.56,.87,1.87,.09,'#628c8f');
  const side=group(g,2.69,0,-1.44,Math.PI/2);
  frontWindow(kit,side,0,1.62,0,2.48,1.86,sea,'#8db2a9');
  // Each sewn stripe follows the same bowed fabric profile. The fringed end
  // drops from the low rod while the storefront remains open behind it.
  for(let i=0;i<9;i++){
    const x=-4.20+i*.82, tone=i%2?foam:sea;
    const stripe=group(g,x,0,.34,-Math.PI/2);
    relief(kit,stripe,[[0,2.98],[.36,2.96],[.81,2.86],[1.18,2.71],[1.48,2.51],
      [1.48,2.44],[1.18,2.64],[.81,2.79],[.36,2.89],[0,2.91]],.82,tone,0,0,.41);
    relief(kit,g,[[-.41,0],[.41,0],[.41,-.14],[.32,-.25],[.19,-.31],[-.19,-.31],[-.32,-.25],[-.41,-.14]],
      .055,tone,x,2.50,1.83);
  }
  box(g,-.92,3.13,.55,6.30,.57,.19,indigo);
  sign(g,'麻 辣 渔 夫',-.92,3.13,.66,4.37,.50,foam,indigo);
  for(const x of [-4.54,2.51]) cyl(g,x,1.49,1.56,.075,.075,2.49,timber,8);
  // The spice jars sit at the ordering window, separate from the table on the terrace.
  const counter = group(g,-1.85,.28,1.04);
  box(counter,0,.50,0,1.65,.92,.65,sea);
  box(counter,0,1.02,0,1.80,.13,.81,'#bd995f');
  sign(counter,'点 鱼',0,.62,.334,1.03,.41,foam,indigo);
  for(const x of [3.64,5.96]){
    box(g,x,1.54,-2.23,.14,2.49,.14,sea);
    box(g,x,1.36,.67,.14,2.11,.14,sea);
  }
  const sail=box(g,4.80,2.65,-.79,2.74,.12,3.21,'#d99561');
  sail.rotation.x=.12;
  // The serving end extends beyond the awning, in view from the road.
  const meal = group(g,4.76,0,1.23);
  box(meal,0,.99,0,3.12,.16,1.51,'#b97c50');
  for (const x of [-1.22,1.22]) box(meal,x,.62,0,.14,.65,1.05,sea);
  const pan = cyl(meal,0,1.19,.03,1.00,.88,.20,indigo,24);
  pan.scale.z*=.46;
  for (const x of [-1.02,1.02]) box(meal,x,1.22,.03,.24,.09,.19,indigo);
  // The contents are separate moving meshes so map orders and leftovers can change.
  for (const [x,z] of [[-1.20,-.40],[1.18,.39]]) {
    cyl(meal,x,1.17,z,.19,.10,.18,foam,12);
    cyl(meal,x,1.267,z,.145,.145,.008,'#d9b992',12);
  }
  for (const offset of [0,.088]) {
    beam(meal,[-.83,1.101,.48+offset],[-.20,1.101,.57+offset],.022,timber);
  }
  // A fish-shaped sign hangs between two brackets, readable in silhouette.
  beam(g,[.37,3.50,-.89],[.37,5.70,-.89],.11,indigo);
  beam(g,[.37,5.62,-.89],[2.48,5.62,-.89],.10,indigo);
  for(const x of [.98,1.76]) beam(g,[x,5.62,-.89],[x,5.16,-.89],.028,timber);
  relief(kit,g,[[-1.24,.10],[-1.58,.60],[-1.67,-.55],[-1.07,-.16],[-.57,-.53],[.26,-.59],[.96,-.37],[1.42,.06],[.97,.48],[.32,.67],[-.32,.61]],.33,'#e9b16d',1.22,4.6,-.66);
  for (const [x,color] of [[1.54,foam],[.90,foam],[.34,ocher]]) {
    beam(g,[x-.10,4.31,-.63],[x+.06,4.92,-.63],.048,color);
  }
  cyl(g,2.11,4.78,-.63,.09,.09,.06,indigo,8).rotation.x=Math.PI/2;
  block(g,-1.05,-1.18,3.75,2.66);
  block(g,4.80,-.81,1.27,1.60);
  block(g,4.76,1.23,1.56,.76);
}

function student(kit, parent, x, z, angle, coat, hair, skin, gesture) {
  const {box, cyl, beam}=kit;
  const person=group(parent,x,0,z,angle);
  const pants='#43545a';
  for (const side of [-1,1]){
    box(person,side*.13,.56,.19,.16,.65,.18,pants);
    box(person,side*.13,.26,.27,.20,.13,.33,'#50443c');
  }
  cyl(person,0,1.05,0,.30,.26,.72,coat,7);
  leaf(kit,person,0,1.62,.045,.245,.274,.239,skin);
  leaf(kit,person,-.012,1.76,.005,.254,.17,.244,hair);
  beam(person,[-.18,1.22,0],[-.36,1.02,.32],.087,coat);
  beam(person,[.20,1.20,0],[.35,gesture?1.46:1.02,.36],.09,coat);
  leaf(kit,person,.35,gesture?1.49:1.02,.41,.104,.10,.095,skin);
  box(person,0,.64,-.073,.63,.13,.58,timber);
  box(person,0,.88,-.34,.61,.43,.09,timber);
  for (const side of [-1,1]) box(person,side*.22,.42,-.17,.07,.38,.10,dark);
}

function discussionRoom(kit) {
  const {plot,box,cyl,beam,sign,block}=kit;
  const g=plot('center');
  const ocher='#c47b4d', ivory='#f1d9a5', chalk='#efdfae', green='#286054';
  kit.groundBox(g,0,.11,-1.0,13.70,.22,7.27,'#ccaf87');
  kit.groundBox(g,-.1,.26,-1.19,12.77,.13,6.64,'#d0a177');
  box(g,-.1,2.23,-3.73,12.24,3.85,.30,'#cf9570');
  // Cut the side wall down to a brick sill, opening a view across the table.
  box(g,-5.95,.78,-1.68,.33,.96,4.12,'#b48260');
  box(g,-5.95,1.27,-1.68,.44,.12,4.20,ivory);
  for(const z of [-3.59,-2.29,-.99,.31]){
    box(g,-5.95,2.73,z,.18,2.92,.18,timber);
    beam(g,[-5.95,3.61,z],[-5.95,4.18,z-.42],.056,'#966a4c');
  }
  box(g,-5.95,4.17,-1.66,.21,.18,4.34,timber);
  for(const y of [2.70,3.64]) box(g,-5.95,y,-1.68,.077,.093,4.0,'#b0956e');
  // The rear half of a folded roof leaves the chalkboard and debate visible from above.
  const leftCanopy=box(g,-2.81,4.57,-3.39,6.92,.26,1.96,'#438776');
  leftCanopy.rotation.z=-.13;
  const rightCanopy=box(g,3.09,4.39,-2.51,5.32,.26,3.74,'#639e83');
  rightCanopy.rotation.z=.105;
  // The glazed roof monitor brings daylight to the bookshelves. Its dark
  // front rail and timber spans read from the threshold and from the island map.
  const monitor=group(g,3.08,4.54,-2.52);
  monitor.rotation.z=.105;
  box(monitor,0,.20,-.01,3.92,.42,1.47,'#86aca0');
  for(const x of [-1.91,-.95,0,.95,1.91]) box(monitor,x,.22,.746,.068,.43,.076,'#546e5c');
  box(monitor,0,.49,0,4.20,.14,1.77,'#3e7365').rotation.x=-.08;
  const frontEdge=group(g,3.09,4.39,-.65);
  frontEdge.rotation.z=.105;
  box(frontEdge,0,-.16,0,5.42,.18,.16,timber);
  for(const x of [-1.91,-.63,.67,1.93]) {
    box(frontEdge,x,-.22,-1.76,.14,.24,3.78,'#a98057');
  }
  const chalkEave=group(g,-2.81,4.57,-2.40);
  chalkEave.rotation.z=-.13;
  box(chalkEave,0,-.16,-.01,6.99,.18,.18,'#785942');
  for(const x of [-2.57,-1.30,0,1.30,2.57]) {
    box(chalkEave,x,-.22,-.9,.14,.2,1.98,'#af835a');
  }
  for(const x of [-3.35,-.62]) lampShade(kit,g,x,-2.71,4.47,.32,.21);
  for(const [x,h,z] of [[-5.97,4.95,-2.50],[.53,4.12,-.76],[5.67,4.61,-.76]]) {
    box(g,x,h/2+.15,z,.18,h,.2,timber);
    beam(g,[x,h-.44,z],[x+.41,h-.03,z],.064,timber);
  }
  box(g,-2.13,2.48,-3.46,6.59,2.55,.26,timber);
  box(g,-2.13,2.48,-3.30,6.28,2.26,.09,green);
  box(g,-2.13,1.24,-3.22,6.63,.115,.30,ivory);
  // The playable diagram is drawn on this board by world-chalk.js.
  box(g,.37,1.33,-3.18,.32,.067,.07,chalk);
  box(g,.75,1.33,-3.19,.22,.067,.07,'#eab865');
  // Side wall: timber bookshelves and alternating book spines.
  for(const x of [1.68,4.45]) box(g,x,1.80,-3.10,.16,2.89,.68,timber);
  for(const y of [.47,1.32,2.18,3.12]) box(g,3.06,y,-3.12,2.94,.13,.69,'#a27350');
  const spines=['#558278','#b76146','#c8984c','#648b93','#e0b780'];
  for(let row=0;row<3;row++) for(let i=0;i<7;i++){
    const h=.43+(i*3+row)%4*.069;
    box(g,1.99+i*.32,[.55,1.40,2.26][row]+h/2,-3.09,.21,h,.47,spines[(i+row*3)%5]);
  }
  cyl(g,-1.25,.73,-.21,.25,.34,.90,green,9);
  const table=cyl(g,-1.25,1.18,-.21,1.52,1.48,.19,ivory,12);
  table.scale.z*=.68;
  for(const [x,z,angle] of [[-1.65,-.23,.25],[-.82,-.25,-.31]]) {
    box(g,x,1.30,z,.43,.035,.32,cream).rotation.y=angle;
  }
  student(kit,g,-2.70,.10,1.88,'#bd6248','#58473e','#ba896a',true);
  student(kit,g,-.18,.68,-2.28,'#467b86','#3b3834','#daad81',false);
  student(kit,g,-1.08,-1.47,-.08,'#bd914a','#583f35','#ce997a',false);
  box(g,4.19,1.29,1.04,2.95,1.14,.16,green);
  sign(g,'学习与创新中心',4.19,1.30,1.135,2.73,.65,cream,green);
  for(const x of [2.93,5.45]) box(g,x,.65,.99,.15,.96,.16,timber);
  planter(kit,g,5.85,1.24,.79);
  block(g,-.13,-2.51,6.05,1.53);
  block(g,-1.36,-.12,2.20,1.31);
  block(g,4.30,1.06,1.74,.40);
}

export function addNeighborhood(kit) {
  rental(kit);
  barbecue(kit);
  fishHouse(kit);
  discussionRoom(kit);
}
