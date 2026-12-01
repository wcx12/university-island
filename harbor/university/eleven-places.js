import * as THREE from 'three';
import { batchStatic } from '../batch.js';
import { addElevenCourt, courtFixtures } from './eleven-court.js';

const court = {x:-37, z:20}, canteen = {x:-22, z:22};
const table = {x:-1.65, z:2.55, top:.92};
const point = (x,z) => ({x,z});
const host = (x,z,yaw) => ({x,z,y:-.009,yaw});
export const elevenPlots = {
  court:{stand:point(-36,22.2),host:host(-38.25,21.75,1.37),pin:{x:-38.25,y:2.2,z:21.75}},
  gym:{stand:point(-43.55,21.35),host:host(-45.15,20.7,1.18),pin:{x:-45.15,y:2.2,z:20.7}},
  canteen:{stand:point(-22.08,25.2),host:host(-25.18,24.45,1.51),pin:{x:-23.65,y:1.65,z:24.55}},
};
const pendulumFrame = {x:-43.4,z:.10,halfX:1.85,halfZ:.375};
const occupied = [
  {x:-39.1,z:20,halfX:8.15,halfZ:5.6},
  {x:-22,z:21.5,halfX:4.2,halfZ:5.2},
  {...pendulumFrame,halfX:2.7,halfZ:1.9},
];

export function elevenPlacesReserve(x,z,r=0) {
  return occupied.some(area=>{
    const dx=Math.max(0,Math.abs(x-area.x)-area.halfX);
    const dz=Math.max(0,Math.abs(z-area.z)-area.halfZ);
    return dx*dx+dz*dz <= r*r;
  });
}

export function elevenPlaceObstacles() {
  const center=(origin,part)=>({...part,x:origin.x+part.x,z:origin.z+part.z});
  const canteenFixtures=[
    {x:0,z:-2.06,halfX:3.64,halfZ:1.95},
    {x:table.x,z:table.z,halfX:1.0,halfZ:.48},
    ...[-1,1].map(side=>({x:table.x+.16,z:table.z+side*.98,halfX:.49,halfZ:.19})),
  ];
  return [pendulumFrame,...courtFixtures.map(f=>center(court,f)),...canteenFixtures.map(f=>center(canteen,f))];
}

// Each venue is batched before placement so its meshes can be culled independently.
// The tray gets its own batch so every skewer moves along with the plate.
export function createVenueKit() {
  const colors=new Map(), geometries=new Set(), signMats=[], textures=[];
  const cube=new THREE.BoxGeometry(), up=new THREE.Vector3(0,1,0), along=new THREE.Vector3();
  const cylinders=new Map();
  function mesh(group,geo,color,x=0,y=0,z=0) {
    if (!colors.has(color)) colors.set(color,new THREE.MeshStandardMaterial({color,roughness:.82}));
    const part=new THREE.Mesh(geo,colors.get(color));
    part.position.set(x,y,z); part.castShadow=part.receiveShadow=true;
    group.add(part); geometries.add(geo); return part;
  }
  function box(g,x,y,z,w,h,d,c) {
    const part=mesh(g,cube,c,x,y,z);
    part.scale.set(w,h,d); return part;
  }
  function cyl(g,x,y,z,rt,rb,h,c,n=12) {
    const size=Math.max(.001,rt,rb), key=[rt/size,rb/size,n].join('/');
    if (!cylinders.has(key)) cylinders.set(key,new THREE.CylinderGeometry(rt/size,rb/size,1,n));
    const part=mesh(g,cylinders.get(key),c,x,y,z);
    part.scale.set(size,h,size); return part;
  }
  function beam(g,a,b,r,c) {
    along.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const part=cyl(g,(a[0]+b[0])*.5,(a[1]+b[1])*.5,(a[2]+b[2])*.5,r,r,along.length(),c,8);
    part.quaternion.setFromUnitVectors(up,along.normalize()); return part;
  }
  function sign(g,text,x,y,z,w,h,bg,fg) {
    const canvas=document.createElement('canvas');
    canvas.width=768; canvas.height=Math.max(56,Math.round(768*h/w));
    const ctx=canvas.getContext('2d');
    ctx.fillStyle=bg; ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillStyle=fg;
    ctx.font='bold '+Math.round(canvas.height*.68)+'px "Microsoft YaHei","PingFang SC",Arial,sans-serif';
    ctx.fillText(text,canvas.width/2,canvas.height*.525,canvas.width*.91);
    const map=new THREE.CanvasTexture(canvas); map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
    const mat=new THREE.MeshBasicMaterial({map});
    const geo=new THREE.PlaneGeometry(w,h), part=new THREE.Mesh(geo,mat);
    part.position.set(x,y,z); g.add(part); geometries.add(geo); textures.push(map); signMats.push(mat);
    return part;
  }
  return {box,cyl,beam,mesh,sign,textures,release(){
    for (const geo of geometries) geo.dispose();
    for (const mat of [...colors.values(),...signMats]) mat.dispose();
  }};
}

function addCanteen(kit,g,lang) {
  const {box,cyl,beam,sign}=kit;
  const cream='#edd9af', roof='#455f59', dark='#36514c', tile='#b77151', jade='#68917c';
  const elm='#bb865d', steel='#748f86', rim='#cbd0b7';
  box(g,0,-.043,.12,7.92,.068,8.75,'#cfba95');
  // The open serving window looks into the kitchen across individual food pans.
  box(g,0,1.46,-3.81,7.22,2.91,.28,tile);
  for (const x of [-3.49,3.49]) box(g,x,1.45,-2.05,.28,2.90,3.76,tile);
  for (const side of [-1,1]) for(const z of [-2.83,-1.41]) {
    box(g,side*3.645,1.74,z,.06,1.26,.99,cream);
    box(g,side*3.682,1.75,z,.032,1.11,.85,'#577777');
    box(g,side*3.701,1.93,z,.025,.045,.85,'#b7c9b6');
    box(g,side*3.712,1.75,z,.024,1.11,.044,dark);
    box(g,side*3.68,1.11,z,.19,.076,1.09,'#c09b76');
  }
  box(g,0,1.3,-3.64,6.64,2.16,.055,'#efdcb2');
  box(g,0,2.72,-2.07,7.23,.32,3.90,cream);
  for (const x of [-3.52,1.28,3.52]) box(g,x,1.43,-.31,.21,2.86,.34,cream);
  box(g,0,.53,-.34,7.18,1.06,.48,'#8c664f');
  for (let i=0;i<6;i++) box(g,-2.96+i*1.186,.60,-.085,1.14,.71,.045,tile);
  box(g,0,1.065,-.30,7.32,.12,.72,rim);
  box(g,0,.17,-.068,7.2,.16,.08,'#955d46');
  box(g,0,2.93,-2.06,7.75,.22,4.26,roof);
  box(g,0,3.055,-2.06,7.36,.07,3.91,'#8a9d87');
  box(g,0,3.20,-2.20,5.41,.28,1.30,'#586c62');
  box(g,0,3.39,-2.20,5.66,.12,1.50,roof);
  for (let x=-2.1;x<=2.11;x+=.7) box(g,x,3.21,-1.535,.46,.11,.035,'#b9bf9f');

  // An enamel fascia above the fabric sunshade stays visible from the court.
  box(g,-.52,2.85,-.006,5.34,.72,.23,dark);
  sign(g,lang==='zh'?'学校食堂':'Campus Canteen',-.52,2.85,.116,5.12,.56,dark,'#ffedbd');
  for (const x of [-2.98,1.93]) for(const y of [2.60,3.10]) cyl(g,x,y,.126,.037,.037,.014,'#cdae74',8).rotation.x=Math.PI/2;
  for (let i=0;i<13;i++) {
    const x=-3.4+i*.5665, color=i%2? '#82a08b':'#e3d5ad';
    box(g,x,2.37,.08,.568,.079,1.46,color).rotation.x=.20;
    box(g,x,2.18,.795,.568,.17,.049,color);
  }
  for (const x of [-3.35,3.35]) beam(g,[x,1.91,-.23],[x,2.20,.69],.035,dark);

  for (const x of [-2.13,-.37]) {
    cyl(g,x,2.39,-1.44,.024,.024,.54,dark,8);
    cyl(g,x,2.10,-1.44,.083,.23,.16,'#db9762',12);
    cyl(g,x,2.008,-1.44,.201,.201,.02,'#fff0bd',12);
  }
  box(g,-.70,.93,-2.42,5.06,.16,1.05,steel);
  for (let i=0;i<4;i++) {
    const x=-2.44+i*.94;
    box(g,x,1.119,-.34,.84,.056,.51,'#818f7e');
    box(g,x,1.156,-.34,.731,.026,.421,'#594939');
    for(let j=0;j<5;j++) {
      const dish=['#d59940','#8c9e60','#c57640','#d5bb88'][i];
      cyl(g,x+(j%3-1)*.17,1.18+(j%2)*.01,-.32+(j>2?.08:-.07),.076,.095,.079,dish,7);
    }
  }
  for (let j=0;j<4;j++) cyl(g,1.91,1.17+j*.041,-.32,.19,.11,.097,'#f3e9d1');
  for (let j=0;j<3;j++) cyl(g,2.34,1.17+j*.041,-.34,.18,.10,.097,'#e7e4cf');
  // Narrow light strips on the dark refrigerator glass read across the yard.
  box(g,2.80,1.72,-1.27,1.01,1.23,.66,'#bfc8b5');
  box(g,2.80,1.73,-.922,.82,.91,.05,'#466b66');
  box(g,2.80,1.76,-.889,.026,.86,.021,rim);
  for(const y of [1.54,1.88]) box(g,2.80,y,-.885,.77,.025,.023,'#9aa992');

  const {x,z,top}=table;
  for (const side of [-1,1]) {
    for (const end of [-1,1]) box(g,x+end*.77,.43,z+side*.31,.073,.85,.075,steel);
    box(g,x,.12,z+side*.31,1.68,.08,.08,dark);
  }
  box(g,x,top-.074,z,2.00,.13,.95,'#806049');
  for (let i=0;i<4;i++) box(g,x,top-.019,z-.345+i*.23,2.02,.038,.211,elm);
  for (const side of [-1,1]) {
    const sx=x+.16, sz=z+side*.98;
    box(g,sx,.475,sz,.98,.10,.37,elm);
    for (const end of [-1,1]) box(g,sx+end*.33,.23,sz,.065,.46,.21,dark);
  }
  // A tea cup and chopsticks keep the second place clear for Eleven's tray.
  cyl(g,x+.71,top+.084,z-.379,.085,.068,.167,'#d5cba6');
  cyl(g,x+.71,top+.171,z-.379,.068,.068,.005,'#926644');
  for (const dz of [-.022,.022]) beam(g,[x+.22,top+.013,z+.420+dz],[x+.84,top+.013,z+.409+dz],.011,'#634533');
}

function addSkewers(kit,g) {
  const {box,cyl,beam,mesh}=kit;
  box(g,0,.027,0,.94,.045,.59,'#a5b4aa');
  for (const x of [-.47,.47]) box(g,x,.053,0,.032,.055,.61,'#d1d5c6');
  for (const z of [-.295,.295]) box(g,0,.053,z,.92,.055,.034,'#d1d5c6');
  const cubeOfMeat=new THREE.DodecahedronGeometry(1);
  for (let row=0;row<4;row++) {
    const z=-.19+row*.121, skew=(row%2?1:-1)*.025;
    beam(g,[-.45,.086,z+skew],[.42,.086,z-skew],.011,'#c8a163');
    for (let i=0;i<4;i++) {
      const color=['#ac6039','#c17d41','#c09150','#955539'][(i+row)%4];
      const meat=mesh(g,cubeOfMeat,color,-.226+i*.14,.112,z+skew*(.54-i*.25));
      meat.scale.set(.091,.061,.071+(i%2)*.008);
      meat.rotation.set(row*.43,i*.72-row*.28,i*row*.26);
      if ((row+i)%3===0) box(g,meat.position.x+.012,.162,meat.position.z,.040,.006,.024,'#77472d');
    }
  }
  cyl(g,.36,.083,.188,.059,.045,.052,'#e3d6ae',12);
  cyl(g,.36,.113,.188,.046,.046,.008,'#954e34',12);
}

function addLunchTray(kit,g) {
  const {box,mesh}=kit, steel='#a4b8ad', edge='#d8dfcc';
  box(g,0,.019,0,.76,.038,.51,steel);
  for(const x of [-.38,.38]) box(g,x,.046,0,.026,.066,.52,edge);
  for(const z of [-.255,.255]) box(g,0,.046,z,.76,.066,.025,edge);
  box(g,.011,.052,0,.023,.055,.49,edge);
  box(g,.197,.052,.041,.35,.055,.022,edge);
  const grain=new THREE.IcosahedronGeometry(1,1), leaf=new THREE.IcosahedronGeometry(1,0);
  // A serving of rice fills the large compartment; a few grains break its silhouette.
  const mound=mesh(g,grain,'#ebe2c6',-.184,.067,-.015);
  mound.scale.set(.147,.108,.174);
  for(let i=0;i<9;i++){
    const a=i*2.39, r=.035+.051*Math.sqrt(i/8);
    const p=mesh(g,leaf,i%3?'#fff0d4':'#e0d5b5',-.184+r*Math.cos(a),.16-i*.004,-.015+r*Math.sin(a));
    p.scale.set(.014,.009,.021); p.rotation.y=a;
  }
  for(let i=0;i<4;i++){
    const x=.091+.061*i, z=-.063-.036*(i%2);
    const stem=box(g,x,.061,z,.021,.020,.127,'#b7c983');
    stem.rotation.y=(i-1.5)*.25;
    const green=mesh(g,leaf,i%2?'#5c8a4b':'#749944',x+.008,.082,z-.061);
    green.scale.set(.044,.027,.076); green.rotation.y=stem.rotation.y-.19;
  }
  for(let i=0;i<4;i++){
    const side=mesh(g,leaf,i%2?'#c28b46':'#b16c42',.111+(i%2)*.111,.073,.117+Math.floor(i/2)*.065);
    side.scale.set(.055,.034,.042); side.rotation.y=i*.64;
  }
}

export function createElevenPlaces(scene,lang) {
  const kit=createVenueKit(), yard=new THREE.Group(), dining=new THREE.Group(), tray=new THREE.Group(), lunchTray=new THREE.Group();
  yard.name='Eleven · half court and gym'; dining.name='Eleven · campus canteen'; tray.name='Skewer tray'; lunchTray.name='Eleven · divided lunch tray';
  const hoop=addElevenCourt(kit,yard,lang);
  addCanteen(kit,dining,lang); addSkewers(kit,tray); addLunchTray(kit,lunchTray);
  const groups=[yard,dining,tray,lunchTray];
  for (const g of groups) batchStatic(g);
  kit.release();
  yard.position.set(court.x,0,court.z); dining.position.set(canteen.x,0,canteen.z);
  dining.add(tray); scene.add(yard,dining,lunchTray);
  const lunchSeat=new THREE.Vector3(canteen.x+table.x-.51,table.top+.004,canteen.z+table.z-.02);
  lunchTray.position.set(elevenPlots.canteen.host.x+.40,1.04,elevenPlots.canteen.host.z);
  lunchTray.visible=false;
  hoop.x+=court.x; hoop.z+=court.z;
  function updateMeal(progress) {
    tray.position.set(table.x+.44*progress,table.top+.004,table.z+.036*progress);
    tray.rotation.y=.09-.16*progress;
  }
  updateMeal(0);
  return {hoop,tray,lunchTray,lunchSeat,updateMeal,dispose(){
    for (const g of [yard,dining,lunchTray]) {
      g.traverse(node=>{if(node.isMesh){node.geometry.dispose();node.material.dispose();}});
      g.removeFromParent();
    }
    for(const map of kit.textures) map.dispose();
  }};
}
