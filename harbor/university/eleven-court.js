import * as THREE from 'three';
import {sportsPavilion} from './social-buildings.js';
import {athleticSurface,coatedSurface} from './building-finishes.js';

const floor = -.009;
const basket = {x:0, y:3.05, z:-3.73};
const gym = {x:-8.25, z:-2.2, width:3.72, depth:3.30};
const palette = {
  jade:'#588478', surround:'#36685d', key:'#ba7858', marking:'#f3e0ba',
  steel:'#395656', warmSteel:'#7b8980', orange:'#cb552c', ivory:'#ede1c6',
  copper:'#b77951', dark:'#34484c', rubber:'#475355', gym:'#a3b5a0',
};

// Only the structure, equipment and stanchion occupy space. The open front
// and the empty side of the weight room remain available to the walker.
export const courtFixtures = [
  {x:0,z:-5.00,halfX:.33,halfZ:.42},
  {x:gym.x,z:-4.65,halfX:1.96,halfZ:.86},
  {x:0,z:-5.49,halfX:5.15,halfZ:.10},
  ...[-1,1].map(side=>({x:gym.x+side*gym.width/2,z:gym.z,halfX:.085,halfZ:gym.depth/2})),
  {x:gym.x-.81,z:-.68,halfX:.82,halfZ:.34},
  {x:gym.x+.72,z:-2.23,halfX:.32,halfZ:.77},
];

function paintCourt(kit, group) {
  const {box,mesh} = kit;
  const ink = palette.marking, base = floor+.006;
  function strip(x,z,w,d,color=ink,y=base) {
    const m=box(group,x,y-.003,z,w,.006,d,color);
    m.castShadow=false;
    if(color===palette.jade || color===palette.key) m.material=athleticSurface(color);
  }
  function arc(x,z,r,a,length,segments=40) {
    const geo=new THREE.RingGeometry(r-.025,r+.025,segments,1,a,length);
    geo.rotateX(-Math.PI/2);
    const m=mesh(group,geo,ink,x,base+.001,z);
    m.castShadow=false;
  }
  box(group,0,floor-.075,.04,10.48,.15,10.46,palette.surround);
  strip(0,.075,9.68,9.43,palette.jade,floor+.003);
  const back=-4.64, front=4.79, side=4.84, freeThrow=-1.19, lane=1.26;
  strip(0,(back+freeThrow)/2,lane*2,freeThrow-back,palette.key,floor+.004);
  for (const z of [back,front]) strip(0,z,side*2+.05,.05);
  for (const x of [-side,side]) strip(x,(back+front)/2,.05,front-back);
  for (const s of [-1,1]) {
    strip(s*lane,(back+freeThrow)/2,.05,freeThrow-back);
    for (const z of [-3.8,-3.25,-2.57,-2.12]) strip(s*(lane+.12),z,.23,.048);
    strip(s*4.28,(back+basket.z)/2,.05,basket.z-back);
  }
  strip(0,freeThrow,lane*2,.05);
  arc(0,freeThrow,lane,Math.PI,Math.PI); // Free-throw line, playing side.
  for(let i=0;i<6;i++) arc(0,freeThrow,lane,Math.PI*(i+.14)/6,Math.PI*.60/6,8);
  arc(0,basket.z,4.28,Math.PI,Math.PI,64);
  arc(0,basket.z,.68,Math.PI,Math.PI,24);
  arc(0,front,1.26,0,Math.PI);
}

function buildBasket(kit, group) {
  const {box,beam,mesh}=kit;
  const {x,y,z}=basket, rim=.31, panelZ=z-.40;
  box(group,0,.065,-5,.60,.13,.72,palette.steel);
  box(group,0,1.42,-5,.17,2.76,.18,palette.steel);
  box(group,0,.81,-4.99,.34,1.30,.33,palette.jade);
  for (const h of [.41,1.20]) box(group,0,h,-4.99,.353,.041,.342,palette.surround);
  for (const side of [-1,1]) {
    beam(group,[0,2.29,-5],[side*.50,3.15,panelZ-.08],.046,palette.steel);
    beam(group,[0,2.76,-5],[side*.50,3.61,panelZ-.08],.040,palette.warmSteel);
  }
  box(group,0,3.40,panelZ,1.84,1.07,.105,palette.steel);
  box(group,0,3.40,panelZ+.054,1.73,.96,.04,'#c4d4c6').material=coatedSurface('#c4d4c6','glass');
  const targetZ=panelZ+.082;
  for(const s of [-1,1]) box(group,s*.295,3.257,targetZ,.044,.42,.018,palette.orange);
  for(const h of [3.05,3.465]) box(group,0,h,targetZ,.63,.045,.018,palette.orange);
  box(group,0,2.91,panelZ+.08,1.82,.086,.065,palette.surround);
  box(group,0,y,panelZ+.14,.18,.095,.19,palette.orange);
  function ring(radius, tube, height, color) {
    const geo=new THREE.TorusGeometry(radius,tube,6,28);
    geo.rotateX(Math.PI/2);
    mesh(group,geo,color,x,height,z);
  }
  ring(rim,.029,y,palette.orange);
  ring(.177,.010,y-.365,palette.ivory);
  const count=12;
  for (let i=0;i<count;i++) {
    const a=2*Math.PI*i/count;
    const point=(angle,r,h)=>[x+r*Math.cos(angle),y-h,z+r*Math.sin(angle)];
    const knot=point(a+Math.PI/count,.229,.162);
    beam(group,point(a,rim-.012,.012),knot,.009,palette.ivory);
    beam(group,point(a+2*Math.PI/count,rim-.012,.012),knot,.009,palette.ivory);
    beam(group,knot,point(a,.177,.365),.009,palette.ivory);
    beam(group,knot,point(a+2*Math.PI/count,.177,.365),.009,palette.ivory);
  }
}

function backstop(kit,g) {
  const {box,cyl}=kit;
  const net='#597f74', post='#315f53', rear=-5.49;
  // Leave the two long sidelines open. The light masts use the corner
  // uprights of the ball screen so the walkway stays clear.
  for(let i=0;i<5;i++) {
    const x=(i-2)*2.54, lamp=i===0 || i===4;
    const h=lamp?4.52:2.86;
    cyl(g,x,h/2,rear,.055,.076,h,post,8);
    cyl(g,x,.18,rear,.12,.16,.36,'#aaa990',8);
    if(!lamp) continue;
    box(g,x,h,rear,.91,.09,.095,post);
    for(const dir of [-1,1]) {
      const head=new THREE.Group();
      head.position.set(x+dir*.229,h+.18,rear);
      head.rotation.x=.45;
      g.add(head);
      box(head,0,0,0,.425,.32,.112,palette.steel);
      box(head,0,0,.063,.37,.278,.044,'#e4e4ca');
      for(let j=-1;j<=1;j++) box(head,0,j*.087,.090,.32,.054,.014,'#fff3cf');
    }
  }
  for(let i=0;i<=15;i++) box(g,0,.12+i*.18,rear,10.16,i===15?.052:.012,.013,net);
  for(let i=0;i<56;i++) box(g,-5.08+i*.1814,1.47,rear,.012,2.72,.012,net);
}

function weightRoom(kit, group, lang) {
  const {box,cyl,beam,sign}=kit;
  const {x,z,width:w,depth:d}=gym, front=z+d/2, rear=z-d/2;
  const wood='#aa815d', wall='#dac7a3', glass='#739796';
  box(group,x,-.006,z,w+.30,.12,d+.36,'#afa58b');
  box(group,x,.062,z,w,.038,d,palette.rubber);
  box(group,x,1.29,rear,w,2.53,.16,wall);
  for(const side of [-1,1]) {
    const sx=x+side*w/2;
    box(group,sx,.40,z,.15,.77,d,palette.gym);
    box(group,sx,1.68,z-.84,.15,1.85,d-1.68,wall);
    box(group,sx,1.63,front-.15,.13,1.72,.14,palette.steel);
    box(group,sx,1.61,z+.79,.12,.092,1.61,palette.gym);
    box(group,sx,2.32,z,.14,.12,d,palette.steel);
  }
  sportsPavilion(kit,group,gym);
  box(group,x,2.549,front-.02,w+.26,.104,.19,palette.steel);
  for(const s of [-1,1]) box(group,x+s*.76,2.69,front+.36,.083,.12,.20,palette.steel);
  box(group,x,2.73,front+.441,2.04,.408,.09,wood);
  sign(group,lang==='zh'?'健身房':'Weight room',x,2.73,front+.498,1.90,.34,'#34544f','#ffedc9');
  for(const side of [-1,1]) {
    box(group,x+side*.87,1.77,rear+.1,1.45,.78,.091,palette.steel);
    box(group,x+side*.87,1.77,rear+.156,1.33,.65,.031,glass);
    box(group,x+side*.87,1.77,rear+.18,.046,.66,.020,wall);
  }
  // Open dumbbell rack just inside the front. The hexagonal heads read even
  // from above while their contrasting handles are clear at eye level.
  const rx=x-.81, rz=front-.13;
  for(const sx of [rx-.69,rx+.69]) {
    beam(group,[sx,.13,rz+.19],[sx,.83,rz-.12],.050,palette.steel);
    box(group,sx,.105,rz,.16,.10,.49,palette.steel);
  }
  for(const [h,off] of [[.46,.065],[.78,-.082]]) {
    box(group,rx,h,rz+off,1.52,.062,.24,palette.steel);
    for(let i=0;i<3;i++) {
      const cx=rx+(i-1)*.48, cy=h+.127;
      beam(group,[cx-.19,cy,rz+off],[cx+.19,cy,rz+off],.030,'#b8bcab');
      for(const s of [-1,1]) {
        const head=cyl(group,cx+s*.145,cy,rz+off,.104,.104,.095,palette.dark,6);
        head.rotation.z=Math.PI/2;
      }
    }
  }
  const bx=x+.72, bz=z-.03;
  for(const offset of [-.49,.45]) {
    box(group,bx,.28,bz+offset,.14,.42,.11,palette.steel);
    box(group,bx,.105,bz+offset,.58,.085,.13,palette.dark);
  }
  box(group,bx,.495,bz+.31,.50,.11,.48,palette.dark);
  box(group,bx,.53,bz-.33,.52,.13,.78,palette.jade).rotation.x=.16;
  for(const s of [-1,1]) {
    box(group,bx+s*.30,.77,bz-.58,.070,1.31,.08,palette.steel);
  }
  beam(group,[bx-.69,1.34,bz-.58],[bx+.69,1.34,bz-.58],.034,'#a7aba4');
  for(const s of [-1,1]) {
    const plate=cyl(group,bx+s*.49,1.34,bz-.58,.174,.174,.10,palette.copper,12);
    plate.rotation.z=Math.PI/2;
  }
}

export function addElevenCourt(kit, group, lang) {
  paintCourt(kit,group);
  buildBasket(kit,group);
  backstop(kit,group);
  weightRoom(kit,group,lang);
  return new THREE.Vector3(basket.x,basket.y,basket.z);
}
