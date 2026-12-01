import * as THREE from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {batchStatic} from '../batch.js';
import {createSocialFinishes} from './hillside-social-materials.js';
import {createBedroomCurtains,curtainClearance} from './hillside-curtains.js';

// Registered against SAOTA's second-floor drawing. The owner's bed, sitting
// group, paired wardrobe islands and bathing room follow MASS Beverly, p. 71.
// Furniture elevations and small accessories are reconstructed from the views.
const partitions=[
  [-15.36,-6.80,-7.85,-7.65],             // bed head / ensuite wall
  [-6.88,-6.68,-7.70,-6.85],[-6.88,-6.68,-4.85,-2.27],
  [-14.66,-6.70,-2.34,-2.17],
  [-4.80,-4.62,-13.74,-7.60],[-4.80,-4.62,-5.40,-4.83],
  [-4.79,-.50,-5.00,-4.82],[1.38,2.85,-5.00,-4.82],
  [-1.46,2.85,-13.81,-13.65],[-4.73,-1.46,-13.81,-13.65],
  [9.68,11.20,-7.97,-7.79],[13.15,16.2,-7.97,-7.79],
  [9.73,9.91,-12.31,-11.55],[9.73,9.91,-9.52,-7.82],
  [6.71,8.99,-12.47,-12.28],[12.34,16.2,-12.47,-12.28],
  [8.84,9.02,-17.56,-12.42],
  [8.9,12.25,-17.66,-17.47],[14.17,16.12,-17.66,-17.47],
  [12.57,12.74,-22.03,-19.7],
  [13.88,14.05,-7.79,-5.00], [11.61,13.97,-5.10,-4.94]
];
export {partitions as upperPartitions};

// Walls and fittings use the same footprints for drawing and collision.
export const ownerBed={x:-12.25,z:-9.35};
const upperGuestBeds=[
  {x:16.75,z:-4.61},{x:14.90,z:-13.96},{x:10.02,z:-18.98},
];
const cabinets=[[-4.34,-10.56],[2.40,-10.56]];
const islands=[[-2.63,-11.83],[.53,-11.83]];
const guardRails=[
  [2.89,3.02,-13.79,-4.55],[2.92,6.82,-4.62,-4.49],
  [6.74,6.87,-12.28,-4.52],
];
function footprint(x,z,w,d) {return [x-w/2,x+w/2,z-d/2,z+d/2];}
export const upperSolids=[
  ...curtainClearance,
  ...partitions,...guardRails,footprint(ownerBed.x,ownerBed.z,2.47,2.53),
  ...[-1,1].map(side=>footprint(ownerBed.x+side*1.57,ownerBed.z+.864,.675,.53)),
  footprint(ownerBed.x,ownerBed.z+1.248,2.47,.25),
  ...upperGuestBeds.map(p=>footprint(p.x,p.z,2.32,2.22)),
  footprint(-5.49,-11.24,1.01,2.92),footprint(-7.07,-11.38,.88,.88),
  footprint(-8.41,-10.65,.83,.75),footprint(-8.41,-12.30,.83,.75),
  ...cabinets.map(([x,z])=>footprint(x,z,.62,5.63)),
  ...islands.map(([x,z])=>footprint(x,z,.82,2.60)),footprint(-.90,-7.17,2.97,.65),
  footprint(-13.21,-5.06,1.79,1.57),footprint(-9.42,-2.70,3.24,.70),
  footprint(-14.03,-3.15,.95,1.30),footprint(10.76,-14.57,1.96,2.18),
  footprint(14.20,-20.21,1.0,1.82),
];

export const upperStops=[
  {id:'hillside-primary-suite',x:-10.8,z:-11.60,target:[-12.25,-9.20],zh:'主卧套房',en:'Primary suite',
    detailZh:'床头靠着浴室隔墙，窗边另设整组会客沙发。卧区脚下的铂灰色地毯依据原宅使用的竹丝地毯重绘。',
    detailEn:'The bed backs onto the bathing room, with a separate sitting group by the glass. The platinum rug recalls the bamboo-silk rugs specified for Hillside.'},
  {id:'hillside-dressing',x:.50,z:-8.65,target:[-1.08,-11.85],zh:'步入式衣帽间',en:'Dressing room',
    detailZh:'两列挂衣柜之间有成对的抽屉岛，沿走道可看见挂衣、叠放的针织衫和玻璃饰品盘。',
    detailEn:'Two drawer islands stand between facing rows of hanging clothes, knitwear and glass accessory trays.'},
  {id:'hillside-bath',x:-11,z:-5.90,target:[-13.21,-5.06],zh:'套房浴室',en:'Suite bath',
    detailZh:'半嵌式浴缸保留了平面图上独立的弧形轮廓；深色石材淋浴间与悬浮双台盆分列两边。',
    detailEn:'A low oval bath stands apart from the dark stone shower and the floating double vanity, following the suite plan.'},
  {id:'hillside-guest',x:11.72,z:-19.98,target:[10.02,-18.98],zh:'客房翼',en:'Guest wing',
    detailZh:'隔着中庭是客房翼。独立床位和卫浴沿走廊展开，朝外的一侧留给玻璃与露台。',
    detailEn:'Across the courtyard, the guest rooms and their bathrooms line the corridor, leaving the outer edge for glass and terraces.'},
];

function createKit() {
  const sources=new Set(), materials=new Map(), finishes=createSocialFinishes();
  const cube=new THREE.BoxGeometry(), soft=new RoundedBoxGeometry(1,1,1,1,.10);
  const pill=new THREE.SphereGeometry(1,16,10);sources.add(cube);sources.add(soft);sources.add(pill);
  function mat(color,kind='solid') {
    const key=color+kind;
    if(!materials.has(key)) {
      const metal=kind==='metal',lit=kind==='light';
      materials.set(key, new THREE.MeshStandardMaterial({color,roughness:metal?.31:.66,metalness:metal?.52:0,
        ...(lit?{emissive:color,emissiveIntensity:.65}:{}),envMapIntensity:metal?1.15:.68}));
    }
    return materials.get(key);
  }
  function mesh(group,geo,finish,x,y,z) {
    sources.add(geo);
    const m=new THREE.Mesh(geo,typeof finish==='string'?mat(finish):finish);
    m.position.set(x,y,z);m.receiveShadow=true;m.castShadow=true;group.add(m);return m;
  }
  function box(g,x,y,z,w,h,d,finish,rounded=false) {
    const p=mesh(g,rounded?soft:cube,finish,x,y,z);p.scale.set(w,h,d);return p;
  }
  function cyl(g,x,y,z,top,bottom,h,finish,n=20) {
    return mesh(g,new THREE.CylinderGeometry(top,bottom,h,n),finish,x,y,z);
  }
  function ball(g,x,y,z,sx,sy,sz,finish) {
    const p=mesh(g,pill,finish,x,y,z);p.scale.set(sx,sy,sz);return p;
  }
  function beam(g,a,b,r,m) {
    const dir=new THREE.Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const obj=cyl(g,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,r,r,dir.length(),m,8);
    obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),dir.normalize());return obj;
  }
  function group(parent,x=0,y=0,z=0,angle=0) {
    const g=new THREE.Group();g.position.set(x,y,z);g.rotation.y=angle;parent.add(g);return g;
  }
  function finish() {
    for(const geo of sources)geo.dispose();
    for(const m of materials.values())m.dispose();
    // batchStatic clones the source materials and retains their maps.
    for(const f of Object.values(finishes))f.dispose();
  }
  return {mesh,box,cyl,ball,beam,mat,group,finishes,finish};
}

const walnut='#62473d', smoked='#332f2e', champagne='#ab8b61', oatmeal='#c1b7aa', ivory='#eeeae3';

function textileTop(w,d,amplitude,drop=.10) {
  // A duvet hangs over the edge in soft scallops. Fabric folds bend the
  // silhouette as well as the highlights when seen from a guest's eye level.
  const p=new THREE.PlaneGeometry(w,d,26,24);p.rotateX(-Math.PI/2);
  const v=p.getAttribute('position');
  for(let i=0;i<v.count;i++){
    const x=v.getX(i),z=v.getZ(i),u=x/w+.5,t=z/d+.5;
    const edge=Math.max(Math.abs(x)/(w/2),Math.abs(z)/(d/2));
    const drape=Math.max(0,(edge-.81)/.19);
    const ripple=.52*Math.sin(u*24+t*5)+.34*Math.sin(t*34-u*14)+.14*Math.sin(u*41+t*21);
    v.setY(i,amplitude*(.28+drape*.72)*ripple-drop*drape*drape);
  }
  p.computeVertexNormals();return p;
}

function bed(k,parent,x,z,owner) {
  const g=k.group(parent,x,.18,z), w=owner?2.24:1.62, d=owner?2.40:2.10;
  const metal=k.mat(champagne,'metal'),linen=k.finishes.linen;
  k.box(g,0,.105,0,w-.18,.18,d-.20,smoked);
  k.box(g,0,.275,0,w+.20,.26,d+.11,owner?'#817269':'#837971',true);
  k.box(g,0,.442,0,w,.19,d,'#eee8dc',true);
  const duvet=k.mesh(g,textileTop(w+.11,d*.82,.05),linen,0,.61,-d*.11);duvet.material.side=THREE.DoubleSide;
  const fold=k.mesh(g,textileTop(w+.13,.38,.015,.011),k.mat('#efebe5'),0,.647,d*.20);fold.material.side=THREE.DoubleSide;
  const throwMat=k.mat(owner?'#645145':'#757574');
  const throwMesh=k.mesh(g,textileTop(w*.97,.45,.022,.012),throwMat,-.032,.659,-d*.34);
  throwMesh.rotation.y=-.035;throwMat.side=THREE.DoubleSide;
  for(const side of [-1,1]){
    const p=k.ball(g,side*w*.235,.69,d*.31,w*.226,.145,.31,ivory);p.rotation.x=-.13;
    const pillow=k.ball(g,side*w*.23,.72,d*.24,w*.184,.10,.225,owner?'#ccbda7':'#c4c0b5');
    pillow.rotation.x=-.25;pillow.rotation.y=side*.035;
  }
  k.box(g,0,.77,d*.52,w+.23,1.37,.19,smoked,true);
  for(const side of [-1,1])k.box(g,side*(w+.13)*.245,.835,d*.52-.09,(w+.08)*.47,1.17,.13,oatmeal,true);
  const sideWidth=owner?.64:.43;
  for(const side of [-1,1]){
    const tx=side*(w*.5+.13+sideWidth*.5);
    k.box(g,tx,.31,d*.36,sideWidth,.43,.49,walnut,true);
    k.box(g,tx,.542,d*.36,sideWidth+.035,.042,.53,k.finishes.stone);
    k.box(g,tx,.377,d*.36-.246,sideWidth*.75,.011,.014,metal);
    k.cyl(g,tx,.582,d*.38,.09,.13,.045,metal);
    k.cyl(g,tx,.75,d*.38,.016,.016,.32,metal,12);
    k.cyl(g,tx,.995,d*.38,.14,.19,.22,k.mat('#f5e1b8','light'));
    if(owner)k.box(g,tx+.12,.57,d*.26,.15,.022,.23,'#82756b');
  }
}

function armchair(k,room,x,z,yaw) {
  const g=k.group(room,x,.18,z,yaw);
  k.box(g,0,.21,0,.63,.27,.62,'#302f30',true);
  k.box(g,0,.41,-.02,.68,.22,.58,'#857769',true);
  k.box(g,0,.632,.27,.72,.46,.17,'#77695e',true).rotation.x=.14;
  for(const side of [-1,1])k.box(g,side*.332,.545,0,.12,.32,.62,'#786d63',true);
}

function primarySuite(k,root) {
  // Rebated oak panels and a concealed warm reveal give the bed a continuous
  // headwall, as in the dark, warmly lit joinery throughout Hillside's suites.
  const edge=k.mat('#463a31','metal'),glow=k.mat('#e9b973','light');
  for(let i=0;i<7;i++) {
    const x=-15.10+i*.89;
    k.box(root,x+.4,1.57,-7.895,.884,2.72,.084,i%3===0?'#6e5849':'#725c4c');
    k.box(root,x-.04,1.57,-7.943,.010,2.68,.008,edge);
    for(const offset of [-.17,.15])k.box(root,x+.4+offset,1.57,-7.942,.009,2.55,.005,'#715947');
  }
  k.box(root,-12.055,2.933,-7.97,6.18,.023,.072,glow);
  k.box(root,-12.055,.28,-7.967,6.18,.17,.067,'#503d30');
  k.box(root,-12.06,.191,-10.60,5.32,.020,5.18,k.finishes.rug);
  k.box(root,-7.04,.191,-11.23,4.29,.020,3.72,k.finishes.rug);
  bed(k,root,ownerBed.x,ownerBed.z,true);
  const sofa=k.group(root,-5.51,.18,-11.25,Math.PI/2);
  k.box(sofa,0,.12,.025,2.55,.16,.76,'#504037',true);
  for(const side of [-1,1]){
    k.box(sofa,side*.672,.38,0,1.35,.44,.90,'#b1a69a',true);
    k.box(sofa,side*.674,.68,.33,1.34,.44,.23,'#a39a91',true).rotation.x=.13;
    k.box(sofa,side*1.39,.52,0,.15,.36,.89,'#aca197',true);
    const pad=k.box(sofa,side*.91,.67,.13,.38,.12,.39,'#655954',true);pad.rotation.x=-.84;
  }
  armchair(k,root,-8.41,-10.65,-1.80);armchair(k,root,-8.41,-12.30,-1.32);
  k.cyl(root,-7.07,.40,-11.38,.15,.23,.40,k.mat(champagne,'metal'));
  k.cyl(root,-7.07,.637,-11.38,.43,.44,.075,k.finishes.stone,32);
  k.cyl(root,-7.02,.704,-11.32,.12,.095,.078,k.mat('#b29a74','metal'));
}

function foldedShirts(k,g,bay,y) {
  for(let i=0;i<3;i++){
    const z=bay+.028*Math.sin(i*3+bay);
    k.box(g,-.016,y+i*.056,z,.34,.061,.40,['#b1b0a8','#e0d8c8','#808786'][i],true);
    k.box(g,.158,y+.008+i*.056,z,.009,.012,.34,'#88837b',true);
  }
}

function dressingRoom(k,root) {
  const metal=k.mat(champagne,'metal'), light=k.mat('#f3d1a0','light');
  k.box(root,-.93,1.50,-13.585,3.14,2.41,.11,smoked);
  for(const x of [-1.67,-.19]){
    k.box(root,x,1.5,-13.514,1.44,2.31,.045,k.mat('#8b9290','metal'));
    k.box(root,x-.705,1.50,-13.482,.017,2.27,.016,light);
  }
  const jacketColors=['#343a40','#525254','#737d7d','#d5ccba','#a5907d','#bdb7ad','#394047'];
  for(const [ci,[x,z]] of cabinets.entries()){
    const g=k.group(root,x,.18,z,ci?Math.PI:0);
    k.box(g,-.25,1.18,0,.12,2.36,5.63,smoked);
    k.box(g,0,.10,0,.62,.20,5.63,walnut);
    k.box(g,0,2.38,0,.61,.085,5.63,walnut);
    k.box(g,.247,2.31,0,.018,.018,5.54,light);
    for(let bay=0;bay<4;bay++){
      const bz=-2.07+bay*1.38;
      k.box(g,0,1.25,bz-.68,.60,2.29,.048,walnut);
      k.box(g,0,1.97,bz,.59,.048,1.31,walnut);
      k.box(g,.13,1.86,bz,.031,.032,1.30,metal);
      if(bay%2===ci) {
        for(let i=0;i<5;i++){
          const gz=bz+(i-2)*.192;
          k.beam(g,[.13,1.85,gz],[.13,1.75,gz],.010,metal);
          k.beam(g,[-.09,1.61,gz],[.13,1.76,gz],.018,'#ae9273');
          k.beam(g,[.13,1.76,gz],[.35,1.59,gz],.018,'#ae9273');
          const body=k.box(g,.102,1.21,gz,.40,.76,.095,jacketColors[(i+bay+ci*2)%7],true);
          body.rotation.z=.025*Math.sin(i+bz);
          for(const side of [-1,1]){
            const arm=k.box(g,.105+side*.205,1.33,gz,.10,.49,.097,body.material,true);
            arm.rotation.z=side*.16;
          }
          k.box(g,.32,1.35,gz,.013,.36,.016,'#74695f');
        }
      }else{
        for(const sy of [.54,.91,1.28,1.63]){
          k.box(g,0,sy,bz,.59,.040,1.31,walnut);
          foldedShirts(k,g,bz-.29,sy+.057);foldedShirts(k,g,bz+.29,sy+.057);
        }
      }
      k.box(g,.035,2.127,bz-.25,.34,.20,.48,bay%2?'#9e8f78':'#a49889',true);
      k.box(g,.205,2.12,bz-.25,.012,.045,.11,metal);
    }
    k.box(g,0,1.25,2.76,.60,2.29,.048,walnut);
  }
  for(const [x,z] of islands){
    k.box(root,x,.635,z,.82,.86,2.6,walnut);
    for(let section=0;section<3;section++)for(const side of [-1,1]){
      const dz=z-.83+.83*section;
      k.box(root,x+side*.410,.72,dz,.016,.55,.78,'#795e50');
      k.box(root,x+side*.424,.79,dz,.025,.022,.23,metal);
    }
    k.box(root,x,1.088,z,.86,.053,2.64,k.finishes.stone);
    k.box(root,x,1.13,z-.24,.50,.052,1.10,'#8c7763');
    for(let j=0;j<4;j++)for(const side of [-1,1]){
      k.box(root,x+side*.109,1.16,z-.64+.26*j,.18,.025,.205,'#51453c');
      k.ball(root,x+side*.109,1.18,z-.64+.26*j,.041,.021,.042,metal);
    }
  }
  k.box(root,-.9,.55,-7.17,2.97,.66,.65,smoked,true);
  k.box(root,-.9,.90,-7.17,2.99,.18,.68,'#9c8873',true);
}

function bath(k,root) {
  const metal=k.mat('#a48e75','metal'),deep=k.finishes.stone;
  // The millimetre-thin finish stays flush enough for the navigation slab.
  // A plaster ledge and individual stone panels frame the low soaking tub.
  k.box(root,-10.89,.187,-4.91,7.51,.012,5.08,k.finishes.marble);
  for(let i=0;i<4;i++) {
    const x=-14.17+i*1.02;
    k.box(root,x,1.565,-7.603,1.014,2.72,.066,i%2?'#9c9487':'#a19889');
    k.box(root,x-.499,1.565,-7.562,.008,2.68,.010,'#817969');
  }
  k.box(root,-12.64,.64,-7.492,4.10,.085,.18,k.finishes.stone);
  const basinProfile=[[0,.105],[.47,.105],[.76,.185],[.86,.35],[.865,.455],[.82,.48],[.76,.44],
    [.69,.33],[.49,.185],[.25,.145],[0,.145]].map(([r,y])=>new THREE.Vector2(r,y));
  const tub=k.mesh(root,new THREE.LatheGeometry(basinProfile,60),k.mat('#eee8df'),-13.21,.18,-5.06);
  tub.scale.z=.855;tub.material.side=THREE.DoubleSide;
  k.cyl(root,-13.21,.328,-5.06,.039,.040,.007,metal);
  k.beam(root,[-14.13,.18,-5.02],[-14.13,.88,-5.02],.022,metal);
  k.beam(root,[-14.13,.88,-5.02],[-13.86,.88,-5.02],.024,metal);
  k.box(root,-9.42,1.0,-2.70,3.24,.12,.70,k.finishes.marble);
  k.box(root,-9.42,.755,-2.66,3.10,.39,.60,walnut);
  for(const x of [-10.22,-8.62]){
    k.box(root,x,1.051,-2.76,.64,.13,.39,'#d7d6cf',true);
    k.box(root,x,1.121,-2.77,.50,.012,.285,'#a9a9a3',true);
    k.cyl(root,x,1.217,-2.51,.014,.014,.30,metal,12);
    k.beam(root,[x,1.36,-2.51],[x,1.36,-2.72],.013,metal);
    k.box(root,x,1.98,-2.375,1.44,1.47,.049,'#8c8579');
    k.box(root,x,1.98,-2.409,1.37,1.40,.021,k.mat('#9da9a7','metal'));
    k.box(root,x,1.249,-2.42,1.41,.012,.016,k.mat('#f6dea8','light'));
  }
  for(let j=0;j<3;j++)k.box(root,-9.42,1.09+j*.034,-2.83,.25,.034,.30,ivory,true);
  k.box(root,-14.41,1.38,-3.08,.095,2.38,1.31,deep);
  k.box(root,-14.02,.196,-3.15,.97,.032,1.28,deep);
  k.beam(root,[-14.31,2.35,-3.12],[-13.92,2.35,-3.12],.019,metal);
  k.cyl(root,-13.93,2.30,-3.12,.16,.18,.038,metal);
  for(const y of [.95,1.085])k.cyl(root,-14.34,y,-3.09,.041,.043,.035,metal).rotation.z=Math.PI/2;
}

function partitionsAndFloors(k,root) {
  // Continuous stone remains visible along the circulating gallery. Bedrooms
  // have a separate fabric surface, and rails preserve the central lightwell.
  for(const [left,right,back,front] of partitions) {
    const x=(left+right)/2,z=(back+front)/2;
    k.box(root,x,1.61,z,right-left,2.86,front-back,'#ada79c');
    k.box(root,x,.243,z,right-left+.010,.118,front-back+.010,'#72685e');
  }
  for(const [left,right,back,front] of guardRails){
    const x=(left+right)/2,z=(back+front)/2,w=right-left,d=front-back;
    k.box(root,x,1.20,z,w,.038,d,k.mat('#77736c','metal'));
    const along=w>d,length=Math.max(w,d);
    for(let i=0,n=Math.ceil(length/1.5);i<=n;i++) {
      const t=i/n-.5;
      k.box(root,x+(along?t*w:0),.69,z+(along?0:t*d),.031,.99,.032,k.mat('#756e65','metal'));
    }
    k.box(root,x,.26,z,w,.050,d,'#928d80');
  }
}

export function buildHillsidePrivate(root) {
  const k=createKit(), floor=k.group(root);
  floor.name='Hillside · private floor furnishings';
  partitionsAndFloors(k,floor);
  primarySuite(k,floor);dressingRoom(k,floor);bath(k,floor);
  for(const [i,b] of upperGuestBeds.entries()){
    k.box(floor,b.x,.19,b.z-.21,2.63,.019,2.72,k.finishes.rug);
    bed(k,floor,b.x,b.z,false);
    const art=k.group(floor,b.x,.18,b.z+1.07);
    k.box(art,0,1.71,.005,1.63,.58,.041,smoked);
    k.box(art,0,1.72,-.023,1.55,.50,.018,['#a18e7b','#8b9e9d','#978c80'][i]);
    k.box(art,-.23,1.72,-.039,.42,.35,.009,'#e0d6c4');
    k.box(art,.26,1.66,-.040,.39,.025,.010,'#67564b');
  }
  k.box(floor,10.76,.203,-14.57,1.96,.046,2.18,k.finishes.stone);
  k.box(floor,14.20,.56,-20.21,1.0,.69,1.82,k.finishes.marble,true);
  k.box(floor,14.20,.917,-20.21,.76,.025,1.54,'#b1b9b6',true);
  batchStatic(floor);k.finish();
  const curtains=createBedroomCurtains(floor);
  floor.userData.setBedroomCurtains=curtains.setOpen;
  floor.userData.updateBedroomCurtains=curtains.update;
  floor.userData.bedroomCurtainsOpen=curtains.isOpen;
  floor.userData.bedroomCurtainAperture=curtains.aperture;
  return floor;
}
