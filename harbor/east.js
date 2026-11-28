import * as THREE from 'three';

const ink = '#223f43', forest = '#315d55', petrol = '#376f70';
const ivory = '#fff0cd', biscuit = '#e3bb83', copper = '#a15d3f';
const coral = '#e77e55', orange = '#ffab56', mint = '#97c4ad';

function addArchive({ plot, box, beam, sign, block }) {
  const g = plot('major');
  box(g, 0, .12, 0, 10.9, .23, 6.7, '#cda57a');

  // A building-sized card catalogue, with one empty file and a real pull-out drawer.
  const cabinets = [
    { x: -3.1, width: 2.8, levels: 3, color: '#719d86' },
    { x: 0, width: 3.25, levels: 4, color: '#396e67' },
    { x: 3, width: 2.7, levels: 2, color: '#cf7551' },
  ];
  for (const { x, width, levels, color } of cabinets) {
    const h = levels * 1.13 + .44, front = .82;
    box(g, x, .24 + h / 2, -1, width, h, 3.4, ink);
    for (const side of [-1, 1]) {
      box(g, x + side * (width / 2 - .06), .31 + h / 2, -.97, .16, h, 3.62, color);
    }
    box(g, x, .29 + h, -1, width + .21, .18, 3.65, color);
    for (let level = 0; level < levels; level++) {
      const y = .98 + level * 1.12;
      if (levels === 2 && level === 1) {
        box(g, x, y - .43, .98, width - .32, .10, .72, copper);
        continue;
      }
      const open = levels === 3 && level === 1;
      const z = open ? 1.62 : front;
      if (open) {
        box(g, x, y - .41, 1.09, width - .32, .11, 1.27, copper);
        for (const side of [-1, 1]) {
          box(g, x + side * (width/2 - .22), y -.12, 1.08, .10, .57, 1.16, biscuit);
        }
        for (let i = 0; i < 3; i++) box(g, x, y + .16, .82 + i * .28, width - .52, .62, .09, [mint,ivory, biscuit][i]);
      }
      box(g, x, y, z, width-.32, .96, .18, color);
      box(g, x, y + .15, z+.105, .83, .27, .04, biscuit);
      box(g, x, y + .15, z+.134, .61, .12, .025, ivory);
      for (const dx of [-.30,.30]) box(g, x+dx, y-.2, z+.19,.09,.10,.18, ink);
      box(g, x, y-.2, z+.26, .68,.09,.08,ink);
    }
  }
  box(g, 0, 5.43, -1.16, 2.54,.63,.57, ivory);
  sign(g, 'SQL', 0,5.43,-.857,2.16,.48,ink,ivory);
  // Evidence receipts stand in a small dispatch counter facing the road.
  box(g, 3.13,.72,2.08,2.72,1.06,1.12,forest);
  box(g, 3.13,1.32,2.08,2.96,.17,1.24,ivory);
  box(g, 3.68,1.55,2.07,.83,.36,.62,petrol);
  box(g, 3.68,1.85,2.04,.56,.52,.065,ivory);
  for (const y of [1.78,1.90]) box(g,3.68,y,2.084,.32,.03,.02,copper);
  sign(g,'EVIDENCE',3.13,.79,2.651,2.05,.43,ivory,forest);
  beam(g,[-4.85,.3,2.2],[-4.85,1.47,2.2],.065,copper);
  sign(g,'MAJOR-INTEL',-3.96,1.59,2.24,2.1,.46,ink,ivory);
  block(g, 0, -0.65, 4.70, 2.02);
  block(g, 3.1, 2.1,1.48,.67);
}

function addGeometry({ plot, box, cyl, beam, sign, solid, block }) {
  const g = plot('geometry');
  // Four real vertices and six edges: the silhouette itself is the teaching object.
  cyl(g,-1.70,.14,0,3.53,3.68,.28, '#cfaa80', 12);
  cyl(g,-1.70,.33,0,3.28,3.46,.15, ivory,12);
  const vertices = [[-4.65,.71,1.26],[-.58,.71,2.39],[.32,.71,-1.75],[-2.32,6.07,-.76]];
  for (const [a,b] of [[0,1],[1,2],[2,0],[0,3],[1,3],[2,3]]) {
    beam(g, vertices[a], vertices[b], .129, a === 1 && b === 3 ? coral : petrol);
  }
  for (const [x,y,z] of vertices) solid(g,new THREE.IcosahedronGeometry(.265,0),ivory,x,y,z);
  const p = [-1.78,2.39,.24];
  solid(g, new THREE.IcosahedronGeometry(.285,1), orange, ...p);
  for (const end of vertices) {
    const from = new THREE.Vector3(...p), delta = new THREE.Vector3(...end).sub(from);
    for (let j=0;j<5;j++) {
      const a = from.clone().addScaledVector(delta,j/5);
      const b = from.clone().addScaledVector(delta,(j+.51)/5);
      beam(g,a.toArray(),b.toArray(),.027,copper);
    }
  }
  const upper = cyl(g, -1.77,.48,0,1.75,1.75,.06,mint,32);
  upper.receiveShadow = true;
  function book(x,y,z,w,d,color) {
    box(g,x,y,z,w,.43,d,ivory);
    for(const side of [-1,1]) box(g,x,y+side*.236,z,w+.13,.09,d+.14,color);
    box(g,x-w/2,y,z,.12,.50,d+.11,color);
    for(let i=0;i<2;i++) box(g,x+.02,y+(i-.5)*.13,z+d/2+.013,w-.25,.016,.024,biscuit);
  }
  book(3.31,.45,-.72,3.05,2.75,coral);
  book(3.47,1.04,-.83,2.92,2.58,forest);
  book(3.15,1.63,-.74,2.90,2.37,orange);
  const stand = box(g,3.33,2.49,-.92,2.82,.17,1.85,petrol);
  stand.rotation.x=.13;
  beam(g,[3.33,1.94,-1.08],[3.33,2.43,-1.08],.15,copper);
  for(const [x,tilt] of [[2.70,.07],[3.90,-.07]]) {
    const page=box(g,x,2.64,-.90,1.17,.10,1.58,ivory);page.rotation.x=.13;page.rotation.z=tilt;
    for(let i=0;i<3;i++) {
      const dash=box(g,x,2.73-i*.044,-1.27+i*.34,.77-.10*(i%2),.028,.053,copper);
      dash.rotation.z=tilt;
    }
  }
  for (const x of [2.23,4.30]) box(g,x,.76,1.65,.12,1.12,.12,forest);
  sign(g,'GEOMETRY',3.28,1.22,1.72,2.73,.57,ivory,petrol);
  block(g, -1.70, 0,3.12,2.45);
  block(g, 3.28, -0.80,1.70,1.53);
}

function addClassroom({ plot, box, cyl, beam, sign, block }) {
  const g=plot('classroom');
  box(g,0,.12,0,10.7,.24,6.8,'#d9b783');
  // The same intersecting word pattern is visible on the web board and Android screen.
  const crossword = ['..#..','.###.','#####','.###.','..#..'];
  const glyphs = {
    A:['010','101','111','101','101'], C:['111','100','100','100','111'],
    E:['111','100','110','100','111'], H:['101','101','111','101','101'],
    R:['110','101','110','101','101'], T:['111','010','010','010','010'],
  };
  box(g,-1.22,3.24,-1.22,5.48,4.62,.40,forest);
  box(g,-1.22,3.24,-.997,4.88,3.90,.085,ink);
  for (const x of [-3.41,.95]) {
    box(g,x,2.43,-1.38,.29,4.38,.59,copper);
    box(g,x,.37,-1.32,.91,.21,1.42,ivory);
  }
  function grid(x,y,z,spacing){
    for (let i=0;i<5;i++) for(let j=0;j<5;j++) {
      const lit=crossword[i][j]==='#';
      const color=lit ? (i===2 || (i===1 && j===2) ? orange : ivory) : '#486b64';
      const cellX=x+(j-2)*spacing, cellY=y+(2-i)*spacing;
      box(g,cellX,cellY,z,spacing*.89,spacing*.89,.055,color);
      // TRACE and HEART share the central A. Raised pieces stay sharp at car distance.
      const letter=i===2 ? 'TRACE'[j] : j===2 ? 'HEART'[i] : '';
      if (letter) glyphs[letter].forEach((row,r) => {
        for(let c=0;c<3;c++) if(row[c]==='1') {
          box(g,cellX+(c-1)*spacing*.13,cellY+(2-r)*spacing*.116,z+.039,
            spacing*.133,spacing*.12,.022,ink);
        }
      });
    }
  }
  grid(-1.22,3.21,-.922,.67);
  box(g,-1.22,5.59,-1.18,5.81,.27,.78,coral);
  // Big freestanding phone on the right makes the cross-platform aspect visible.
  box(g,3.66,1.49,-.45,.36,2.37,.48,copper);
  box(g,3.66,.30,-.45,1.51,.22,1.36,ivory);
  box(g,3.66,2.79,-.45,2.02,3.61,.43,ink);
  box(g,3.66,2.86,-.213,1.71,2.89,.068,'#638d81');
  grid(3.66,3.00,-.137,.285);
  box(g,3.66,1.87,-.144,.80,.23,.045,orange);
  box(g,3.66,4.39,-.206,.49,.07,.041,biscuit);
  box(g,-1.22,.86,1.08,5.40,.48,.96,petrol);
  box(g,-1.22,1.16,1.08,5.55,.17,1.02,biscuit);
  for (const [i,color] of [coral,orange,mint].entries()) cyl(g,-3.02+i*.68,1.31,1.14,.203,.22,.12,color,12);
  sign(g,'CROSSWORD',-.11,.87,1.58,2.59,.34,ivory,petrol);
  for (const x of [-3.33,-.95,1.46,3.7]) {
    // Individual seats angled toward the front board.
    for (const dx of [-.32,.32]) beam(g,[x+dx,.23,2.50],[x+dx,.62,2.50],.056,forest);
    box(g,x,.65,2.52,.91,.145,.55,coral);
    for (const dx of [-.34,.34]) beam(g,[x+dx,.62,2.75],[x+dx,1.06,2.85],.047,forest);
    box(g,x,1.03,2.85,.85,.31,.11,coral);
  }
  block(g, -1.25, -1.17,2.87,.65);
  block(g, 3.66, -0.45,1.09,.61);
  block(g, -1.23, 1.09,2.83,.56);
  block(g, 0.15, 2.59,4.0,.40);
}

function addCodebook({plot, box, cyl, beam, sign, solid, block}) {
  const g = plot('tiger');
  box(g,0,.14,-.10,10.70,.28,6.53,'#cfa879');
  // A 16 by 16 codebook: exactly one illuminated entry in the first layer.
  box(g,-1.95,3.70,-1.33,5.13,5.55,.87,ink);
  box(g,-1.95,3.68,-.85,4.85,4.92,.17,forest);
  for(let r=0;r<16;r++) for(let c=0;c<16;c++) {
    const hot=r===5 && c===10;
    box(g,-1.95+(c-7.5)*.282,3.69+(7.5-r)*.282,hot?-.68:-.75,
      .218,.218,hot?.17:.06,hot?'#ffc85b':'#203f40');
  }
  for (const x of [-4.14,.25]) {
    box(g,x,.87,-1.33,.41,1.28,.75,copper);
    box(g,x,.37,-1.32,.91,.18,1.26,ivory);
  }
  box(g,-1.95,6.56,-1.36,5.52,.23,1.14,coral);
  sign(g,'TIGER',-1.95,1.02,-.855,3.48,.52,ivory,ink);
  const activeX=-1.95+2.5*.282, activeY=3.69+2.5*.282;
  solid(g,new THREE.TorusGeometry(.31,.045,6,16),orange,activeX,activeY,-.54);
  beam(g,[activeX+.18,activeY+.26,-.55],[.10,5.77,-.55],.037,orange);
  sign(g,'1 / 256',-.20,6.06,-.75,1.30,.42,ink,orange);
  // Three stepped residual-quantization trays carry a token down to the reading bench.
  for(let i=0;i<3;i++) {
    const x=1.31+i*1.32,y=3.88-i*.94;
    box(g,x,y/2,-.13,.43,y,.65,petrol);
    box(g,x,.36,-.13,1.02,.15,1.03,ivory);
    box(g,x,y,-.14,1.46,.29,1.28,ink);
    for(const z of [-.83,.55]) box(g,x,y+.18,z,1.58,.28,.10,copper);
    for(let k=0;k<4;k++) {
      const roller=cyl(g,x+(k-1.5)*.33,y+.18,-.14,.145,.145,1.19,'#819a88',10);
      roller.rotation.x=Math.PI/2;
    }
    solid(g,new THREE.IcosahedronGeometry(.27,0),[orange,mint,coral][i],x+.11,y+.53,-.17);
    if(i<2) beam(g,[x+.55,y-.02,-.13],[x+1.01,y-.86,-.13],.11,forest);
  }
  // A fieldnotes bench ties the visual anomaly to the written experiment.
  for(const x of [-1.01,1.0]) box(g,x,.64,2.19,.21,.80,.66,forest);
  box(g,0,1.09,2.19,2.80,.20,1.04,biscuit);
  for(let i=0;i<3;i++) box(g,-.17+i*.11,1.22+i*.042,2.15,1.04,.039,.67,ivory);
  for(let i=0;i<3;i++) box(g,.05,1.34,2.02+i*.12,.61,.013,.035,copper);
  block(g, -1.95, -1.32,2.77,.76);
  block(g, 2.66, -0.1,2.29,.83);
  block(g, 0, 2.19,1.40,.56);
}

export function addEast(kit) {
  addArchive(kit);
  addGeometry(kit);
  addClassroom(kit);
  addCodebook(kit);
}
