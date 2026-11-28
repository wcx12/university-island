import * as THREE from 'three';

// A stylized campus entrance. The colored graph in its forecourt refers to
// the spectral-clustering coursework rather than a particular campus building.
function addCampus({plot, box, cyl, beam, solid, sign, block}) {
  const g = plot('campus');
  const ivory = '#f7e3b8', stone = '#d0ac81', patina = '#387669', brass = '#dca75f';
  box(g, 0, .12, -.20, 10.9, .24, 6.75, '#bba58e');
  box(g, 0, .29, -.26, 10.55, .20, 6.30, '#e3caa4');
  for (let i = 0; i < 3; i++) {
    box(g, 0, .084+i*.06, 3.61-i*.27, 8.8, .10+i*.12, .46, '#d7b892');
  }

  const spring = 2.1, radius = 1.52, deck = .38;
  const portal = new THREE.Shape();
  portal.moveTo(-3,0); portal.lineTo(-3,4.5); portal.lineTo(3,4.5); portal.lineTo(3,0);
  portal.lineTo(radius,0); portal.lineTo(radius,spring);
  portal.absarc(0,spring,radius,0,Math.PI,false); portal.lineTo(-radius,0); portal.closePath();
  solid(g, new THREE.ExtrudeGeometry(portal,{depth:2.15,bevelEnabled:false,curveSegments:9}),
    ivory, 0, deck, -1.96);
  for (let i = 0; i < 11; i++) {
    const start = Math.PI*i/11 + .014, end = Math.PI*(i+1)/11 - .014;
    const shape = new THREE.Shape();
    shape.absarc(0,0,radius+.34,start,end,false);
    shape.absarc(0,0,radius,end,start,true); shape.closePath();
    solid(g, new THREE.ExtrudeGeometry(shape,{depth:.10,bevelEnabled:false,curveSegments:3}),
      i===5 ? brass : stone, 0, deck+spring, .20);
  }
  for (const side of [-1,1]) {
    const x = side*3.8;
    box(g, x, 1.99, -1.08, 2.0, 3.21, 2.18, '#d4b48b');
    box(g, x, .63, -1.06, 2.13, .49, 2.32, stone);
    box(g, x, 3.64, -1.08, 2.32, .26, 2.48, patina);
    for (const offset of [-.47,.47]) {
      box(g, x+offset, 2.24, .03, .65, 1.40, .14, ivory);
      box(g, x+offset, 2.26, .13, .47, 1.16, .10, '#34716e');
      box(g, x+offset, 2.35, .20, .48, .075, .05, brass);
    }
    for (const offset of [-.24,.24]) {
      box(g, side*2.25+offset, 2.24, .24, .22, 3.73, .22, '#e5c69b');
      box(g, side*2.25+offset, .62, .25, .32, .42, .31, stone);
    }
    box(g, side*2.25, 4.17, .22, 1.15, .20, .35, stone);
  }
  // The pavilion's shallow four-sided copper roof catches the overhead light.
  const roof = new THREE.CylinderGeometry(1, 1.33, .74, 4, 1);
  roof.rotateY(Math.PI/4);
  const hip = solid(g, roof, patina, 0, 5.31, -.91);
  hip.scale.set(3.88, 1, 2.25);
  box(g, 0, 4.96, -.92, 7.42, .19, 4.25, '#215147');
  box(g, 0, 5.72, -.92, 5.68, .14, 3.22, '#73a08c');
  box(g, 0, 5.85, -.92, 3.97, .18, .32, brass);
  box(g, 0, 4.50, .30, 2.08, .72, .18, '#264b45');
  sign(g, 'B I T', 0, 4.51, .401, 1.83, .53, '#fff1c8', '#264b45');
  for (const x of [-4.76,4.76]) {
    box(g, x, .86, 2.0, .45, .97, .46, stone);
    cyl(g, x, 1.53, 2.0, .25, .32, .37, patina, 8);
    cyl(g, x, 1.79, 2.0, .12, .22, .16, brass, 8);
  }
  const pools = [
    {x:-2.4,z:1.89,color:'#d47250'}, {x:0,z:2.36,color:'#4b8d9b'},
    {x:2.4,z:1.89,color:'#d8a43b'}
  ];
  for (const cluster of pools) {
    const points = [[-.65,.18],[.04,-.42],[.73,.07],[.16,.53]].map(
      ([x,z]) => [cluster.x+x,.44,cluster.z+z]);
    for (const [i,j] of [[0,1],[1,2],[0,3],[2,3],[1,3]]) {
      beam(g,points[i],points[j],.04,'#797864');
    }
    for (const [x,y,z] of points) cyl(g,x,y+.05,z,.14,.17,.12,cluster.color,8);
  }
  for (let i=1;i<pools.length;i++) {
    beam(g,[pools[i-1].x+.73,.43,pools[i-1].z+.07],
      [pools[i].x-.65,.43,pools[i].z+.18],.04,'#958c72');
  }
  block(g, 0, -1,4.89,1.52);
}

// A chair is a readily recognizable scan target from every side. The two
// point sets use identical local coordinates and different rigid transforms.
function chairPoints() {
  const samples = new Map();
  function edge(a,b,step=.33) {
    const n = Math.max(1,Math.ceil(Math.hypot(...a.map((v,i)=>v-b[i]))/step));
    for (let i=0;i<=n;i++) {
      const p=a.map((v,k)=>v+(b[k]-v)*i/n);
      samples.set(p.map(v=>Math.round(v*100)).join(','),p);
    }
  }
  for (const x of [-1.38,1.38]) {
    for (const z of [-.96,.96]) edge([x*1.13,0,z*1.12],[x,1.92,z]);
    edge([x,1.9,.98],[x,1.9,-.98]);
    edge([x,1.9,-.98],[x,4.2,-1.21]);
  }
  for (const z of [-.96,-.48,0,.48,.96]) edge([-1.38,1.92,z],[1.38,1.92,z]);
  for (const y of [2.6,3.43,4.19]) {
    const depth=-.98-(y-1.9)*.10;
    edge([-1.38,y,depth],[1.38,y,depth]);
  }
  return Array.from(samples.values());
}

function addRegistration({plot,box,cyl,beam,solid,sign,block}) {
  const g=plot('fusion');
  const dark='#294c53', mint='#72c8b9', coral='#ee784d', ivory='#eee3bf', safety='#e8b961';
  box(g,0,.15,0,10.8,.30,6.66,'#adab91');
  box(g,0,.43,-.02,10.1,.46,6.00,'#597776');
  box(g,-.05,.73,.02,9.77,.19,5.76,dark);
  for(let i=-4;i<=4;i++) box(g,i,.84,.04,.033,.023,5.33,'#718e85');
  for(let i=-2;i<=2;i++) box(g,0,.84,i,9.38,.023,.033,'#718e85');
  for(const side of [-1,1]){
    box(g,side*4.54,.93,0,.17,.17,5.47,safety);
    box(g,side*4.55,.90,-2.36,.54,.16,.58,ivory);
  }
  // Cantilever and camera head leave an open front and right flank.
  box(g,-4.0,1.08,-1.75,1.21,.64,1.22,'#263f44');
  box(g,-4.0,3.50,-1.75,.66,4.65,.85,mint);
  box(g,-4.0,3.52,-1.27,.27,4.49,.12,dark);
  for(const y of [2.0,3.0,4.0,5.0]) box(g,-4.0,y,-1.17,.39,.09,.09,safety);
  beam(g,[-3.77,4.95,-1.75],[-2.11,6.08,-1.75],.17,dark);
  box(g,-1.57,6.02,-1.75,5.62,.43,.76,mint);
  box(g,.80,5.82,-1.75,.91,.51,.91,ivory);
  cyl(g,.80,5.45,-1.75,.32,.24,.28,coral,12);
  const coordinates=chairPoints();
  const bead = new THREE.IcosahedronGeometry(.176,0);
  for(const [dx,dz,angle,color] of [[-.47,.06,-.2,'#62dbd2'],[1.12,.42,.25,coral]]){
    const group=new THREE.Group(); group.rotation.y=angle;
    group.position.set(dx,1.04,dz); g.add(group);
    for (const [x,y,z] of coordinates) solid(group,bead,color,x,y,z);
  }
  // A workbench and two color-coded sample spools echo the scan overlay.
  box(g,3.79,1.23,-1.98,1.22,1.00,1.00,ivory);
  box(g,3.79,1.75,-1.98,1.37,.15,1.12,dark);
  for(const [x,col] of [[3.48,mint],[4.07,coral]]) cyl(g,x,1.96,-1.95,.19,.19,.26,col);
  box(g,0,.75,3.06,3.84,.87,.20,dark);
  sign(g,'FUSIONTRACK',0,.76,3.17,3.57,.58,'#fff3d3',dark);
  block(g, 0, 0,5.0,2.98);
}

export function addWest(kit) {
  addCampus(kit);
  addRegistration(kit);
  addStreetPair(kit);
  addLightbox(kit);
}

export function addStreetPair(kit) {
  const {plot, box, beam, cyl, solid, sign, block} = kit;
  const plaza = plot('vpr');
  const trim = '#f8e4b4', teal = '#244c4d';
  box(plaza, 0, .11, 0, 11.4, .22, 6.9, '#c6ab8e');
  box(plaza, 0, .28, -.04, 10.95, .2, 6.55, '#e3c9a2');
  const skyDisc = new THREE.CircleGeometry(1, 20);
  function medallion(group, x, y, z, radius, color) {
    const face = solid(group, skyDisc, color, x, y, z);
    face.scale.set(radius, radius, 1);
  }
  for (const night of [false, true]) {
    const view = new THREE.Group();
    view.position.set(night ? 2.7 : -2.7, .4, -.15);
    view.rotation.y = night ? -.065 : .065;
    plaza.add(view);
    const sky = night ? '#354363' : '#83bcb8';
    const street = night ? '#42455c' : '#d99969';
    const facade = night ? '#687794' : '#ffc986';
    const roof = night ? '#625779' : '#bd5844';
    const window = night ? '#f3c56c' : '#336875';
    // The two boxes frame the same clock tower, shops, arcade and tram line.
    box(view, 0, 3.06, -1.42, 4.94, 5.32, .27, teal);
    box(view, 0, 3.03, -1.24, 4.62, 4.98, .13, sky);
    box(view, 0, .39, .27, 5, .52, 3.74, teal);
    box(view, 0, .65, .27, 4.7, .09, 3.53, street);
    for (const x of [-2.38, 2.38]) {
      box(view, x, 3.11, -1.14, .19, 5.3, .27, trim);
      box(view, x, .82, .3, .12, .31, 3.29, trim);
    }
    box(view, 0, 5.69, -1.31, 5.1, .24, .52, trim);
    medallion(view, -1.56, 4.67, -1.12, .41, night ? '#f7e2ac' : '#f9c35d');
    if (night) {
      medallion(view, -1.39, 4.82, -1.09, .36, sky);
      for (const [x,y] of [[-.76,4.61],[.79,4.9],[1.64,4.26]]) {
        medallion(view, x, y, -1.1, .065, '#fff0bb');
      }
    }
    box(view, .2, 2.03, -.56, 1.05, 2.65, .82, facade);
    box(view, .2, 3.28, -.55, 1.2, .18, .96, trim);
    box(view, .2, 3.63, -.55, .77, .61, .68, facade);
    const cap = cyl(view, .2, 4.23, -.55, 0, .7, .74, roof, 4);
    cap.rotation.y = Math.PI / 4;
    medallion(view, .2, 3.63, -.18, .206, teal);
    medallion(view, .2, 3.63, -.16, .164, trim);
    beam(view, [.2,3.63,-.14],[.2,3.75,-.14], .018, teal);
    beam(view, [.2,3.63,-.14],[.29,3.6,-.14], .018, teal);
    for (const [x,width,height] of [[-1.25,1.52,1.4],[1.55,1.08,1.66]]) {
      box(view,x,.70+height/2,-.48,width,height,.91,facade);
      box(view,x,.77+height,-.48,width+.12,.17,1.02,roof);
      for (const dx of [-.24,.24]) {
        box(view,x+dx,1.16,.01,.28,.66,.075,window);
      }
      box(view,x,1.57,.13,width*.91,.12,.44,roof);
    }
    for (const x of [-1.65, -.9, -.15, .6, 1.35]) {
      box(view,x,.86,1.0,.16,.34,.18,trim);
    }
    beam(view,[-1.75,1.05,1],[1.48,1.05,1],.045,trim);
    for(const z of [1.42,1.68]) {
      beam(view,[-2.14,.72,z],[2.14,.72,z],.032,teal);
    }
  }
  sign(plaza, 'TF-VPR', 0, .67, 2.86, 2.7, .68, trim, teal);
  block(plaza, 0, -0.45, 5.21, 2.15);
}

function addLightbox(kit) {
  const {plot, box, beam, cyl, solid, sign, block} = kit;
  const lab = plot('medical');
  const slate = '#254449', glass = '#2d6371', cream = '#f7e4c5';
  const green = '#aeceb0', coral = '#df745e', amber = '#ffd17a';
  box(lab, 0, .11, -.05, 11.05, .22, 7.2, '#bda790');
  box(lab, 0, .32, -.05, 10.77, .22, 6.94, '#e6ceb0');
  // A radiology viewing box on feet, deeply recessed under the copper hood.
  for (const x of [-3.95,3.95]) {
    box(lab,x,.98,-.5,.74,1.12,2.83,slate);
    box(lab,x,.49,-.47,1.4,.19,3.11,'#ab9b83');
  }
  box(lab,0,3.03,-.88,9.12,3.86,2.32,'#638e89');
  box(lab,0,3.03,.39,8.95,3.67,.35,cream);
  box(lab,0,3.13,.59,8.35,2.83,.16,slate);
  box(lab,0,5.03,-.65,9.45,.3,3.02,'#cc765f');
  box(lab,0,5.19,-.66,9.20,.07,2.90,'#e79c7b');
  // A line-art phantom shown twice. The second view rotates the very same
  // demonstration specimen, illustrating the consistency pairing.
  const ellipse = new THREE.CircleGeometry(1, 22);
  function disc(group,x,y,z,rx,ry,tone) {
    solid(group,ellipse,tone,x,y,z).scale.set(rx,ry,1);
  }
  for (const [x,angle] of [[-2.13,0],[2.13,.23]]) {
    box(lab,x,3.18,.69,3.71,2.41,.12,'#c9e2d1');
    box(lab,x,3.18,.77,3.44,2.14,.08,glass);
    const image = new THREE.Group();
    image.position.set(x,3.18,.83);
    image.rotation.z = angle;
    lab.add(image);
    disc(image,0,0,0,1.22,.90,'#a9cebf');
    disc(image,0,-.015,.01,1.04,.76,'#74a7a7');
    for (const side of [-1,1]) {
      disc(image,side*.43,.045,.025,.35,.53,'#365c68');
      disc(image,side*.49,.12,.041,.21,.32,'#537d82');
    }
    disc(image,0,-.45,.044,.12,.115,cream);
    for (const side of [-1,1]) {
      box(lab,x+side*1.54,3.98,.84,.22,.045,.035,cream);
      box(lab,x+side*1.63,3.90,.84,.045,.20,.035,cream);
    }
  }
  // A small label key and a paired-view switch feed the same objective lamp.
  box(lab,0,1.24,1.48,8.74,.43,1.44,slate);
  box(lab,0,1.47,1.5,8.57,.08,1.29,'#82a9a0');
  for(const [x,color] of [[-2.9,coral],[2.9,green]]) {
    box(lab,x,1.57,1.36,1.2,.12,.59,cream);
    cyl(lab,x,1.68,1.36,.19,.23,.13,color,12);
    beam(lab,[x,1.56,1.75],[x*.67,1.56,1.91],.067,color);
    beam(lab,[x*.67,1.56,1.91],[0,1.56,1.91],.067,color);
  }
  cyl(lab,0,1.64,1.91,.20,.25,.17,amber,12);
  sign(lab,'ACTIVE LEARNING',0,2.14,2.32,3.48,.53,cream,slate);
  for(const x of [-1.47,1.47]) box(lab,x,1.76,2.24,.09,.68,.09,slate);
  block(lab, 0, -0.4,4.57,2.23);
}
