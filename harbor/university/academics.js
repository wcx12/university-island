import * as THREE from 'three';

// The cupola, classroom and exhibition workshop form an illustrated
// campus, with each exhibit drawn from its corresponding university story.
function hipRoof(kit, group, x, y, z, width, depth, rise, color) {
  const w = width / 2, d = depth / 2, ridge = Math.max(0.05, w - d * .68);
  const vertices = [-w,0,-d, w,0,-d, w,0,d, -w,0,d, -ridge,rise,0, ridge,rise,0];
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  shell.setIndex([3,2,5, 3,5,4, 1,0,4, 1,4,5, 0,3,4, 2,1,5]);
  const faces = shell.toNonIndexed();
  faces.computeVertexNormals();
  kit.solid(group, faces, color, x, y, z);
  kit.box(group, x, y - .06, z, width, .14, depth, '#31574e');
  kit.beam(group, [x-ridge,y+rise,z], [x+ridge,y+rise,z], .07, '#92a48a');
  for (let ridgeX = -ridge; ridgeX <= ridge + .01; ridgeX += .86) {
    kit.beam(group, [x+ridgeX,y+.025,z+d], [x+ridgeX,y+rise+.025,z], .026, '#739386');
  }
}

function archedFace(kit, group, x, y, z, width, spring, depth, color) {
  const radius = width / 2;
  const shape = new THREE.Shape();
  shape.moveTo(-radius, 0);
  shape.lineTo(radius, 0);
  shape.lineTo(radius, spring);
  shape.absarc(0, spring, radius, 0, Math.PI, false);
  shape.closePath();
  return kit.solid(group, new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled: false, curveSegments: 8,
  }), color, x, y, z);
}

function addLibrary(kit) {
  const {plot, box, cyl, beam, sign, block} = kit;
  const g = plot('library');
  const brick = '#b35f43', red = '#984e39', cream = '#f5ddb0', sand = '#c9a57d';
  const roof = '#457968', brass = '#e6ad55', ink = '#284c50', glass = '#478084';
  kit.groundBox(g,-.4,.13,-.88,14.4,.26,7.15,'#bd9c78');
  kit.groundBox(g,-.4,.29,-1.13,14.1,.16,6.57,'#e8cea4');
  box(g,-.8,2.32,-2.20,12.60,3.92,4.46,brick);
  box(g,-.8,.69,-2.20,12.78,.68,4.55,sand);
  box(g,-.8,4.2,-2.18,12.94,.20,4.63,cream);
  box(g,-.8,4.04,-2.20,12.76,.09,4.51,sand);
  hipRoof(kit,g,-.87,4.40,-2.15,13.37,5.09,1.62,roof);
  const arches = [-5.92,-4.50,-3.08, .18,1.61,3.04];
  for (const x of arches) {
    archedFace(kit,g,x,1.03,.035,1.18,1.72,.12,cream);
    archedFace(kit,g,x,1.18,.161,.89,1.55,.07,glass);
    box(g,x,2.11,.25,.078,1.91,.035,cream);
    box(g,x,2.73,.25,.91,.09,.035,cream);
    box(g,x,1.89,.25,.91,.07,.035,'#bad1b4');
    box(g,x,1.05,.16,1.29,.15,.34,sand);
  }
  // Deep-set right-end stacks behind a row of spines under the portico.
  const spineColors = [roof,red,'#daa554','#759b98','#5f6569',brick];
  box(g,5.34,1.74,-1.02,1.55,2.57,1.95,red);
  box(g,5.39,1.71,.05,1.37,2.15,.16,ink);
  for (let row=0;row<3;row++) {
    const base = .81 + row*.60;
    box(g,5.37,base,.19,1.41,.09,.30,sand);
    for (let j=0;j<6;j++) {
      const height=.29+((row+j)%3)*.08;
      box(g,4.84+j*.206,base+.05+height/2,.23,.15,height,.18,spineColors[(j+row)%6]);
    }
  }
  for (const x of [-6.91,-2.42,3.72]) {
    box(g,x,2.26,.075,.29,3.78,.27,red);
    for(const y of [1.05,2.03,3.03,3.84]) box(g,x,y,.23,.36,.12,.15,sand);
  }
  for (const z of [-3.85,-2.55,-1.25]) {
    box(g,5.53,2.61,z,.12,1.91,.78,cream);
    box(g,5.60,2.65,z,.05,1.60,.55,glass);
    box(g,5.64,2.85,z,.05,.09,.60,cream);
  }

  // The entry is a taller bay, with an octagonal lantern visible above the trees.
  const entry=-1.48;
  box(g,entry,2.88,-.65,3.04,5.07,2.19,red);
  box(g,entry,5.37,-.64,3.30,.27,2.33,cream);
  const drum=cyl(g,entry,6.02,-.69,1.14,1.14,1.10,cream,8);
  drum.rotation.y=Math.PI/8;
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4, x=entry+Math.sin(angle)*1.06, z=-.69+Math.cos(angle)*1.06;
    const pane=box(g,x,6.02,z,.34,.68,.065,glass);
    pane.rotation.y=angle;
  }
  cyl(g,entry,6.62,-.69,1.35,1.43,.21,'#325e54',8).rotation.y=Math.PI/8;
  cyl(g,entry,7.05,-.69,.30,1.37,.74,roof,8).rotation.y=Math.PI/8;
  cyl(g,entry,7.49,-.69,.12,.25,.19,brass,8);
  cyl(g,entry,7.74,-.69,.035,.06,.40,brass,8);
  archedFace(kit,g,entry,.40,.47,1.80,2.24,.17,cream);
  archedFace(kit,g,entry,.44,.656,1.42,2.07,.065,ink);
  box(g,entry,.98,.74,.045,1.13,.035,'#e4cda5');
  for(const x of [entry-.22,entry+.22]) box(g,x,1.27,.76,.05,.29,.07,brass);
  for(const x of [entry-1.07,entry+1.07]) {
    box(g,x,.58,1.24,.42,.40,.43,sand);
    cyl(g,x,1.79,1.24,.145,.19,2.04,cream,8);
    box(g,x,2.87,1.24,.42,.17,.42,sand);
  }
  hipRoof(kit,g,entry,3.01,.91,3.14,1.89,.48,roof);
  sign(g,'图 书 馆',entry,4.59,.474,2.48,.65,'#ffebbc',ink);
  for(const [y,z,w] of [[.12,2.57,3.87],[.23,2.18,3.56],[.35,1.85,3.35]]) {
    kit.groundBox(g,entry,y,z,w,.15,.67,sand);
  }
  // A pushcart and a book drop make the larger facade readable close up.
  box(g,3.05,.84,1.72,.88,1.12,.75,roof);
  box(g,3.05,1.46,1.72,.99,.13,.84,'#315c51');
  box(g,3.05,1.18,2.11,.64,.13,.04,ink);
  box(g,5.24,.58,1.67,1.56,.15,.75,'#875946');
  for(const x of [4.61,5.86]) {
    beam(g,[x,.58,1.34],[x,1.41,1.34],.05,ink);
    cyl(g,x,.41,1.66,.15,.15,.55,ink,10).rotation.x=Math.PI/2;
  }
  box(g,5.24,1.13,1.63,1.53,.10,.67,sand);
  for(let i=0;i<5;i++) box(g,4.75+i*.20,1.39,1.63,.15,.44-(i%3)*.055,.36,spineColors[i]);
  block(g,-.72,-1.85,6.44,2.49);
  block(g,entry,1.09,1.53,.73);
  block(g,4.32,1.68,1.82,.49);
}

function addTeaching(kit) {
  const { plot, box, cyl, beam, solid, sign, block } = kit;
  const hall = plot('teaching');
  const brick = '#b86952', cream = '#f3dbab', ink = '#294f50';
  const frame = '#ccab7e', slate = '#477266', glass = '#638f90';
  const peach = '#ef9864', mint = '#8bcabc';
  // A single classroom block. The projecting stairwell contains the front
  // door, with one piece of coursework displayed on either side of the steps.
  kit.groundBox(hall,0,.12,-.69,14.45,.24,7.02,'#c3aa87');
  kit.groundBox(hall,0,.29,-.74,14.06,.12,6.75,'#e5d0a7');
  box(hall,0,2.80,-2.34,13.06,4.9,4.20,brick);
  box(hall,0,.57,-2.34,13.23,.44,4.27,frame);
  for (const y of [3.03,5.12]) box(hall,0,y,-2.34,13.32,.16,4.42,cream);
  hipRoof(kit,hall,0,5.35,-2.34,13.85,4.81,1.12,slate);
  for (const x of [-5.40,-3.58,3.58,5.40]) {
    for (const y of [1.82,4.04]) {
      box(hall,x,y,-.21,1.40,1.54,.10,cream);
      box(hall,x,y,-.13,1.19,1.32,.08,glass);
      box(hall,x,y,-.067,.08,1.32,.07,frame);
      box(hall,x,y+.17,-.063,1.19,.10,.07,cream);
      box(hall,x,y-.75,-.1,1.54,.11,.34,frame);
    }
  }
  for (const z of [-3.57,-1.56]) {
    for (const y of [1.82,4.04]) {
      box(hall,6.56,y,z,.09,1.52,1.38,cream);
      box(hall,6.62,y,z,.06,1.31,1.13,glass);
      box(hall,6.67,y+.15,z,.05,.10,1.13,frame);
    }
  }
  box(hall,0,2.99,-.10,3.66,5.26,1.76,brick);
  hipRoof(kit,hall,0,5.71,-.10,4.02,2.16,.75,slate);
  box(hall,0,1.70,.81,1.96,2.70,.11,cream);
  box(hall,0,1.70,.89,1.63,2.45,.08,ink);
  for (const x of [-.42,.42]) box(hall,x,2.01,.947,.65,1.29,.07,glass);
  box(hall,0,1.61,.95,.069,2.20,.065,frame);
  for (const x of [-1.42,1.42]) box(hall,x,1.78,1.46,.20,2.77,.21,cream);
  box(hall,0,3.21,1.08,3.44,.19,1.57,slate);
  sign(hall,'教 学 楼',0,4.70,.80,2.83,.72,cream,ink);
  for (const [y,z,w] of [[.42,1.56,2.87],[.29,1.95,3.13],[.18,2.32,3.37]]) {
    kit.groundBox(hall,0,y,z,w,.16,.55,frame);
  }
  // A graph model and the two-moons chalk sketch sit in the same forecourt.
  box(hall,-4.58,.51,1.23,2.56,.33,1.48,frame);
  const nodes = [[-5.56,.84,1.51],[-5.08,1.86,1.01],[-4.62,2.76,.92],
    [-3.62,1.29,1.37],[-4.32,1.88,1.77],[-4.43,.82,1.16]];
  for (const [a,b] of [[0,1],[0,4],[0,5],[1,2],[1,5],[2,3],[2,4],[3,4],[3,5],[4,5]]) {
    beam(hall,nodes[a],nodes[b],.051,ink);
  }
  const bead = new THREE.IcosahedronGeometry(1,1);
  nodes.forEach((point,i) => solid(hall,bead,[peach,cream,'#efb951'][i%3],...point).scale.setScalar(.18));
  for (const x of [3.39,5.64]) box(hall,x,.90,1.03,.14,1.05,.26,frame);
  box(hall,4.51,1.78,1.05,2.91,1.63,.17,frame);
  box(hall,4.51,1.78,1.15,2.66,1.40,.06,ink);
  for (let i=0;i<=10;i++) {
    const a = i*Math.PI/10;
    for (const [x,y,color] of [[4.12+.65*Math.cos(a),1.70+.49*Math.sin(a),mint],
      [4.77-.65*Math.cos(a),1.88-.49*Math.sin(a),peach]]) {
      solid(hall,bead,color,x,y,1.21).scale.setScalar(.058);
    }
  }
  block(hall,0,-2.33,6.55,2.12);
  block(hall,0,.72,1.86,.89);
  block(hall,-4.58,1.24,1.32,.77);
  block(hall,4.52,1.06,1.48,.20);
}

function addStudio(kit) {
  const { plot, box, beam, solid, sign, block } = kit;
  const shop = plot('studio');
  const teal = '#426c69', dark = '#294c52', copper = '#b86948', cream = '#f4dfb0';
  const glaze = '#8cbbb4', floor = '#cfab83', mint = '#70d1bf', amber = '#f6a363';
  // An open-front workshop with a continuous sawtooth roof. Its rear canopy
  // leaves the workbench and the two paper displays visible from above.
  kit.groundBox(shop,0,.12,-1.0,14.92,.24,7.06,'#b99f80');
  kit.groundBox(shop,0,.31,-1.03,14.51,.15,6.73,cream);
  kit.groundBox(shop,0,.48,-1.24,14.01,.22,5.93,floor);
  box(shop,0,2.65,-3.98,14.01,4.26,.40,copper);
  for (const x of [-6.76,6.76]) {
    box(shop,x,2.65,-2.82,.43,4.26,2.53,copper);
    box(shop,x,2.74,-.10,.25,4.37,.26,dark);
    box(shop,x,.69,-.10,.51,.31,.50,teal);
  }
  box(shop,0,4.90,-.12,14.28,.31,.39,teal);
  box(shop,0,4.84,-4.01,14.28,.32,.47,teal);
  for (const x of [-4.72,0,4.72]) {
    const span = 4.64, rise = 1.58;
    const paneX = x + span/2;
    box(shop,paneX,5.67,-2.13,.16,rise,4.10,glaze);
    for (const z of [-3.98,-2.14,-.23]) box(shop,paneX,5.66,z,.20,rise+.10,.12,teal);
    const roof = box(shop,x,5.68,-2.15,Math.hypot(span,rise),.22,4.35,teal);
    roof.rotation.z = Math.atan2(rise,span);
    for (const z of [-3.53,-2.62,-1.71,-.80]) {
      beam(shop,[x-span/2,4.98,z],[paneX,6.57,z],.036,'#8fa499');
    }
    beam(shop,[x-span/2,4.93,-.03],[paneX,6.52,-.03],.085,cream);
    beam(shop,[paneX,4.94,-.03],[paneX,6.52,-.03],.072,cream);
  }
  box(shop,0,1.32,-.21,6.00,.25,2.09,teal);
  box(shop,0,1.50,-.21,6.11,.15,2.18,cream);
  for (const x of [-2.52,2.52]) box(shop,x,.87,-.20,.52,.66,1.60,teal);
  // The largest display belongs to the graduation project. Two observations
  // bracket the fused trajectory; their missing segments remain visible.
  box(shop,0,2.66,-.99,5.34,2.54,.22,dark);
  const bead = new THREE.IcosahedronGeometry(1,0);
  const line = [[-2.29,2.18],[-1.85,2.33],[-1.37,2.66],[-.93,2.92],[-.46,2.78],[0,2.43],
    [.47,2.45],[.95,2.88],[1.41,3.12],[1.87,2.96],[2.31,3.18]];
  for (const [lane,color] of [[-1,amber],[0,cream],[1,mint]]) {
    const trace = line.map(([x,y],i) => [x,y+lane*(.19+.052*Math.sin(i)),-.84]);
    for (let i=1;i<trace.length;i++) {
      if ((lane===1 && i===4) || (lane===-1 && i===8)) continue;
      beam(shop,trace[i-1],trace[i],lane===0?.029:.042,color);
    }
    if (lane!==0) trace.forEach((p,i) => {
      if (i%2===0) solid(shop,bead,color,...p).scale.setScalar(.07);
    });
  }
  // Photo proof sheet and a pair of rotated tissue images flank the workbench.
  for (const x of [-4.80,4.80]) {
    box(shop,x,.90,-.28,2.91,.66,1.63,copper);
    box(shop,x,1.30,-.28,3.03,.14,1.78,cream);
    box(shop,x,2.25,-.70,2.79,1.84,.22,teal);
  }
  for (const [x,sky] of [[-5.40,'#90bec0'],[-4.18,'#f1b776']]) {
    box(shop,x,2.33,-.55,1.09,1.38,.053,cream);
    box(shop,x,2.38,-.51,.89,1.10,.05,sky);
    box(shop,x,2.20,-.469,.61,.38,.045,copper);
    const awning=box(shop,x,2.43,-.458,.76,.15,.06,teal);
    awning.rotation.z=.09;
    box(shop,x-.10,2.16,-.432,.12,.27,.035,dark);
  }
  const disk = new THREE.CircleGeometry(1,12);
  for (const [x,angle] of [[4.21,0],[5.39,.44]]) {
    box(shop,x,2.33,-.55,1.05,1.36,.055,cream);
    box(shop,x,2.33,-.50,.86,1.16,.05,'#edcad1');
    const slide = new THREE.Group(); slide.position.set(x,2.33,-.455);
    slide.rotation.z=angle; shop.add(slide);
    for (const [dx,dy,r] of [[-.14,.28,.13],[.15,.14,.14],[-.17,-.05,.17],[.13,-.25,.16]]) {
      solid(slide,disk,'#bf879e',dx,dy,.003).scale.set(r*1.19,r,1);
      solid(slide,disk,'#855a7c',dx-.018,dy+.023,.011).scale.setScalar(r*.41);
    }
  }
  box(shop,0,4.92,.12,4.80,.89,.21,dark);
  sign(shop,'研 究 工 作 室',0,4.93,.238,4.54,.72,cream,dark);
  for (const x of [-5.91,5.91]) {
    beam(shop,[x,4.79,-.03],[x+Math.sign(x)*.80,3.95,-.03],.082,teal);
  }
  block(shop,0,-1.83,7.02,2.42);
  block(shop,0,.63,3.05,.27);
}

export function addAcademics(kit) {
  addLibrary(kit);
  addTeaching(kit);
  addStudio(kit);
}
