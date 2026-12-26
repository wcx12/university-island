import * as THREE from 'three';
import {brickBox} from './academic-masonry.js';
import {coatedSurface} from './building-finishes.js';

// One family of frames and stone reveals, with different floor plans. +Z is
// the exterior of each elevation. The front rooms are modelled in depth so
// their content changes with parallax from the path and the basketball court.
const stone='#decfb5', trim='#f2e5cd', pine='#254946', zinc='#536866';
const oak='#ac714a', brass='#d7a064', plaster='#d7ba91', ink='#344745';
const glass=new THREE.MeshStandardMaterial({color:'#78aaa9',roughness:.19,metalness:.35,
  transparent:true,opacity:.21,depthWrite:false});
function frame(g,x,y,z,a=0) {
  const group=new THREE.Group();
  group.position.set(x,y,z); group.rotation.y=a;
  g.add(group);
  return group;
}
function windowBank({box},g,x,y,z,w,h,n,clear=false) {
  const elev=frame(g,x,y,z);
  const step=w/n;
  box(elev,0,-h/2-.055,.03,w+.13,.11,.29,trim);
  box(elev,0,h/2+.052,.02,w+.09,.104,.23,stone);
  if (clear) {
    const pane=box(elev,0,0,0,w,h,.015,pine);
    pane.material=glass;
    pane.castShadow=pane.receiveShadow=false;
  } else {
    for (let i=0;i<n;i++) {
      const color=['#658786','#53777b','#608884','#73928d'][i%4];
      const left=-w/2+(i+.5)*step;
      box(elev,left,0,0,step,h,.042,color).material=coatedSurface(color,i%3===1?'window':'glass');
    }
  }
  for(let j=0;j<=n;j++) box(elev,-w/2+j*step,0,.038,.060,h,.078,pine);
  for(const v of [-h/2+.028,h*.23,h/2-.028]) box(elev,0,v,.055,w,.056,.071,pine);
}

function slab(kit,g,x,y,z,w,d,rim) {
  const {box}=kit;
  box(g,x,y,z,w,.21,d,stone);
  box(g,x,y+.14,z,w+.08,.085,d+.08,rim);
  box(g,x,y+.19,z,w-.23,.045,d-.23,'#87978c');
}

function lunchTable(kit,g,x,z,color) {
  const {box}=kit;
  box(g,x,.44,z,1.43,.082,.66,'#e0bd8b');
  box(g,x,.21,z,.19,.42,.42,zinc);
  for (const side of [-1,1]) for (const end of [-1,1]) {
    box(g,x+end*.43,.21,z+side*.49,.48,.43,.38,color);
    box(g,x+end*.43,.565,z+side*.66,.48,.34,.065,color);
  }
  box(g,x-.19,.552,z,.15,.17,.14,trim);
}
function pendant(kit,g,x,z,h) {
  kit.cyl(g,x,h-.25,z,.014,.014,.53,pine,6);
  kit.cyl(g,x,h-.56,z,.065,.224,.161,brass,10);
  kit.cyl(g,x,h-.653,z,.211,.21,.041,'#fff2ca',10);
}

// A dining room above the active serving line. The entrance lobby extends
// east, leaving the tray, both seats and Eleven's approach to their west.
export function diningHall(kit,g) {
  const {box,beam}=kit;
  brickBox(g,.97,1.46,-5.15,9.22,2.96,2.37);
  brickBox(g,4.60,1.46,-2.02,1.96,2.96,3.91);
  const stairs=frame(g,4.58,0,-.023);
  windowBank(kit,stairs,0,1.28,0,1.69,2.38,2);
  for (const side of [-1,1]) {
    box(stairs,side*.098,1.08,.123,.035,.48,.043,brass);
    box(stairs,side*.41,.395,.104,.78,.32,.038,pine);
  }
  for(let i=0;i<3;i++) box(stairs,0,2.64+i*.085,.012,1.76,.038,.17,pine);
  box(stairs,0,2.58,.27,2.03,.095,.78,zinc);
  for(let i=0;i<3;i++) box(g,4.64,.007,.77+i*.43,1.65,.022,.031,'#d7c6a8');
  for(let j=0;j<=4;j++) box(g,.97,-.007,.37+j*.98,9.94,.005,.019,'#bcaf98').castShadow=false;
  for(let i=0;i<=9;i++) box(g,-3.77+i*1.04,-.007,2.31,.017,.005,4.24,'#bcaf98').castShadow=false;
  // An open return lane beside the queue keeps the terrace walkable.
  for(const s of [-1,1]) {
    const x=1.92+s*.72;
    box(g,x,.004,1.97,.035,.014,3.32,'#a89273');
    for(const z of [1.05,1.95,2.85]) {
      box(g,x-s*.53,.004,z,.34,.013,.05,'#efe3bf').rotation.y=-s*.54;
    }
  }
  slab(kit,g,.97,2.98,-3.13,9.73,6.72,pine);
  const upper=frame(g,0,3.19,0);
  box(upper,.98,.055,-3.10,9.16,.11,6.18,'#a89271');
  brickBox(upper,.97,1.43,-6.14,9.22,2.88,.32,true);
  for(const side of [-1,1]) {
    const facing=frame(g,.97+side*4.61,0,-3.14,side*Math.PI/2);
    brickBox(facing,0,1.46,-.026,6.14,2.92,.106,true);
    windowBank(kit,facing,-.21,1.66,.064,4.57,1.26,5);
    for(const z of [-2.55,2.55]) box(facing,z,1.44,.10,.11,2.89,.14,stone);
    brickBox(facing,0,4.62,-.131,6.14,2.87,.26,true);
    windowBank(kit,facing,0,4.62,.058,5.11,1.67,5);
  }
  const back=frame(g,.97,0,-6.36,Math.PI);
  for (let i=0;i<3;i++) {
    const x=(i-1)*2.94;
    windowBank(kit,back,x,4.67,.066,2.32,1.49,2);
    windowBank(kit,back,x,1.76,.04,2.32,.95,3);
  }
  for (let i=0;i<3;i++) {
    const x=(i-1)*2.37;
    lunchTable(kit,upper,x,-1.27,i===1?'#ba603c':'#62816f');
    pendant(kit,upper,x,-1.25,2.74);
    box(upper,x,1.36,-3.54,2.32,2.70,.12,plaster);
    box(upper,x,1.61,-3.453,1.45,.57,.06,i%2?pine:'#ad7044');
  }
  brickBox(upper,0,.268,-.185,7.25,.536,.26,true);
  for(let i=0;i<=3;i++) brickBox(upper,-3.49+i*2.327,1.398,-.12,.29,2.80,.38,true);
  for(let i=0;i<3;i++) {
    const x=(i-1)*2.327;
    windowBank(kit,upper,x,1.538,-.109,2.055,1.82,2,true);
    box(upper,x,2.57,-.089,2.072,.164,.18,zinc);
  }
  brickBox(upper,4.58,1.398,-.55,1.98,2.80,.85,true);
  box(upper,4.58,1.42,-.08,1.65,2.55,.115,pine);
  for(let i=0;i<8;i++) box(upper,3.91+i*.19,1.44,.039,.074,2.42,.19,brass).rotation.y=.38;
  // Dining hall ridge lights and two separate extract housings behind them.
  slab(kit,g,.97,6.06,-3.13,9.86,6.88,'#46635e');
  box(g,.17,6.51,-2.30,5.32,.50,1.86,'#4b6662');
  windowBank(kit,g,.17,6.527,-1.339,5.01,.317,7);
  box(g,.17,6.85,-2.32,5.58,.155,2.07,pine).rotation.x=.065;
  for (const x of [3.58,4.56]) {
    box(g,x,6.45,-5,.80,.38,1.78,'#d6d0b8');
    for(let i=0;i<5;i++) box(g,x,6.65,-5.6+i*.30,.60,.043,.145,zinc);
    beam(g,[x,6.34,-3.98],[x,6.34,-3.56],.118,zinc);
  }
}

// North-light exercise studio over the reserved weight room. Its gently
// pitched roof and diagonal braces read from the far side of the court.
export function sportsPavilion(kit,group,gym) {
  const {box,beam}=kit;
  const {x,z,depth:d,width:w}=gym, front=z+d/2;
  const g=frame(group,x,0,front);
  brickBox(g,0,1.52,-4.185,w+.18,3.04,1.54,true);
  const back=frame(g,0,0,-4.985,Math.PI);
  windowBank(kit,back,0,1.66,.026,3.04,1.27,4);
  for(const side of [-1,1]) {
    const body=frame(g,side*w/2,0,-2.46,side*Math.PI/2);
    brickBox(body,-.02,.41,.032,4.89,.82,.152,true);
    windowBank(kit,body,0,1.61,.119,4.37,1.40,5);
    for (const off of [-2.39,0,2.32]) box(body,off,1.51,.13,.13,3.04,.16,pine);
  }
  slab(kit,g,0,2.67,-2.42,w+.58,5.54,pine);
  const upper=frame(g,0,2.88,0);
  brickBox(upper,0,1.061,-4.81,w+.02,2.14,.24,true);
  windowBank(kit,back,0,3.85,.034,3.35,1.45,4);
  for(const s of [-1,1]) {
    const side=frame(upper,s*w/2,0,-2.41,s*Math.PI/2);
    windowBank(kit,side,0,1.05,.012,4.67,1.82,5);
    for (const x of [-2.34,0,2.34]) box(side,x,1.09,.095,.134,2.19,.24,pine);
    for (const sign of [-1,1]) beam(side,[sign*2.28,1.99,.19],[0,.14,.19],.045,brass);
  }
  // Treadmill belts, uprights, grip bars and consoles through the glass.
  for(const u of [-1.09,0,1.09]) {
    box(upper,u,.167,-1.28,.77,.22,1.78,ink);
    box(upper,u,.22,-1.16,.63,.12,1.40,'#647a70');
    for(const s of [-1,1]) beam(upper,[u+.33*s,.14,-.61],[u+.33*s,1.08,-.91],.033,zinc);
    box(upper,u,1.15,-.91,.66,.26,.14,pine).rotation.x=-.37;
    box(upper,u,1.153,-.834,.44,.111,.02,'#d1b36d').rotation.x=-.37;
    box(upper,u,1.95,-1.63,.67,.084,.23,'#fff3ce');
  }
  windowBank(kit,upper,0,1.05,0,w-.08,1.81,4,true);
  for(const s of [-1,1]) {
    brickBox(upper,s*1.80,1.118,.012,.25,2.26,.29,true);
    beam(upper,[s*1.73,.02,.152],[s*.68,2.06,.152],.044,brass);
  }
  const roof=frame(upper,0,2.12,-2.45);
  roof.rotation.x=-.048;
  box(roof,0,0,0,4.46,.18,5.67,pine);
  box(roof,0,.10,0,4.28,.07,5.52,'#809790');
  for(let i=0;i<8;i++) box(roof,-1.98+i*.568,.16,0,.04,.069,5.53,zinc);
  box(roof,0,-.09,2.82,4.52,.077,.16,brass);
}

// A seminar wing behind the open discussion terrace. The front roof edge is
// kept behind the table, so the graph and the entire blackboard remain usable.
export function studentCenter(kit,g) {
  const {box,beam,cyl}=kit;
  const body=frame(g,-.10,0,-3.68), width=12.20;
  const back=frame(body,0,0,-4.11,Math.PI);
  brickBox(body,0,2.04,-2.19,width,4.09,3.82,true);
  // A recessed entry door sits beside the club bookshelves.
  box(body,5.40,1.66,.28,1.07,2.61,.148,pine);
  box(body,5.40,1.89,.365,.90,1.84,.053,'#738e87').material=coatedSurface('#738e87','glass');
  box(body,5.03,1.52,.419,.042,.34,.064,brass);
  for(const x of [-4.58,-1.52,1.52,4.58]) windowBank(kit,back,x,2.10,.06,2.29,2.00,3);
  for(const s of [-1,1]) {
    const side=frame(body,s*width/2,0,-2.17,s*Math.PI/2);
    windowBank(kit,side,0,2.06,.073,2.71,1.92,3);
    box(side,0,.29,.035,3.85,.59,.128,stone);
  }
  slab(kit,body,0,4.17,-1.61,12.81,5.47,pine);
  const upper=frame(body,0,4.38,0);
  brickBox(upper,.12,1.43,-3.94,11.09,2.88,.26);
  brickBox(upper,.12,.24,.02,11.24,.48,.47);
  for(const s of [-1,1]) {
    const side=frame(upper,.12+s*5.53,0,-1.89,s*Math.PI/2);
    brickBox(side,0,1.44,0,4.13,2.87,.26);
    windowBank(kit,side,0,1.52,.184,3.25,1.64,3);
  }
  for(let i=0;i<=4;i++) {
    const x=-5.41+i*2.765;
    brickBox(upper,x,1.38,.12,.34,2.77,.54);
    box(upper,x,2.64,.256,.60,.16,.41,stone);
    if (i===4) continue;
    const a=x+1.3825;
    windowBank(kit,upper,a,1.52,.099,2.49,1.95,3,true);
    windowBank(kit,back,-a,5.96,.11,2.08,1.57,3);
    box(upper,a,1.55,-2.116,2.78,2.67,.088,i===2?'#807958':plaster);
    box(upper,a,1.45,-2.04,1.86,1.01,.066,i===1?pine:'#c1a478');
    box(upper,a,.717,-.65,2.25,.103,.64,oak);
    for (const s of [-1,1]) {
      box(upper,a+s*.82,.37,-.62,.06,.75,.57,zinc);
      if(i%2===0) {
        box(upper,a+s*.46,.976,-.734,.64,.434,.089,ink);
        box(upper,a+s*.46,.976,-.68,.53,.322,.024,'#96bfc1');
      } else {
        const base=a+s*.45;
        for(let k=0;k<4;k++) box(upper,base+k*.105,.97,-.57,.094,.36+(k%3)*.038,.25,[oak,zinc,'#b79662',pine][k]);
      }
    }
    pendant(kit,upper,a,-.74,2.88);
  }
  // The geometry club's octahedron hangs in the recessed corner bay.
  const points=[[.44,0,0],[0,0,.34],[-.44,0,0],[0,0,-.34]];
  const sculpture=frame(upper,-1.30,1.52,-.82,.43);
  for(let i=0;i<4;i++) {
    for (const s of [-1,1]) beam(sculpture,[0,.61*s,0],points[i],.022,brass);
    beam(sculpture,points[i],points[(i+1)%4],.022,brass);
  }
  cyl(sculpture,0,.946,0,.012,.012,.67,pine,6);
  slab(kit,body,.12,7.21,-1.84,11.81,4.98,pine);
  box(body,.10,7.74,-1.98,6.92,.68,2.14,zinc);
  windowBank(kit,body,.10,7.77,-.884,6.78,.412,9);
  box(body,.1,8.18,-1.98,7.22,.16,2.39,'#b57042').rotation.x=.041;
  // The room's wire octahedron repeats at skyline scale above the club.
  const beacon=frame(body,.1,9.66,-1.98,.39);
  const ring=[[1.65,0,0],[0,0,1.65],[-1.65,0,0],[0,0,-1.65]];
  ring.forEach((point,i)=>{
    beam(beacon,point,ring[(i+1)%4],.082,brass);
    for(const side of [-1,1]) beam(beacon,[0,side*1.49,0],point,.09,'#dda044');
  });
  // Glass handrail, timber slat canopy and an exposed steel edge over the
  // shelf wing. Leave an open-air notch above the active diagram and seats.
  const ledge=frame(body,3.03,4.23,1.89);
  box(ledge,0,0,0,5.72,.199,2.62,pine);
  box(ledge,0,-.13,1.29,5.85,.16,.161,oak);
  for(let i=0;i<11;i++) box(ledge,-2.71+i*.537,.036,.10,.099,.17,2.28,'#62847c');
  for(const x of [-2.72,0,2.72]) {
    box(ledge,x,.531,1.198,.084,.97,.065,pine);
    box(ledge,x,.531,.042,.084,.97,.065,pine);
  }
  box(ledge,0,1.00,1.198,5.65,.079,.14,oak);
  box(ledge,0,.55,1.20,5.50,.837,.028,zinc).material=glass;
  for(const s of [-1,1]) {
    box(ledge,s*2.72,1,.535,.10,.08,1.35,oak);
    box(ledge,s*2.72,.55,.625,.028,.837,1.14,zinc).material=glass;
    for(let j=0;j<3;j++) box(ledge,s*2.34,.239,.46+j*.22,.38,.25,.12,'#648355');
  }
  for (const x of [.5,5.71]) {
    brickBox(g,x,2.29,-.78,.29,3.91,.28,true);
    box(g,x,.53,-.78,.39,.44,.40,stone);
    beam(g,[x,3.52,-.78],[x,4.12,-1.58],.053,zinc);
  }
  box(g,-2.85,4.065,-2.56,6.57,.21,.19,oak);
  for(let i=0;i<=6;i++) box(g,-5.87+i*.95,4.263,-2.69,.124,.143,.95,zinc);
}
