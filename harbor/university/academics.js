import * as THREE from 'three';
import { teachingPortico } from './teaching-portico.js';
import { addClockLantern } from './district-landmarks.js';
import {coatedSurface} from './building-finishes.js';
import {brickBox, masonry} from './academic-masonry.js';
import {addStudio} from './academic-workshop.js';
import {parkBicycle} from './parked-bicycle.js';

// The cupola, classroom and exhibition workshop form an illustrated
// campus, with each exhibit drawn from its corresponding university story.
function hipRoof(kit, group, x, y, z, width, depth, rise, color) {
  const w = width / 2, d = depth / 2, ridge = Math.max(0.05, w - d * .68);
  const vertices = [[-w,0,-d],[w,0,-d],[w,0,d],[-w,0,d],[-ridge,rise,0],[ridge,rise,0]];
  const positions=[], colors=[], indices=[];
  const patina=new THREE.Color(color);
  // Lay broad sheets between hip seams. A small value shift makes their
  // alignment visible at walking distance without drawing subpixel roof tiles.
  for (const [a,b,c,e] of [[3,2,5,4],[1,0,4,5],[0,3,4,4],[2,1,5,5]]) {
    const lanes=Math.max(2,Math.round((c===e?depth:width)/.73));
    for(let lane=0;lane<lanes;lane++) {
      const start=lane/lanes, end=(lane+1)/lanes, index=positions.length/3;
      const shade=.92+.026*((lane*7+a)%6);
      for(const [lo,hi,t] of [[a,b,start],[a,b,end],[e,c,end],[e,c,start]]) {
        for(let axis=0;axis<3;axis++) positions.push(THREE.MathUtils.lerp(vertices[lo][axis],vertices[hi][axis],t));
        colors.push(patina.r*shade,patina.g*shade,patina.b*shade);
      }
      indices.push(index,index+1,index+2);
      if(c!==e) indices.push(index,index+2,index+3);
    }
  }
  const shell = new THREE.BufferGeometry();
  shell.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  shell.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  shell.setIndex(indices); shell.computeVertexNormals();
  kit.solid(group,shell,'#ffffff',x,y,z);
  kit.box(group, x, y - .06, z, width, .14, depth, '#31574e');
  kit.beam(group, [x-ridge,y+rise,z], [x+ridge,y+rise,z], .07, '#92a48a');
  for(const side of [-1,1]) {
    for(const end of [-1,1]) kit.beam(group,[x+side*w,y+.02,z+end*d],[x+side*ridge,y+rise+.025,z],.040,'#7c9483');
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

function facade(left,bottom,right,top) {
  const shape=new THREE.Shape();
  shape.moveTo(left,bottom); shape.lineTo(right,bottom);
  shape.lineTo(right,top); shape.lineTo(left,top); shape.closePath();
  return shape;
}

function archTrim(kit,g,x,spring,radius,z) {
  const colors=['#dbba8f','#ead0a2','#e0c092'];
  for(let i=0;i<7;i++) {
    const a=Math.PI*i/7+.012, b=Math.PI*(i+1)/7-.012;
    const outer=radius+(i===3?.205:.145);
    const wedge=new THREE.Shape();
    const mid=(a+b)/2;
    wedge.moveTo(outer*Math.cos(a),outer*Math.sin(a));
    for(const [r,angle] of [[outer,mid],[outer,b],[radius,b],[radius,mid],[radius,a]]) {
      wedge.lineTo(r*Math.cos(angle),r*Math.sin(angle));
    }
    wedge.closePath();
    kit.solid(g,new THREE.ExtrudeGeometry(wedge,{depth:i===3?.13:.09,bevelEnabled:false}),
      colors[(i+1)%3],x,spring,z);
  }
}

function readingWindows(kit,g,arches) {
  const {box,cyl,beam}=kit, wall=facade(-7.10,.36,5.50,4.26);
  const low=1.16, spring=2.75, radius=.50;
  const bindings=['#8f604b','#78918b','#ad8b5e','#8a5443','#c5ad82','#556b68'];
  for (const [i,x] of arches.entries()) {
    const hole=new THREE.Path();
    hole.moveTo(x-radius,low); hole.lineTo(x+radius,low);
    hole.lineTo(x+radius,spring); hole.absarc(x,spring,radius,0,Math.PI,false);
    hole.closePath(); wall.holes.push(hole);
    // Beyond the sash, alternating bays look into timber stacks and lamp-lit desks.
    box(g,x,2.19,-.67,1.06,2.18,.07,i%2?'#59685b':'#52655f');
    if(i%2===0) {
      for(let row=0;row<2;row++) {
        const shelf=1.48+row*.65;
        box(g,x,shelf,-.44,.98,.075,.24,'#a58359');
        for(let j=0;j<4;j++) {
          const h=.25+((row+j+i)%3)*.073;
          box(g,x-.34+j*.195,shelf+.045+h/2,-.47,.13,h,.15,bindings[(j+i+row)%6]);
        }
      }
    } else {
      box(g,x,1.59,-.39,.97,.09,.43,'#a58359');
      box(g,x-.06,1.671,-.31,.35,.052,.18,'#ebd9ac');
      cyl(g,x+.23,1.81,-.44,.023,.029,.36,'#615847',8);
      cyl(g,x+.23,2.015,-.44,.11,.185,.135,'#ecce81',12);
    }
    // The stone surround stands proud of the wall. Recessing the mullions
    // leaves the reveals visible when the visitor walks past the reading room.
    for(const side of [-1,1]) {
      box(g,x+side*(radius+.067),(low+spring)/2,.072,.126,spring-low,.15,'#e6c699');
      box(g,x+side*(radius+.066),spring,.096,.21,.10,.20,'#f0d6a6');
    }
    archTrim(kit,g,x,spring,radius,.036);
    box(g,x,low-.073,.018,1.30,.14,.42,'#be9974');
    box(g,x,(low+spring)/2,-.12,.052,spring-low,.065,'#6f7970');
    box(g,x,spring,-.12,1.05,.063,.065,'#677a72');
    for (const a of [Math.PI/4,Math.PI/2,Math.PI*.75]) {
      beam(g,[x,spring,-.12],[x+Math.cos(a)*radius,spring+Math.sin(a)*radius,-.12],.021,'#a7aa92');
    }
  }
  masonry(g,new THREE.ExtrudeGeometry(wall,{depth:.37,bevelEnabled:false,curveSegments:8}),0,0,-.338,true);
}

function addLibrary(kit) {
  const {plot, box, cyl, beam, sign, block} = kit;
  const g = plot('library');
  const brick = '#b35f43', red = '#984e39', cream = '#f5ddb0', sand = '#c9a57d';
  const roof = '#457968', brass = '#e6ad55', ink = '#284c50', glass = '#478084';
  const lowerTerrace=kit.groundBox(g,-.4,.13,-.88,14.4,.26,7.15,'#bd9c78');
  kit.groundBox(g,-.4,.29,-1.13,14.1,.16,6.57,'#e8cea4');
  parkBicycle(kit,lowerTerrace,-5.50,2.42,.07,'#cc914c');
  brickBox(g,-.8,2.32,-2.57,12.60,3.92,3.72,true);
  for(const x of [-7.00,5.40]) brickBox(g,x,2.32,-.40,.20,3.92,.84,true);
  box(g,-.8,.69,-2.20,12.78,.68,4.55,sand);
  box(g,-.8,4.2,-2.18,12.94,.20,4.63,cream);
  box(g,-.8,4.04,-2.20,12.76,.09,4.51,sand);
  hipRoof(kit,g,-.87,4.40,-2.15,13.37,5.09,1.62,roof);
  const arches = [-5.92,-4.50,-3.08, .18,1.61,3.04];
  readingWindows(kit,g,arches);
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
    box(g,5.60,2.65,z,.05,1.60,.55,glass).material=coatedSurface(glass,'glass');
    box(g,5.64,2.85,z,.05,.09,.60,cream);
  }

  // The entry is a taller bay, with an octagonal lantern visible above the trees.
  const entry=-1.48;
  brickBox(g,entry,2.88,-.65,3.04,5.07,2.19,true);
  box(g,entry,5.37,-.64,3.30,.27,2.33,cream);
  cyl(g,entry,5.57,-.69,1.26,1.38,.22,'#899684',8).rotation.y=Math.PI/8;
  const drum=cyl(g,entry,6.15,-.69,1.14,1.14,1.15,cream,8);
  drum.rotation.y=Math.PI/8;
  for(let i=0;i<8;i++) {
    const angle=i*Math.PI/4, x=entry+Math.sin(angle)*1.06, z=-.69+Math.cos(angle)*1.06;
    const pane=box(g,x,6.15,z,.48,.78,.065,ink);
    pane.rotation.y=angle;
    const lintel=box(g,x,6.58,z,.60,.08,.12,sand);
    lintel.rotation.y=angle;
  }
  cyl(g,entry,6.78,-.69,1.36,1.44,.22,'#335f57',8).rotation.y=Math.PI/8;
  const cap=[[6.87,1.35],[7.06,1.26],[7.35,1.02],[7.60,.63],[7.76,.25]];
  for(let i=1;i<cap.length;i++) {
    const [y,r]=cap[i], [prevY,prevR]=cap[i-1];
    cyl(g,entry,(y+prevY)/2,-.69,r,prevR,y-prevY,roof,16);
    for(let side=0;side<8;side++) {
      const a=side*Math.PI/4;
      beam(g,[entry+Math.sin(a)*prevR,prevY,-.69+Math.cos(a)*prevR],
        [entry+Math.sin(a)*r,y,-.69+Math.cos(a)*r],.028,'#90a48d');
    }
  }
  cyl(g,entry,7.81,-.69,.13,.24,.13,brass,12);
  cyl(g,entry,8.06,-.69,.024,.055,.40,brass,8);
  archedFace(kit,g,entry,.40,.47,1.80,2.24,.17,cream);
  archedFace(kit,g,entry,.44,.656,1.42,2.07,.065,ink);
  for(const side of [-1,1]) {
    box(g,entry+side*.35,1.81,.736,.46,1.12,.035,'#486c67');
    box(g,entry+side*.35,.89,.736,.46,.40,.035,'#3f625a');
  }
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

function classrooms(kit,hall) {
  const {box}=kit, wall=facade(-6.53,.35,6.53,5.25);
  wall.holes.push(facade(-1.57,.56,1.57,4.96));
  for(const [i,x] of [-5.38,-3.52,3.52,5.38].entries()) {
    for(const [floor,y] of [1.82,4.04].entries()) {
      const w=1.39,h=1.45,low=y-h/2;
      wall.holes.push(facade(x-w/2,low,x+w/2,y+h/2));
      // A deep walnut sill and recessed transom cut a visible shadow into
      // each bay. The desks and board sit behind the sash at actual depth.
      box(hall,x,y,-1.19,w+.12,h+.12,.055,'#78877b');
      box(hall,x+.08,y+.04,-1.145,.91,.50,.045,i%2?'#59736a':'#516e66');
      box(hall,x,low+.27,-.85,1.25,.075,.41,'#bb986d');
      for(const side of [-1,1]) {
        box(hall,x+side*.36,low+.41,-.96,.35,.17,.07,'#916f53');
        box(hall,x+side*.36,low+.328,-.93,.29,.05,.17,'#ad8d64');
        box(hall,x+side*.72,y,-.28,.085,h+.12,.28,'#d7bc94');
      }
      box(hall,x,y-.76,-.19,1.60,.10,.44,'#d9c099');
      const transom=i%2?'#8ea9a2':'#839e9a';
      box(hall,x,y+.51,-.44,1.36,.39,.044,transom).material=coatedSurface(transom,'glass');
      box(hall,x,y+.29,-.41,1.38,.055,.07,'#726f5e');
      box(hall,x,y,-.41,.051,h,.07,'#6c6e60');
      if((i+floor)%3===1) box(hall,x,y+.36,-.56,1.35,.56,.045,'#dcbf8b');
      const shade=box(hall,x,y+.83,-.10,1.62,.11,.67,'#d9c5a5');
      shade.rotation.x=.09;
    }
  }
  masonry(hall,new THREE.ExtrudeGeometry(wall,{depth:.26,bevelEnabled:false}),0,0,-.50);
}

function stairTower(kit,hall) {
  const {box,beam,sign}=kit;
  const steel='#4f716b', rail='#a59373', tread='#cda77c';
  brickBox(hall,0,3.06,-1.13,3.55,5.44,.22);
  for(const side of [-1,1]) brickBox(hall,side*1.70,3.06,-.21,.24,5.44,1.67);
  // The flights fold back on themselves. Separate treads leave a sightline
  // through the open stairwell and read as a zigzag from across the plaza.
  for(const [floor,z] of [-.71,.07].entries()) {
    const side=floor? -1:1, start=-side*1.28, y0=.75+floor*1.79;
    for(let i=0;i<9;i++) {
      const x=start+side*i*.30, y=y0+i*.204;
      box(hall,x,y,z,.33,.084,.64,tread);
      if (i%2===0) box(hall,x,y+.24,z+.25,.030,.48,.04,steel);
    }
    beam(hall,[start,y0+.49,z+.25],[start+side*2.40,y0+2.12,z+.25],.035,rail);
    beam(hall,[start,y0-.11,z+.24],[start+side*2.40,y0+1.52,z+.24],.08,steel);
    beam(hall,[start,y0-.11,z-.24],[start+side*2.40,y0+1.52,z-.24],.065,steel);
  }
  box(hall,1.29,2.49,-.31,.53,.14,1.36,tread);
  // The crowning clerestory window leaves the upper stair visible below it.
  for(const x of [-1.50,-.75,0,.75,1.50]) box(hall,x,4.00,.62,.063,3.00,.09,steel);
  for(let i=0;i<4;i++) box(hall,-1.125+i*.75,5.24,.55,.68,.40,.07,i%2?'#87a79f':'#729791');
  box(hall,0,5.00,.62,3.12,.069,.09,steel);
  box(hall,0,5.68,-.22,3.94,.37,2.19,'#e4cfaa');
  box(hall,0,5.92,-.27,4.13,.15,2.42,'#3f655e');
  sign(hall,'教 学 楼',0,3.36,1.90,2.86,.44,'#fae5bb','#375a55');
  box(hall,0,3.36,1.80,3.08,.50,.16,steel);
}

function addTeaching(kit) {
  const { plot, box, beam, solid, block } = kit;
  const hall = plot('teaching');
  const cream = '#f3dbab', ink = '#294f50';
  const frame = '#ccab7e', slate = '#477266', glass = '#638f90';
  const peach = '#ef9864', mint = '#8bcabc';
  // A single classroom block. The projecting stairwell contains the front
  // door, with one piece of coursework displayed on either side of the steps.
  kit.groundBox(hall,0,.12,-.69,14.45,.24,7.02,'#c3aa87');
  kit.groundBox(hall,0,.29,-.74,14.06,.12,6.75,'#e5d0a7');
  brickBox(hall,0,2.80,-2.86,13.06,4.9,3.16);
  for(const x of [-6.43,6.43]) brickBox(hall,x,2.80,-.76,.20,4.9,1.03);
  box(hall,0,.57,-2.34,13.23,.44,4.27,frame);
  for (const y of [3.03,5.12]) {
    box(hall,0,y,-2.98,13.32,.16,3.14,cream);
    for(const x of [-4.10,4.10]) box(hall,x,y,-.80,5.12,.16,1.34,cream);
  }
  hipRoof(kit,hall,0,5.35,-2.34,13.85,4.81,1.12,slate);
  classrooms(kit,hall);
  for (const z of [-3.57,-1.56]) {
    for (const y of [1.82,4.04]) {
      box(hall,6.56,y,z,.09,1.52,1.38,cream);
      box(hall,6.62,y,z,.06,1.31,1.13,glass).material=coatedSurface(glass,'glass');
      box(hall,6.67,y+.15,z,.05,.10,1.13,frame);
    }
  }
  stairTower(kit,hall);
  addClockLantern(kit,hall);
  teachingPortico(kit,hall);
  for(const x of [-.86,.86]) box(hall,x,1.64,.82,.12,2.48,.16,cream);
  for(const x of [-.43,.43]) {
    box(hall,x,.74,.84,.78,.73,.09,ink);
    box(hall,x+.22,1.39,.90,.043,.33,.09,frame);
  }
  box(hall,0,1.61,.83,.065,2.42,.10,frame);
  box(hall,0,2.83,.83,1.85,.11,.16,cream);
  for (const x of [-1.42,1.42]) box(hall,x,1.78,1.46,.20,2.77,.21,cream);
  box(hall,0,3.21,1.08,3.44,.19,1.57,slate);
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

export function addAcademics(kit) {
  addLibrary(kit);
  addTeaching(kit);
  addStudio(kit);
}
