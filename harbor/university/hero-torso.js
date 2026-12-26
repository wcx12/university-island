import {inkSurface} from './ink.js';
import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { portraitSurface } from './hero-complexion.js';
import { createSatchel } from './hero-satchel.js';

// Pattern pieces share a waist origin. X points forward and -Z is the
// student's left. Each station measures height, front, back and half width.
const pattern=[
  [-.030,.127,.131,.177],[.035,.137,.136,.187],[.070,.144,.141,.196],
  [.110,.150,.147,.201],[.139,.163,.157,.215],[.205,.154,.147,.206],
  [.280,.157,.149,.207],[.366,.170,.154,.223],[.438,.178,.161,.239],
  [.496,.171,.154,.246],[.524,.164,.146,.248],[.55,.155,.14,.241],
  [.582,.144,.136,.217],[.608,.128,.124,.172],[.638,.110,.111,.128],
];
const navy=0x252b46,rib=0x20243b,ink=0x10142a,edge=0x39405f;
const gold=0xdca54d,ivory=0xffefcd,jersey=0xfff7e8;
const bottom=.038,waist=.107;
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const {lerp:mix,smoothstep:smooth,clamp}=THREE.MathUtils;
const tau=Math.PI*2;
export const portraitLean=.026;
let template;

function size(y) {
  let r=1;
  while (r<pattern.length-1 && y>pattern[r][0]) r++;
  const a=pattern[r-1],b=pattern[r],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  return a.slice(1).map((x,i)=>mix(x,b[i+1],t));
}

function shell(y,a,ease=0) {
  const [depth,back,width]=size(y);
  const c=Math.cos(a),s=Math.sin(a),side=Math.abs(s);
  const crease=(center,span)=>Math.exp(-(((y-center)/span)**2));
  // The gathered wool drapes from the armholes. Creases from the elastic
  // welt meet it at an angle rather than forming horizontal rings.
  const pleats=(.006*Math.sin(21*a+11*y)+.003*Math.cos(36*a-19*y))
    *crease(.135,.093)*smooth(y,waist,.139);
  const fullness=pleats+smooth(y,waist,.132)*(
      .012*side*crease(.104+.070*side+.024*s,.019)
      -.008*side*crease(.135+.063*side+.020*s,.017)
      +Math.max(0,c)*side*(.017*crease(.194+.084*s,.041)-.010*crease(.234+.084*s,.035))
      -.010*side*crease(.330+.094*side,.042)
      +Math.max(0,-c)*(.010*crease(.268+.084*s,.043)-.007*crease(.229+.081*s,.020)
        +.006*crease(.396-.067*s,.042))
      +.008*side*crease(.38-.11*c+.032*s,.024));
  const slope=.013*side**2*smooth(y,.42,.54);
  return v(Math.sign(c)*Math.abs(c)**.87*((c>0?depth:back)+fullness+ease),
    y-slope,Math.sign(s)*side**.92*(width+fullness+ease));
}

function opening(y) {
  const t=clamp((y-bottom)/.511,0,1);
  return .071-.023*Math.sin(Math.PI*t)-.013*t;
}
function azimuth(y,z) {
  return Math.sign(z)*Math.asin(Math.min(.998,Math.abs(z)/size(y)[2])**(1/.92));
}
function front(y,z,raise=0) {return shell(y,azimuth(y,z),raise);}
function wrap(y,u,raise=0) {
  const gap=azimuth(y,opening(y));
  return shell(y,mix(gap,tau-gap,u),raise);
}
function grid(rows,cols,at) {
  const pts=[],idx=[];
  for(let r=0;r<=rows;r++)for(let c=0;c<=cols;c++) {
    pts.push(...at(r/rows,c/cols).toArray());
    if(r<rows && c<cols) {
      const a=r*(cols+1)+c;
      idx.push(a,a+cols+1,a+1,a+1,a+cols+1,a+cols+2);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(pts,3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

// Chenille letter, outlined in embroidery. Subdivide each face before
// wrapping it across the left breast so wide bars never dip into the cloth.
function letter(border,rise) {
  const half=[[-55,41],[-20,41],[-20,30],[-27,29],[-17,-12],[-8,29],[0,29]];
  const base=[[-6,-41],[-29,-41],[-47,29],[-55,30]];
  const reflect=([x,y])=>[-x,y];
  const ring=[...half,...half.slice(0,-1).reverse().map(reflect),
    ...base.slice().reverse().map(reflect),[0,-13],...base].map(p=>new THREE.Vector2(...p));
  // Offset the outline along the corner bisectors, so the inside V and
  // the two angled outer strokes carry the same width of stitching.
  const outline=ring.map((p,i)=>{
    const a=p.clone().sub(ring.at(i-1)).normalize();
    const b=ring[(i+1)%ring.length].clone().sub(p).normalize();
    return p.clone().addScaledVector(new THREE.Vector2(-a.y-b.y,a.x+b.x),border/(1+a.dot(b)));
  });
  const positions=[];
  function split(a,b,c,n) {
    if(n) {
      const ab=a.clone().lerp(b,.5),bc=b.clone().lerp(c,.5),ca=c.clone().lerp(a,.5);
      split(a,ab,ca,n-1);split(ab,b,bc,n-1);split(ca,bc,c,n-1);split(ab,bc,ca,n-1);
    } else for(const p of [a,b,c]){
      const y=.426+p.y*.001,z=-.143-p.x*.001;
      positions.push(...front(y,z,rise).toArray());
    }
  }
  for(const [a,b,c] of THREE.ShapeUtils.triangulateShape(outline,[]))split(outline[a],outline[b],outline[c],2);
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));g.computeVertexNormals();
  return g;
}

function buildJacket(){
  const fabric=new THREE.Group(),metal=new THREE.Group(),leather=new THREE.Group();
  const mats=new Map();
  function add(shade,geometry,group=fabric) {
    const key=shade+'-'+group.id;
    const shiny=group===metal;
    if(!mats.has(key))mats.set(key,new THREE.MeshStandardMaterial({
      color:shade,roughness:shiny?.31:group===leather?.68:.92,metalness:shiny?.42:0,
      side:THREE.DoubleSide,
    }));
    const mesh=new THREE.Mesh(geometry,mats.get(key));
    mesh.castShadow=mesh.receiveShadow=true;
    group.add(mesh);
    return mesh;
  }
  function stroke(color,steps,at,radius,group=fabric) {
    const points=Array.from({length:steps+1},(_,i)=>at(i/steps));
    const path=new THREE.CatmullRomCurve3(points);
    return add(color,new THREE.TubeGeometry(path,steps,radius,5,false),group);
  }
  // Draped cotton jersey. Let the front bunch against the waistband under
  // the open placket while the sleeves tuck inside the wool armholes.
  const neckHeight=a=>.626-.069*Math.max(0,Math.cos(a))**1.65;
  function shirt(y,a) {
    const s=Math.sin(a),c=Math.cos(a);
    const wrinkle=Math.exp(-(((y-.157-.112*s)/.096)**2));
    const wave=.006*wrinkle*Math.sin(63*y-12*s)
      +.003*Math.exp(-(((y-.33)/.15)**2))*Math.sin(16*s-5*y+.4);
    const p=shell(y,a,-.018+wave+.015*(1-smooth(y,.015,.104)));
    const fit=smooth(y,.41,neckHeight(a)-.008-.049*(1-Math.max(0,c)**3));
    p.x=mix(p.x,.009+(.094+.016*Math.max(0,c))*c,fit);
    p.z=mix(p.z,.11*s,fit);
    return p;
  }
  add(jersey,grid(24,42,(t,u)=>{
    const a=tau*(u-.5);
    return shirt(mix(.019+.005*Math.sin(3*a)+.055*(1-smooth(Math.cos(a),.66,.94)),neckHeight(a)-.007,t),a);
  }));
  add(0xe9dbbf,grid(4,96,(t,u)=>{
    const a=tau*(u-.5);
    const p=shirt(neckHeight(a)-.007,a).lerp(v(.004+.092*Math.cos(a),neckHeight(a)+.02,.098*Math.sin(a)),t);
    p.y+=.003*Math.sin(Math.PI*t)*(1+.27*Math.cos(48*a));
    return p;
  }));
  const neck=new THREE.Mesh(grid(32,68,(t,u)=>{
    const a=tau*(u-.5),c=Math.cos(a),s=Math.sin(a);
    const base=(1-t)**3,jaw=smooth(t,.32,.95);
    // Fit the neck inside the pivot, including a deep nod to check the watch.
    // The neck blends into the skull below the occiput instead of forming a
    // level tube that sticks through the hair as the chin travels forward.
    const y=mix(neckHeight(a)+.014,.793-.061*Math.max(-c,0),t);
    const axis=.004+.004*Math.sin(t*Math.PI)+.003*jaw;
    const rx=c>0?.060+.035*base-.009*jaw:.065+.030*base-.022*jaw;
    const rz=.065+.032*base-.006*jaw;
    const tendon=Math.acos(c)-.35-1.62*t;
    const muscle=Math.sin(Math.PI*t)*(.0049*Math.exp(-(tendon**2)/.063)
      +.0041*Math.exp(-(((t-.44)/.106)**2))*Math.max(0,c)**12);
    return v(axis+(rx+muscle)*c,y,(rz+muscle)*s);
  }),portraitSurface());
  neck.name='Hero neck';
  neck.castShadow=true;
  neck.material.color.setHex(0xf9bf99);
  const skin=neck.geometry.attributes.position;
  const underChin=new THREE.Float32BufferAttribute(new Float32Array(3*skin.count),3);
  // The sternomastoid runs from behind the ear towards the collarbone.
  // Anchor the lean at the collar and carry it through the entire jaw joint.
  const tilt=skin.clone();
  for(let i=0;i<skin.count;i++) {
    const x=skin.getX(i),y=skin.getY(i),z=skin.getZ(i);
    const line=.662-.23*(x-.05)+.88*Math.abs(z)-.48*z;
    const cast=.93*smooth(y,line-.005,line+.005)+.32*smooth(y,.644,.71);
    const hollow=Math.abs(z)-.016-.48*(y-.59);
    const tendon=Math.exp(-((hollow/.009)**2))*smooth(x,0,.048);
    const shade=Math.min(1,cast+.31*tendon+.17*(1-smooth(y,.573,.594)));
    underChin.setXYZ(i,1-.59*shade,1-.68*shade,1-.72*shade);
    tilt.setZ(i,z+portraitLean*smooth(y,.59,.72));
  }
  neck.geometry.setAttribute('color',underChin);
  neck.geometry.morphAttributes.position=[tilt];
  neck.updateMorphTargets();

  // Ribbed waistband; the stripes use the exact same curved cut as the
  // underlying elastic, including its raised, rolled edges.
  function waistband(y,u,lift=0) {
    const puff=.0025*Math.sin(Math.PI*(y-bottom)/(waist-bottom));
    return wrap(y,u,puff+lift+.00065*Math.cos(u*tau*79));
  }
  add(rib,grid(5,158,(t,u)=>waistband(mix(bottom,waist,t),u)));
  for(const [y,c] of [[.058,gold],[.077,ivory]]) {
    add(c,grid(1,158,(t,u)=>waistband(y+.007*t,u,.0012)));
  }
  stroke(ink,58,u=>wrap(waist-.001,u,.0018),.0021);
  stroke(edge,58,u=>wrap(bottom+.003,u,.0015),.0015);
  add(ink,grid(1,56,(t,u)=>wrap(bottom,u,-.016*t)));

  const collarBase=new THREE.CatmullRomCurve3([
    v(.135,.544,.057),v(.107,.564,.094),v(.077,.586,.116),v(.012,.605,.118),
    v(-.054,.616,.102),v(-.097,.621,.065),v(-.111,.625,0),
  ]);
  const collarLip=new THREE.CatmullRomCurve3([
    v(.128,.597,.055),v(.112,.621,.093),v(.080,.638,.110),v(.016,.659,.120),
    v(-.053,.674,.103),v(-.097,.680,.067),v(-.111,.683,0),
  ]);
  function along(curve,u) {
    const p=curve.getPoint(1-Math.abs(2*u-1));
    if(u>.5)p.z*=-1;
    return p;
  }
  function knit(t,u,raise=0) {
    const p=along(collarBase,u).lerp(along(collarLip,u),t);
    const bump=(.004+.00055*Math.cos(56*tau*u))*Math.sin(Math.PI*t)+raise;
    const out=1+bump/Math.hypot(p.x,p.z);
    p.x*=out;p.z*=out;return p;
  }
  function shoulder(t,u) {
    const rim=along(collarBase,u);
    const y=mix(.48,.584+.052*Math.sin(Math.PI*u),t);
    return wrap(y,u).lerp(rim,t*t*t);
  }
  // The horizontal loop stays continuous through the spine. This matters
  // most in follow view, where the back catches the entire rim light.
  add(navy,grid(35,64,(t,u)=>wrap(mix(waist-.003,.48,t),u)));
  add(navy,grid(14,64,shoulder));
  add(rib,grid(6,112,(t,u)=>knit(t,u)));
  add(ink,grid(3,60,(t,u)=>knit(t,u,-.007)));
  add(edge,grid(1,60,(t,u)=>knit(1,u,-.007*t)));
  for(const [start,color] of [[.30,ivory],[.61,gold]]) {
    add(color,grid(1,112,(t,u)=>knit(start+.13*t,u,.0015)));
  }
  stroke(edge,60,u=>knit(1,u),.0017);
  stroke(ink,60,u=>knit(0,u),.0021);
  add(ink,grid(1,48,(t,u)=>{
    const p=along(collarBase,u);
    const tuck=t*smooth(Math.min(u,1-u),0,.07);
    p.x*=1-.5*tuck;p.z*=1-.41*tuck;p.y-=.02*tuck;
    return p;
  }));
  for(const s of [-1,1]) {
    const side=s===1?0:1;
    const spread=u=>s===1?u:1-u;
    add(ink,grid(6,1,(t,u)=>knit(t,side,-.007*u)));
    for(const [start,end] of [[.145,.102],[.325,.40]]){
      stroke(edge,14,t=>shoulder(t,spread(mix(start,end,t))),.00165);
    }
    function placket(t,u,raise=0) {
      const y=mix(bottom,.48,Math.min(1,t/.85));
      const f=clamp((t-.85)/.15,0,1);
      const p=front(y,s*(opening(y)+.035*u),.004+raise);
      if(t<=.85)return p;
      const q=shoulder(f,spread(.027*u));
      return q.add(v(.004+raise,0,s*.002*u));
    }
    // An unfastened placket has a folded edge and an actual underside.
    add(ink,grid(28,2,(t,u)=>placket(t,0,.001).add(v(-.029*u,0,0))));
    add(rib,grid(28,3,(t,u)=>placket(t,u,.001*Math.sin(Math.PI*u))));
    stroke(edge,28,t=>placket(t,.05,.001),.00145);
    stroke(edge,28,t=>placket(t,.955,.001),.00095);
    for(const t of [.052,.222,.405,.589,.778,.958]){
      const pivot=placket(t,.5,.003);
      const normal=placket(t+.001,.5).sub(placket(t-.001,.5))
        .cross(placket(t,.52).sub(placket(t,.48))).multiplyScalar(s).normalize();
      const rim=add(0xa09177,new THREE.CylinderGeometry(.0106,.0106,.004,14),metal);
      rim.position.copy(pivot);
      rim.quaternion.setFromUnitVectors(v(0,1,0),normal);
      const cap=add(0xf9eedc,new THREE.SphereGeometry(1,12,7),metal);
      cap.position.copy(pivot).addScaledVector(normal,.002);
      cap.quaternion.copy(rim.quaternion);cap.scale.set(.0096,.0033,.0096);
    }
    // Angled double welt. The outside lip sits proud of the pocket bag.
    const pocket=(t,u,lift)=>front(.132+t*.143,s*(.121+.048*t+u),lift);
    add(ink,grid(16,2,(t,u)=>pocket(t,.027*u-.012,.003)));
    add(0xe5c9a5,grid(16,2,(t,u)=>pocket(t,.016*u-.002,.006)));
    stroke(ivory,18,t=>pocket(t,.010,.008),.0014);
    for(const y of [0,1])stroke(rib,4,t=>pocket(y,(t-.5)*.028,.008),.0019);
  }
  add(ink,letter(4,.006));
  add(gold,letter(2.5,.009));
  add(ivory,letter(0,.012));

  const jacket=new THREE.Group();
  const bag=createSatchel();
  bag.name='Leather book bag';
  bag.position.set(-.193,.119,.088);
  bag.rotation.y=.32;
  bag.updateMatrix();
  const inner=v(0,.083,-.108).applyMatrix4(bag.matrix);
  const outer=v(0,.083,.108).applyMatrix4(bag.matrix);
  // The band passes over the shoulder, across the chest and around the
  // side, starting and ending in the brass rings on the rear pouch.
  const route=new THREE.CatmullRomCurve3([
    inner,v(-.175,.309,-.055),v(-.162,.424,-.096),v(-.147,.524,-.134),
    v(-.088,.585,-.151),v(-.006,.610,-.154),v(.077,.593,-.145),
    v(.137,.557,-.120),v(.170,.505,-.082),v(.193,.441,-.042),
    v(.179,.373,.001),v(.181,.308,.046),v(.169,.250,.086),
    v(.140,.202,.139),v(.094,.177,.198),v(-.011,.170,.232),v(-.078,.183,.219),outer,
  ]);
  function web(t,u,depth=0) {
    const p=route.getPoint(t),tangent=route.getTangent(t);
    const normal=v(p.x,Math.max(0,(p.y-.478)*1.2),p.z);
    const across=normal.clone().cross(tangent).normalize();
    normal.copy(tangent).cross(across).normalize();
    const width=.006+.011*smooth(Math.min(t,1-t),0,.038);
    return p.addScaledVector(across,u*width).addScaledVector(normal,depth);
  }
  add(0x8f4929,grid(76,4,(t,u)=>web(t,2*u-1,.0016*Math.sin(Math.PI*u))),leather);
  add(0x522a20,grid(76,1,(t,u)=>web(t,2*u-1,-.004)),leather);
  for(const side of [-1,1]) {
    add(0x5d3122,grid(76,1,(t,u)=>web(t,side,-.004*u)),leather);
    stroke(0xb67445,78,t=>web(t,.81*side,.001),.00072,leather);
    stroke(0xe5b071,4,t=>web(.635+.025*t,side*1.07,.003),.0019,leather);
  }
  for(const t of [.635,.648,.66])stroke(0xe5b071,4,u=>web(t,2.14*u-1.07,.003),.0018,leather);

  for(const group of [fabric,metal,leather]) {
    const pieces=group.children.map(m=>m.geometry);
    batchStatic(group,0,(x,y,z)=>{
      const underarm=smooth(Math.abs(z),.129,.222)*(1-smooth(y,.39,.543));
      const shade=.15*underarm+.11*Math.exp(-(((y-.608)/.032)**2));
      return 1-shade;
    });
    pieces.forEach(g=>g.dispose());
    if(group!==leather)jacket.add(...group.children.slice());
  }
  for(const mat of mats.values())mat.dispose();
  jacket.name='Varsity jacket';
  jacket.children.forEach(fitSeatedHem);
  for(const part of jacket.children) if(part.material?.isMeshStandardMaterial && part.material.roughness>.8) inkSurface(part.material,true);
  jacket.add(neck);
  leather.children.forEach(fitSeatedHem);
  leather.name='Campus satchel';
  leather.add(bag);
  jacket.add(leather);
  return jacket;
}

// As the thighs lift the front of the jacket rides up over the lap. Use one
// displacement field for shell, knit, seams and hardware so none can detach.
// The back stays flat against the seat and the collar is outside this field.
function fitSeatedHem(mesh) {
  const g=mesh.geometry;
  const {position}=g.attributes;
  const delta=new THREE.BufferAttribute(new Float32Array(3*position.count),3);
  let active=false;
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i);
    const front=THREE.MathUtils.smoothstep(x,-.10,.094);
    const lift=front*(1-THREE.MathUtils.smoothstep(y,.046,.299));
    if (!lift) continue;
    delta.setXYZ(i,.012*lift,.074*lift,0);
    active=true;
  }
  if (!active) return;
  g.morphTargetsRelative=true;
  g.morphAttributes.position=[delta];
  g.computeBoundingSphere();
  mesh.updateMorphTargets();
  mesh.userData.seatedHem=true;
}

const bags=new WeakMap();
export function createHeroTorso(){
  template??=buildJacket();
  const jacket=template.clone(true);
  const harness=jacket.getObjectByName('Campus satchel');
  const bag=harness.getObjectByName('Leather book bag');
  // Per-copy morph weights keep the strap outside the welt as the rider
  // pedals, without coupling the walker to the cyclist's pose.
  const lap=jacket.children.find(mesh=>mesh.userData.seatedHem);
  for(const strap of harness.children)if(strap.userData.seatedHem){
    strap.morphTargetInfluences=lap.morphTargetInfluences;
  }
  bags.set(jacket,{harness,bag,charm:bag.getObjectByName('Ginkgo')});
  return jacket;
}

export function updateHeroSatchel(jacket,mode='walk',swing=0,lift=0){
  const {harness,bag,charm}=bags.get(jacket);
  harness.visible=mode==='walk'||mode==='bike';
  if(!harness.visible)return;
  const energy=mode==='bike'?.44:1;
  const sway=energy*clamp(swing,-1,1),bob=energy*clamp(lift,-1,1);
  bag.rotation.x=sway*.037;
  bag.rotation.z=bob*.024;
  bag.position.y=.119+.003*bob;
  charm.rotation.x=-.23*sway+.08*bob;
  charm.rotation.z=mode==='bike'?.22:0;
}
