import * as THREE from 'three';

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

function rental(kit) {
  const { plot, box, beam, cyl, block } = kit;
  const g = plot('home');
  const sage = '#729589', tile = '#416563', mortar = '#e8c99d', brick = '#c58262';
  box(g,0,.09,-.8,13.9,.18,7.3,'#c8b496');
  box(g,-1.15,2.38,-1.25,5.8,4.47,4.70,mortar);
  box(g,-1.15,.47,-1.24,5.94,.62,4.8,brick);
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
  frontWindow(kit,g,.23,1.39,front,1.69,1.33,cream,'#f4ca80');
  box(g,-2.42,1.28,front,1.22,2.25,.19,timber);
  box(g,-2.42,1.28,1.28,.95,2.01,.12,'#6e9285');
  box(g,-2.42,1.63,1.36,.63,.76,.07,'#a8c2af');
  cyl(g,-2.10,.99,1.40,.065,.065,.11,'#e8b567',8).rotation.x=Math.PI/2;
  const awning=box(g,-2.42,2.56,1.43,1.83,.14,1.06,'#bd7756');
  awning.rotation.x=.13;
  box(g,-2.42,.19,1.59,1.62,.22,.8,'#b59a83');

  // A lower adjoining brick volume, a side window and the little walled yard.
  box(g,2.59,1.24,-1.12,1.72,2.15,3.16,'#d59a77');
  box(g,2.58,2.37,-1.12,2.04,.19,3.53,tile);
  frontWindow(kit,g,2.57,1.4,.49,1.11,.92,cream,'#769899');
  const sideWindow=group(g,3.45,0,-1.17,Math.PI/2);
  frontWindow(kit,sideWindow,0,1.36,0,1.53,1.11,cream,'#688b8c');
  const upstairs=group(g,1.78,0,-1.25,Math.PI/2);
  frontWindow(kit,upstairs,0,3.51,0,1.60,1.22,cream,'#91aca0');
  for (const z of [-2.85,.39]) box(g,5.88,.91,z,.20,1.49,.22,'#b18462');
  for (const y of [.44,1.03]) box(g,5.88,y,-1.22,.13,.15,3.34,'#cd9e73');
  planter(kit,g,-3.74,1.69,.95);
  planter(kit,g,3.44,1.12,.77);
  beam(g,[3.75,2.21,-1.45],[5.74,2.03,-1.45],.027,'#755c49');
  box(g,5.74,1.19,-1.45,.10,2.12,.10,'#9c7859');
  box(g,4.37,1.87,-1.45,.52,.50,.045,'#e6bc79');
  box(g,5.07,1.79,-1.45,.42,.61,.045,'#e5ddbb');
  block(g,-.36,-1.17,4.08,2.61);
  block(g,5.85,-1.23,.12,1.75);
}

function barbecue(kit) {
  const { plot, box, cyl, sign, block }=kit;
  const g=plot('grill');
  const coal='#413e38', oxblood='#a54439', ember='#e97945', honey='#f7c374';
  box(g,0,.11,-.91,14.4,.22,7.2,'#c9aa88');
  box(g,-.45,1.97,-1.58,8.5,3.48,4.03,'#993f37');
  box(g,-.45,.52,-1.58,8.69,.62,4.18,'#72483a');
  box(g,-.45,3.83,-1.52,9.18,.36,4.61,coal);
  box(g,-.45,4.04,-1.54,8.96,.16,4.42,'#796858');
  box(g,1.69,3.07,-2.71,2.05,5.54,1.60,'#ac5c46');
  box(g,1.69,5.86,-2.71,2.23,.22,1.80,coal);
  for (const y of [4.34,5.15]) box(g,1.69,y,-1.88,2.03,.09,.055,'#c68a64');
  for (const x of [-3.23,-1.50,1.88]) frontWindow(kit,g,x,1.53,.47,1.39,1.88,honey,'#694b40');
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

  student(kit,g,5.51,-.12,-1.00,'#5a817e','#503e34','#cd956d',false);
  const waiting = group(g,6.15,0,1.21,-1.12);
  student(kit,waiting,0,0,0,'#c8874e','#4e423b','#d6a579',true);
  box(waiting,.35,1.51,.45,.24,.22,.032,cream).rotation.z=-.22;
  block(g,-.42,-1.04,4.43,2.79);
  block(g,-5.75,-.14,.82,.50);
  block(g,5.10,.62,1.43,.99);
}

function fishHouse(kit) {
  const { plot, box, cyl, beam, sign, block }=kit;
  const g=plot('fish');
  const sea='#347c80', indigo='#304e69', foam='#f5e7bb', ocher='#d87948';
  box(g,0,.14,-.77,13.30,.28,7.02,'#c5ab8b');
  // The narrow upper story gives the corner a vertical silhouette.
  box(g,-1.04,1.88,-1.56,7.37,3.20,3.84,'#d1d8ba');
  box(g,-2.67,4.17,-1.93,3.46,1.48,2.97,'#95bcb0');
  box(g,-2.67,4.98,-1.93,4.01,.22,3.31,indigo);
  frontWindow(kit,g,-2.65,4.16,-.411,2.26,1.02,foam,sea);
  box(g,-1.00,3.44,-1.56,7.79,.24,4.16,indigo);
  for(const x of [-3.86,-2.19,.95]) frontWindow(kit,g,x,1.57,.42,1.31,1.86,sea,'#8ab8b0');
  box(g,-.61,1.52,.44,1.18,2.48,.16,indigo);
  box(g,-.61,1.60,.56,.87,1.87,.09,'#628c8f');
  const side=group(g,2.69,0,-1.44,Math.PI/2);
  frontWindow(kit,side,0,1.62,0,2.48,1.86,sea,'#8db2a9');
  // A loosely folded striped canvas shades the shop and its side terrace.
  for(let i=0;i<9;i++){
    const x=-4.20+i*.82, tone=i%2?foam:sea;
    const sheet=box(g,x,2.76,1.09,.83,.10,1.43,tone);
    sheet.rotation.x=.20;
    box(g,x,2.51,1.76,.81,.25,.09,tone);
  }
  box(g,-.92,3.13,.55,6.30,.57,.19,indigo);
  sign(g,'麻 辣 渔 夫',-.92,3.13,.66,4.37,.50,foam,indigo);
  for(const x of [-4.54,2.51]) cyl(g,x,1.49,1.56,.075,.075,2.49,timber,8);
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
  const broth = cyl(meal,0,1.295,.03,.92,.92,.025,'#a7472b',24);
  broth.scale.z*=.44;
  for (const x of [-1.02,1.02]) box(meal,x,1.22,.03,.24,.09,.19,indigo);
  // Flattened fillet and a flared tail give the whole grilled fish its outline.
  const tail = group(meal,-.56,1.35,.02);
  tail.rotation.x=-Math.PI/2;
  relief(kit,tail,[[0,-.04],[-.28,-.23],[-.22,0],[-.30,.22],[.02,.09]],.07,'#9b5939',0,0,0);
  leaf(kit,meal,.005,1.37,.03,.67,.12,.22,'#dc994d');
  leaf(kit,meal,.55,1.41,.025,.18,.12,.17,'#c88244');
  leaf(kit,meal,.60,1.51,.09,.043,.025,.043,indigo);
  for (const x of [-.33,-.09,.15]) {
    beam(meal,[x-.05,1.469,.13],[x+.07,1.479,-.065],.024,'#995633');
  }
  for (const [x,z] of [[-.55,.23],[-.26,-.24],[.18,.28],[.55,-.18]]) {
    const pepper = cyl(meal,x,1.33,z,.068,.068,.038,'#d85935',8);
    pepper.scale.z*=.65;
    box(meal,x+.15,1.344,z,.10,.043,.056,'#65975d').rotation.y=.48;
  }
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
  box(g,0,.11,-1.0,13.70,.22,7.27,'#ccaf87');
  box(g,-.1,.26,-1.19,12.77,.13,6.64,'#d0a177');
  box(g,-.1,2.23,-3.73,12.24,3.85,.30,'#cf9570');
  box(g,-5.95,2.10,-1.68,.33,3.64,4.12,'#c38c60');
  // The rear half of a folded roof leaves the chalkboard and debate visible from above.
  const leftCanopy=box(g,-2.81,4.57,-3.39,6.92,.26,1.96,'#438776');
  leftCanopy.rotation.z=-.13;
  const rightCanopy=box(g,3.09,4.39,-2.51,5.32,.26,3.74,'#639e83');
  rightCanopy.rotation.z=.105;
  for(const [x,h,z] of [[-5.97,4.95,-2.50],[.53,4.12,-.76],[5.67,4.61,-.76]]) {
    box(g,x,h/2+.15,z,.18,h,.2,timber);
    beam(g,[x,h-.44,z],[x+.41,h-.03,z],.064,timber);
  }
  box(g,-2.13,2.48,-3.46,6.59,2.55,.26,timber);
  box(g,-2.13,2.48,-3.30,6.28,2.26,.09,green);
  box(g,-2.13,1.24,-3.22,6.63,.115,.30,ivory);
  const graph=[[-4.44,2.49],[-3.70,3.18],[-2.67,2.73],[-2.94,1.86],[-1.63,1.99],[-.79,2.89]];
  for (const [a,b] of [[0,1],[0,3],[1,2],[2,3],[2,4],[3,4],[4,5],[2,5]]) {
    beam(g,[...graph[a],-3.20],[...graph[b],-3.20],.032,chalk);
  }
  for(const [x,y] of graph) {
    cyl(g,x,y,-3.17,.095,.095,.048,ivory,9).rotation.x=Math.PI/2;
  }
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
