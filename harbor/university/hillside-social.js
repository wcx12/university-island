import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batchStatic } from '../batch.js';
import { createSocialFinishes } from './hillside-social-materials.js';

// Centres are taken from SAOTA's published first-floor furniture plan
// (1,550-pixel reproduction; its scale bar measures 15.45 pixels per metre).
const px=x=>(x-530)/15.45, pz=y=>1.13-(y-191)/15.45;
const salon=[
  {x:365,y:288,w:3.62,a:Math.PI,seats:3},
  {x:340,y:301,w:1.65,a:Math.PI/2,seats:1},
  {x:340,y:341,w:2.95,a:Math.PI/2,seats:2},
  {x:439,y:354,w:3.38,a:-Math.PI/2,seats:3},
  {x:425,y:381,w:1.64,a:0,seats:1},
];
const family=[
  {x:715,y:316,w:2.66,a:Math.PI,seats:2},
  {x:736,y:329,w:2.53,a:-Math.PI/2,seats:2},
];
// The middle cushion is clear of throw pillows. The visitor faces the
// low table and glazing, with a walking aisle in front of the sofa.
export const livingSofa={
  center:[px(salon[0].x),pz(salon[0].y)], seatOffset:[0,-.08],
  approachOffset:[0,-1.03], yaw:Math.PI/2, height:.548,
};
const greenChairs=[[361,381,.30],[382,381,-.20],[417,289,2.8],[709,357,.63]];
const hearth={x:px(457),z:pz(336),w:.57,d:4.92};
const dining={x:px(494),z:pz(335),w:1.30,d:4.44};
const island={x:px(780),z:pz(329),w:1.44,d:3.66};
const cabinets={x:px(804),z:pz(332),w:.65,d:5.02};
const salonTable={x:px(389),z:pz(338),w:2.39,d:1.27};
const familyTable={x:px(715),z:pz(339),w:1.17,d:.94};
const planter={x:px(437),z:pz(289),w:.64,d:.64};

function footprint(x,z,w,d,a=0) {
  const dx=(w*Math.abs(Math.cos(a))+d*Math.abs(Math.sin(a)))/2;
  const dz=(d*Math.abs(Math.cos(a))+w*Math.abs(Math.sin(a)))/2;
  return [x-dx,x+dx,z-dz,z+dz];
}

const mealSeats=[];
for (const side of [-1,1]) {
  for (let i=0;i<6;i++) mealSeats.push({x:dining.x+side*.99,z:dining.z+(i-2.5)*.704,a:-side*Math.PI/2});
  mealSeats.push({x:dining.x,z:dining.z+side*2.48,a:side===1?Math.PI:0});
}
const counterSeats=Array.from({length:4},(_,i)=>({x:island.x-1.05,z:island.z+(i-1.5)*.82}));

export const socialSolids=[
  ...[...salon,...family].map(s=>footprint(px(s.x),pz(s.y),s.w,1.02,s.a)),
  ...greenChairs.map(([x,y])=>footprint(px(x),pz(y),.81,.83)),
  ...[hearth,dining,island,cabinets,salonTable,familyTable,planter].map(p=>footprint(p.x,p.z,p.w,p.d)),
  ...mealSeats.map(s=>footprint(s.x,s.z,.52,.55,s.a)),
  ...counterSeats.map(s=>footprint(s.x,s.z,.44,.46)),
];

export const socialStops=[
  {id:'hillside-living',x:px(441),z:pz(319),zh:'会客厅',en:'Formal living room',
    detailZh:'围坐区上方悬着三道折线铜灯，木格栅下是一条通长壁炉。',detailEn:'Three brass ribbons hang above the seating group. A linear hearth runs beneath the timber fins.',
    target:[hearth.x,hearth.z],arrivalTarget:[salonTable.x,salonTable.z]},
  {id:'hillside-dining',x:px(513),z:pz(293),zh:'长桌餐厅',en:'Formal dining room',
    detailZh:'银灰石纹贯穿长桌，桌中央摆着烟蓝色玻璃器，头顶是三盏悬片灯。',detailEn:'A long vein crosses the stone dining slab. Smoked blue glass sits under three suspended bronze blades.',
    target:[dining.x,dining.z]},
  {id:'hillside-kitchen',x:px(775),z:pz(287),zh:'展示厨房',en:'Show kitchen',
    detailZh:'四张木质鞍凳排在整块石质中岛旁，岛台后面嵌有黑色烤箱。',detailEn:'Four timber saddle stools line a waterfall island, with black ovens set into the cabinetry behind it.',
    target:[island.x,island.z]},
];

const slate='#494644', charcoal='#272729', bronze='#a17e52', champagne='#c6ab7c';
const lacquer='#383532', bone='#d9d3c4', espresso='#574b40', loden='#305749';

function workshop() {
  const geom=new Map(), materials=new Map(), sourceGeometry=new Set(), sourceMaterials=new Set();
  function geometry(key,build) {
    if (!geom.has(key)) {const g=build();geom.set(key,g);sourceGeometry.add(g);}
    return geom.get(key);
  }
  function finish(color,roughness=.66,metalness=.03,lit=false) {
    const key=[color,roughness,metalness,lit].join('/');
    if (!materials.has(key)) {
      const mat=new THREE.MeshStandardMaterial({color,roughness,metalness});
      if (lit) {mat.emissive.set(color);mat.emissiveIntensity=.95;}
      sourceMaterials.add(mat); materials.set(key,mat);
    }
    return materials.get(key);
  }
  function mesh(parent,geo,material,x,y,z) {
    const m=new THREE.Mesh(geo, typeof material==='string'?finish(material):material);
    m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;parent.add(m);return m;
  }
  function box(p,x,y,z,w,h,d,m) {
    const g=geometry('box',()=>new THREE.BoxGeometry());
    const node=mesh(p,g,m,x,y,z);node.scale.set(w,h,d);return node;
  }
  function soft(p,x,y,z,w,h,d,r,m) {
    const g=geometry(['cushion',w,h,d,r].join('/'),()=>new RoundedBoxGeometry(w,h,d,1,r));
    return mesh(p,g,m,x,y,z);
  }
  function cylinder(p,x,y,z,rt,rb,h,m,sides=16) {
    const unit=Math.max(rt,rb), ratio=rt/rb;
    const g=geometry(['cylinder',ratio,sides].join('/'),()=>new THREE.CylinderGeometry(rt/unit,rb/unit,1,sides));
    const node=mesh(p,g,m,x,y,z);node.scale.set(unit,h,unit);return node;
  }
  function strut(p,start,end,r,m,top=1) {
    const a=new THREE.Vector3(...start), b=new THREE.Vector3(...end);
    const delta=b.clone().sub(a);
    const rod=cylinder(p,(a.x+b.x)/2,(a.y+b.y)/2,(a.z+b.z)/2,r*top,r,delta.length(),m,8);
    rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return rod;
  }
  function turned(p,x,y,z,profile,m) {
    const key='spun/'+profile.map(pair=>pair.join(',')).join('/');
    const geo=geometry(key,()=>new THREE.LatheGeometry(profile.map(([r,h])=>new THREE.Vector2(r,h)),24));
    return mesh(p,geo,m,x,y,z);
  }
  function release(root) {
    // Keep any geometry/material which batchStatic intentionally left in place.
    const liveGeo=new Set(),liveMat=new Set();
    root.traverse(o=>{if(o.isMesh) {liveGeo.add(o.geometry);liveMat.add(o.material);}});
    for(const g of sourceGeometry) if(!liveGeo.has(g)) g.dispose();
    for(const m of sourceMaterials) if(!liveMat.has(m)) m.dispose();
  }
  return {mesh,geometry,box,soft,cylinder,strut,turned,finish,release};
}

function group(parent,x,z,a=0) {
  const g=new THREE.Group();g.position.set(x,0,z);g.rotation.y=a;parent.add(g);return g;
}

function sofa(k,p,{w,seats},linen) {
  const {box,soft}=k, segment=(w-.11)/seats;
  box(p,0,.16,.01,w-.24,.12,.72,espresso);
  for(const x of [-w*.40,w*.40]) for(const z of [-.34,.34]) box(p,x,.105,z,.065,.21,.075,bronze);
  soft(p,0,.302,.005,w,.225,1.02,.063,linen);
  for(let i=0;i<seats;i++){
    const x=(i-(seats-1)/2)*segment;
    soft(p,x,.47,.063,segment-.015,.157,.775,.065,linen);
    const back=soft(p,x,.70,-.381,segment-.015,.534,.22,.057,linen);back.rotation.x=-.085;
    if(i===0 || i===seats-1) {
      const pillow=soft(p,x+(i===0?-.11:.09),.668,-.18,Math.min(segment*.52,.54),.383,.138,.057,i===0?slate:bone);
      pillow.rotation.set(-.22,0,i===0?.075:-.08);
    }
  }
}

// A continuous upholstered wrap forms the arms and back of the two types of
// chair. The seats taper towards the base and are open to the table at +Z.
function chairShell(rx,rz,seat,back,arm) {
  const N=26, section=6, vertices=[], indices=[];
  for(let i=0;i<=N;i++) {
    const angle=(i/N*2-1)*2.27, sx=Math.sin(angle), cz=-Math.cos(angle);
    const top=arm+(back-arm)*Math.pow(Math.cos(angle/2.27*Math.PI/2),2);
    for(const [spread,height] of [[.91,seat-.075],[1,top-.035],[.992,top],[.92,top+.004],[.87,top-.037],[.84,seat+.028]]) {
      vertices.push(rx*spread*sx,height,rz*spread*cz);
    }
    if(i) for(let j=0;j<section-1;j++){
      const a=(i-1)*section+j,b=i*section+j;
      indices.push(a,b,a+1,b,b+1,a+1);
    }
  }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.setIndex(indices);g.computeVertexNormals();
  return g;
}

function chair(k,p,lounge) {
  const {soft,strut,cylinder}=k;
  const color=lounge?loden:'#b5aa95', rx=lounge?.425:.278,rz=lounge?.421:.285;
  const seat=lounge?.365:.455,back=lounge?.85:.84,arm=lounge?.555:.635;
  const shell=k.geometry('chair/'+lounge,()=>chairShell(rx,rz,seat,back,arm));
  const leather=k.finish(color,.64);leather.side=THREE.DoubleSide;
  k.mesh(p,shell,leather,0,0,-.015);
  soft(p,0,seat,.034,rx*1.72,.145,rz*1.70,.071,color);
  if(lounge) {
    cylinder(p,0,.105,0,.282,.315,.123,bronze);
    cylinder(p,0,.20,0,.24,.215,.13,espresso);
    soft(p,0,.58,-.219,.43,.32,.10,.045,'#564c46').rotation.x=-.13;
  } else {
    for(const s of [-1,1]) for(const t of [-1,1]) strut(p,[s*.213,.028,t*.209],[s*.162,seat-.08,t*.15],.022,espresso,1.40);
  }
}

function volume(k,p,x,y,z,w,d,color,a=0) {
  const v=group(p,x,z,a);v.position.y=y;
  k.box(v,0,.026,0,w,.052,d,'#dcd3bb');
  for(const t of [.003,.055]) k.box(v,0,t,0,w+.008,.008,d+.009,color);
}

function polygonPendant(k,p,x,y,z,w,d,rotation) {
  const light=group(p,x,z,rotation);light.position.y=y;
  const corners=[[-.51,-.40],[-.17,-.53],[.46,-.42],[.53,.16],[.32,.48],[-.38,.53]]
    .map(([a,b])=>new THREE.Vector3(a*w,0,b*d));
  const path=[];
  for(let i=0;i<corners.length;i++) {
    const c=corners[i],prev=corners[(i+corners.length-1)%corners.length],next=corners[(i+1)%corners.length];
    const a=c.clone().lerp(prev,.095),b=c.clone().lerp(next,.095);
    const curve=new THREE.QuadraticBezierCurve3(a,c,b);
    path.push(...curve.getPoints(5));
  }
  const dirs=path.map((pt,i)=>{
    const v=path[(i+1)%path.length].clone().sub(path[(i+path.length-1)%path.length]).normalize();
    return new THREE.Vector3(-v.z,0,v.x).multiplyScalar(.021);
  });
  const pos=[],faces=[]; // Outer and inner bronze rim, luminous diffuser along the bottom.
  for(let i=0;i<path.length;i++){
    const bp=path[i],dn=dirs[i];
    for(const [side,h] of [[-1,.05],[1,.05],[1,-.035],[-1,-.035]]) pos.push(bp.x+dn.x*side,h,bp.z+dn.z*side);
  }
  for(let i=0;i<path.length;i++) for(let j=0;j<4;j++){
    const n=(i+1)%path.length,nn=(j+1)%4;
    faces.push(i*4+j,n*4+j,i*4+nn,n*4+j,n*4+nn,i*4+nn);
  }
  const g=k.geometry('ribbon/'+w+'/'+d,()=>{
    const geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));geom.setIndex(faces);geom.computeVertexNormals();return geom;
  });
  const metal=k.finish(champagne,.37,.55);metal.side=THREE.DoubleSide;
  k.mesh(light,g,metal,0,0,0);
  const glow=k.finish('#ffedbf',.44,.05,true);
  for(let i=0;i<path.length;i++){
    const a=path[i],b=path[(i+1)%path.length];
    k.strut(light,[a.x,-.034,a.z],[b.x,-.034,b.z],.014,glow);
  }
  for(const i of [0,2,4]){
    const a=corners[i];k.cylinder(light,a.x*.96,(3.78-y)/2,a.z*.96,.006,.006,3.78-y,slate,6);
  }
}

function livingRoom(k,root,f) {
  const rugX=px(388),rugZ=pz(335);
  k.box(root,rugX,.009,rugZ,7.63,.016,6.18,f.rug);
  for(const s of salon) sofa(k,group(root,px(s.x),pz(s.y),s.a),s,f.linen);
  for(const [x,y,a] of greenChairs.slice(0,3)) chair(k,group(root,px(x),pz(y),a),true);
  const p=group(root,salonTable.x,salonTable.z,.05);
  k.box(p,0,.376,0,2.39,.066,1.27,bronze);
  k.box(p,0,.416,0,2.33,.016,1.21,'#715d42');
  for (const x of [-1.12,1.12]) for (const z of [-.57,.57]) k.box(p,x,.18,z,.05,.36,.05,bronze);
  const ottoman=softOttoman(k,root,px(391),pz(315),f.linen);
  volume(k,p,-.74,.426,-.27,.40,.29,bone,-.06);volume(k,p,-.69,.488,-.28,.33,.24,slate,.07);
  // A copy of the lecture sketch and a pencil on the coffee table.
  const paper=group(p,-.15,.24,.14);
  k.box(paper,0,.432,0,.55,.009,.36,'#fff1c8');
  const points=[[-.18,.01],[-.07,-.09],[.025,.075],[.185,.01]];
  for(const [x,z] of points) k.cylinder(paper,x,.441,z,.016,.016,.007,'#254a46',12);
  for(const [a,b] of [[0,1],[1,2],[2,0],[2,3]]) k.strut(paper,[points[a][0],.44,points[a][1]],[points[b][0],.44,points[b][1]],.006,'#2a4e48');
  k.box(paper,.31,.442,.02,.018,.018,.33,'#eca238');
  k.turned(p,.53,.425,-.13,[[.055,0],[.075,.01],[.082,.11],[.045,.24],[.04,.25]],charcoal);
  k.turned(p,.63,.426,.28,[[.10,0],[.14,.024],[.12,.08],[.10,.084],[.07,.04],[0,.025]],'#d0c5ab');
  k.box(ottoman,-.4,.425,-.01,.62,.036,.78,'#a08a67');
  for(const [x,y,s] of [[347,290,.24],[433,376,.32],[345,370,.20]]) {
    const table=group(root,px(x),pz(y));
    k.cylinder(table,0,.04,0,s*.55,s*.69,.08,espresso);
    k.cylinder(table,0,.29,0,.024,.036,.50,bronze);
    k.cylinder(table,0,.552,0,s,s,.035,champagne);
    // A matched pair of walnut speakers occupies two existing brass tables.
    if(y!==370) {
      const speaker=group(table,0,0,x===347?-.35:Math.PI-.35);
      k.soft(speaker,0,.713,0,.174,.284,.145,.009,'#644937');
      k.box(speaker,0,.712,.075,.151,.252,.008,'#232629');
      for(const [cy,r] of [[.682,.048],[.78,.017]]) {
        const bezel=k.cylinder(speaker,0,cy,.081,r,r,.009,bronze,22);
        bezel.rotation.x=Math.PI/2;
        const cone=k.cylinder(speaker,0,cy,.086,r*.83,r*.83,.011,'#303234',22);
        cone.rotation.x=Math.PI/2;
      }
    }
  }
  polygonPendant(k,root,px(375),2.98,pz(313),2.35,1.63,.22);
  polygonPendant(k,root,px(402),3.13,pz(332),2.92,1.84,-.27);
  polygonPendant(k,root,px(379),2.91,pz(362),1.97,1.29,.12);
  canePlanter(k,group(root,planter.x,planter.z));
}

// The furnished lounge has a tall narrow-leaved houseplant beside the glazing.
// Each leaf bends along its midrib and then droops at the tip.
function canePlanter(k,p) {
  k.turned(p,0,0,0,[[.19,0],[.22,.035],[.32,.54],[.32,.62],[.28,.64],[.257,.58],[.21,.18]],'#48463a');
  k.cylinder(p,0,.57,0,.272,.25,.043,'#37362c');
  const vertices=[],indices=[],colors=[];
  const tones=['#466841','#557344','#3e5e3a','#69814c'].map(c=>new THREE.Color(c));
  const crowns=[[-.09,2.40,.05],[.16,1.90,-.09],[-.12,1.53,-.14]];
  for(const [i,[x,y,z]] of crowns.entries()){
    k.strut(p,[i*.027-.04,.57,i*.014],[x,y,z],.038-i*.005,'#79664b',.56);
    for(let j=0;j<15;j++){
      const angle=j*2.4+i*.76, spread=.34+.22*(.5+.5*Math.sin(j*3.12+i));
      const drop=.18+.19*(.5+.5*Math.sin(j*1.62)),shade=tones[(i+j)%tones.length];
      const start=vertices.length/3;
      for(let step=0;step<=7;step++){
        const t=step/7, width=Math.sin(Math.PI*t)*.040, radial=spread*t;
        const h=y+Math.sin(Math.PI*t*.95)*(.14+.07*Math.sin(j))-t*t*drop;
        for(const side of [-1,0,1]){
          vertices.push(x+Math.cos(angle)*radial-Math.sin(angle)*width*side,h+(side===0?width*.46:0),
            z+Math.sin(angle)*radial+Math.cos(angle)*width*side);
          const value=side===0?1.22:side===1?.97:.86;colors.push(shade.r*value,shade.g*value,shade.b*value);
        }
        if(step) for(let a=0;a<2;a++){
          const l=start+(step-1)*3+a;indices.push(l,l+1,l+3,l+1,l+4,l+3);
        }
      }
    }
  }
  const leaves=k.geometry('cane leaves',()=>{
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));g.setIndex(indices);g.computeVertexNormals();return g;
  });
  const green=k.finish('#ffffff',.81);green.vertexColors=true;green.side=THREE.DoubleSide;
  k.mesh(p,leaves,green,0,0,0);
}

function softOttoman(k,p,x,z,linen) {
  const ott=group(p,x,z,-.055);
  k.soft(ott,0,.22,0,1.82,.37,.91,.096,linen);
  return ott;
}

function fireScreen(k,root,f,controls) {
  const g=group(root,hearth.x,hearth.z);
  k.box(g,0,.22,0,.56,.44,4.92,f.stone);
  k.box(g,0,.455,0,.49,.045,4.77,charcoal);
  const flames=new THREE.Group();g.add(flames);controls.hearth=flames;
  for(let i=0;i<31;i++){
    const z=(i-15)*.14;
    k.cylinder(g,Math.sin(i*2.37)*.081,.49,z,.048,.062,.038,i%3?slate:espresso,7);
  }
  // A thin ribbon of warm cores beneath translucent orange tongues. Both
  // sides see the same flame, which sits just below the open flue.
  const w=384,h=48,pixels=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++){
    const u=i/w,v=j/h,drift=u+.011*v*Math.sin(16*u+v*4.7);
    const plume=.45+.19*Math.sin(drift*154)+.15*Math.sin(drift*92-1)+.12*Math.sin(drift*277+.3);
    const edge=Math.min(1,i/8,(w-i-1)/8),core=Math.max(0,1-3*v);
    const alpha=255*Math.max(0,Math.min(1,(plume-v)*5.6))*edge*(.57+.43*core);
    pixels.set([255,Math.round(118+112*core),Math.round(44+129*core),Math.round(alpha)],4*(j*w+i));
  }
  const trace=new THREE.DataTexture(pixels,w,h);trace.colorSpace=THREE.SRGBColorSpace;trace.magFilter=THREE.LinearFilter;trace.needsUpdate=true;
  const flame=new THREE.Mesh(new THREE.PlaneGeometry(4.49,.31),new THREE.MeshBasicMaterial({
    map:trace,transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false,
  }));
  flame.rotation.y=Math.PI/2; flame.position.y=.632;flames.add(flame);
  k.box(flames,0,.482,0,.072,.013,4.46,k.finish('#ed8d48',.8,.03,true));
  k.box(g,0,2.455,0,.20,2.68,4.83,charcoal);
  for(let i=0;i<44;i++){
    const z=(i-21.5)*.110;
    k.box(g,0,2.467,z,.36,2.65,.035,espresso);
  }
  // Fit the stone artwork inside the existing walnut screen.
  for(const side of [-1,1]) {
    k.box(g,side*.195,2.44,0,.038,1.88,3.16,bronze);
    for(const half of [-1,1]) {
      const slab=k.box(g,side*.224,2.44,half*.755,.045,1.78,1.49,f.calcite);
      slab.rotation.y=half<0?Math.PI:0;
    }
    k.box(g,side*.253,2.44,0,.014,1.79,.023,champagne);
  }
  for(const z of [-2.39,2.39]) k.box(g,0,.792,z,.25,.69,.044,'#6e5b47');
}

function diningRoom(k,root,f,controls) {
  const g=group(root,dining.x,dining.z);
  k.box(g,0,.010,0,3.18,.017,6.44,f.rug);
  k.box(g,0,.762,0,dining.w,.105,dining.d,f.marble);
  for(const s of [-1,1]) for(const t of [-1,1]) k.box(g,s*.546,.351,t*1.99,.135,.702,.16,charcoal);
  for(const {x,z,a} of mealSeats) chair(k,group(root,x,z,a),false);
  for(const side of [-1,1]) for(let i=0;i<6;i++) {
    const x=side*.415,z=(i-2.5)*.704;
    k.cylinder(g,x,.826,z,.181,.169,.015,champagne,28);
    k.turned(g,x,.834,z,[[0,0],[.158,0],[.168,.006],[.147,.025],[.106,.017],[0,.013]],bone);
    k.soft(g,x,.876,z,.09,.024,.16,.008,'#3d625b');
    for(const offset of [-.215,.209]) k.box(g,x,.841,z+offset,.217,.012,.014,champagne);
  }
  const blue=k.finish('#275765',.24,.38);
  k.turned(g,0,.816,-.72,[[.11,0],[.17,.017],[.23,.105],[.19,.193],[.13,.23],[.121,.221],[.15,.12],[0,.085]],blue);
  k.turned(g,.10,.816,.20,[[.09,0],[.15,.064],[.146,.206],[.102,.295],[.087,.302],[.081,.272],[.1,.18],[0,.13]],blue);
  k.turned(g,-.14,.816,.70,[[.08,0],[.12,.038],[.142,.073],[.14,.09],[.126,.093],[.115,.064],[0,.044]],blue);
  // The dining light is a set of suspended flat metal blades, unlike the open
  // polygon bands over the main lounge or the bronze tubes in the show kitchen.
  const glow=new THREE.Group();g.add(glow);controls.pendants=glow;
  for(const [x,z,y,angle] of [[-.09,-.88,2.87,.24],[.08,.03,2.72,-.28],[-.06,.86,2.91,.19]]){
    const pend=group(g,x,z,angle);
    k.box(pend,0,y,0,.087,.165,1.04,bronze);
    const bulb=group(glow,x,z,angle);
    k.box(bulb,0,y-.084,0,.082,.014,1.025,k.finish('#fff0ce',.4,0,true));
    for(const end of [-.40,.40]) k.cylinder(pend,0,(3.78+y+.08)/2,end,.004,.004,3.78-y-.08,slate,6);
  }
  const size=40, data=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const dx=(x+.5)/size*2-1,dy=(y+.5)/size*2-1;
    data.set([255,216,151,Math.round(63*Math.max(0,1-dx*dx-dy*dy)**2)],4*(y*size+x));
  }
  const tex=new THREE.DataTexture(data,size,size);tex.colorSpace=THREE.SRGBColorSpace;tex.magFilter=THREE.LinearFilter;tex.needsUpdate=true;
  const pool=new THREE.Mesh(new THREE.PlaneGeometry(1.25,4.29),new THREE.MeshBasicMaterial({map:tex,transparent:true,depthWrite:false,toneMapped:false}));
  pool.position.y=.817;pool.rotation.x=-Math.PI/2;glow.add(pool);
}

function kitchen(k,root,f,controls) {
  const g=group(root,island.x,island.z);
  // Stone waterfalls cap both ends. The west side stays recessed to receive
  // the four saddle stools seen in the furnished kitchen photographs.
  k.box(g,0,.933,0,1.44,.114,3.66,f.stone);
  for(const t of [-1,1]) k.box(g,0,.459,t*1.77,1.44,.918,.12,f.stone);
  k.box(g,.15,.469,0,.90,.875,3.46,espresso);
  for(let i=0;i<5;i++) k.box(g,.61,.468,(i-2)*.66,.028,.77,.646,lacquer);
  k.box(g,.05,1.00,.80,.56,.014,.71,charcoal);
  for(const z of [.66,.99]) k.cylinder(g,.05,1.012,z,.10,.10,.013,slate);
  k.box(g,.10,.992,-.63,.49,.01,.62,'#373c3d');
  k.box(g,.10,.997,-.63,.415,.012,.536,'#58605c');
  const curve=new THREE.CatmullRomCurve3([[.40,1.0,-.62],[.40,1.25,-.62],[.36,1.35,-.62],[.24,1.36,-.62],[.17,1.28,-.62]]
    .map(p=>new THREE.Vector3(...p)));
  const faucet=k.geometry('gooseneck',()=>new THREE.TubeGeometry(curve,16,.020,8,false));
  k.mesh(g,faucet,k.finish(champagne,.31,.58),0,0,0);
  // Four saddles have wood slab legs and a concave seat skin.
  for(const stool of counterSeats) {
    const s=group(root,stool.x,stool.z,Math.PI/2);
    for(const x of [-.194,.194]) k.box(s,x,.325,0,.035,.65,.43,'#77644e');
    k.box(s,0,.17,-.115,.39,.030,.031,bronze);
    const saddle=k.geometry('saddle',()=>{
      const sp=new THREE.Shape();
      sp.moveTo(-.213,.698);sp.quadraticCurveTo(0,.576,.213,.698);sp.lineTo(.213,.666);
      sp.quadraticCurveTo(0,.546,-.213,.666);sp.closePath();
      const geo=new THREE.ExtrudeGeometry(sp,{depth:.43,bevelEnabled:false,curveSegments:8});geo.translate(0,0,-.215);return geo;
    });
    k.mesh(s,saddle,'#9a8e79',0,0,0);
  }
  // Matte smoked cabinetry wraps two integrated wall ovens and a coffee
  // station. Bronze seams pick up the suspended cluster above the island.
  const bank=group(root,cabinets.x,cabinets.z);
  k.box(bank,0,1.63,0,.62,3.25,5.02,'#343532');
  for(let i=0;i<7;i++) {
    const z=(i-3)*.702;
    k.box(bank,-.319,1.68,z,.034,3.08,.687,i%2?'#4f514a':'#454843');
    if(i===3 || i===4){
      for(const y of [1.09,1.68]) {
        k.box(bank,-.354,y,z,.055,.53,.645,charcoal);
        k.box(bank,-.384,y+.025,z,.012,.345,.55,k.finish('#334144',.23,.33));
        k.box(bank,-.408,y+.205,z,.038,.032,.536,champagne);
      }
    }
  }
  const kettle=k.turned(g,-.08,1.013,.76,[[.115,0],[.14,.026],[.129,.124],[.096,.15],[.04,.163]],k.finish('#9e9582',.28,.55));
  kettle.rotation.y=.22;
  const heat=new THREE.Group();g.add(heat);controls.kitchen=heat;
  const ring=k.geometry('induction-ring',()=>new THREE.TorusGeometry(.134,.009,6,28));
  k.mesh(heat,ring,k.finish('#e07f61',.6,0,true),-.08,1.023,.76).rotation.x=-Math.PI/2;
  const mist=new THREE.MeshBasicMaterial({color:'#f4f0e8',transparent:true,opacity:.50,depthWrite:false});
  for (const s of [-1,1]) {
    const plume=k.geometry('steam/'+s,()=>{
      const path=new THREE.CatmullRomCurve3([[0,0,0],[s*.027,.066,.014],[s*.016,.142,.027],[s*.067,.205,.055],[s*.10,.274,.018]]
        .map(p=>new THREE.Vector3(...p)));
      return new THREE.TubeGeometry(path,16,.008,5,false);
    });
    k.mesh(heat,plume,mist,-.08+s*.025,1.177,.76);
  }
  const chandelier=group(g,0,0);
  k.strut(chandelier,[0,2.91,-1.43],[0,2.91,1.43],.023,bronze);
  for(const [i,z] of [-1.28,-.87,-.46,-.04,.38,.81,1.23].entries()) {
    const off=i%2?.31:-.28;
    k.strut(chandelier,[0,2.91,z],[off,2.91,z],.016,bronze);
    k.cylinder(chandelier,off,2.88,z,.041,.041,.43,bronze,12);
    k.cylinder(chandelier,off,2.66,z,.032,.032,.008,k.finish('#ffdf9e',.5,0,true),12);
  }
  for(const z of [-1.08,.95]) k.cylinder(chandelier,0,3.35,z,.006,.006,.86,slate,6);
  for(const s of family) sofa(k,group(root,px(s.x),pz(s.y),s.a),s,f.linen);
  const last=greenChairs[3];chair(k,group(root,px(last[0]),pz(last[1]),last[2]),true);
  const familyRug=group(root,px(715),pz(336));k.box(familyRug,0,.009,0,3.96,.016,3.45,f.rug);
  const low=group(root,familyTable.x,familyTable.z);
  for(const [x,z,y,r] of [[-.21,-.06,.34,.40],[.24,.12,.27,.37]]){
    k.cylinder(low,x,y,z,r,r,.033,bronze,32);
    k.cylinder(low,x,y/2,z,.025,.036,y,slate,10);
  }
}

export function createHillsideSocial(){
  const root=new THREE.Group();
  root.name='Hillside · social';
  root.position.y=.18;
  const k=workshop(), f=createSocialFinishes(),controls={};
  livingRoom(k,root,f);
  fireScreen(k,root,f,controls);
  diningRoom(k,root,f,controls);
  kitchen(k,root,f,controls);
  for(const layer of Object.values(controls)) {batchStatic(layer);layer.visible=false;}
  batchStatic(root);
  controls.pendants.visible=true;
  root.userData.hillsideLightingRoot=true;
  root.userData.setSocialState=(key,on)=>{if(Object.hasOwn(controls,key)) controls[key].visible=Boolean(on);};
  root.userData.isSocialLightOn=key=>Boolean(controls[key]?.visible);
  k.release(root);
  return root;
}
