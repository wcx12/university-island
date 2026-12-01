import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {drawSheet} from './evening-studies-art.js';
import {palaceRoom} from './palace-layout.js';
import {addPalaceSalon} from './palace-salon.js';

const oak='#8a302d', edge='#492624', brass='#e2b768', teal='#337b73';
const lacquer='#a74137', jade='#9fc5ad', silk='#e4d6ad', ink='#1e4040';

function group(parent,name,x=0,y=0,z=0) {
  const node=new THREE.Group();
  node.name=name; node.position.set(x,y,z); parent.add(node);
  return node;
}

// Each moving part is batched around its own hinge or pivot. No room lights
// are added to the main island's lighting pass when the table lamp is on.
function roomKit() {
  const cube=new THREE.BoxGeometry(), ring=new THREE.TorusGeometry(1,.17,6,18);
  const geometries=new Set([cube,ring]), materials=new Map();
  function mesh(parent,geo,color,x,y,z) {
    if (!materials.has(color)) {
      materials.set(color,new THREE.MeshStandardMaterial({
        color,roughness:color===brass ? .32 : .58,metalness:color===brass ? .28 : 0,
      }));
    }
    const piece=new THREE.Mesh(geo,materials.get(color));
    piece.position.set(x,y,z); piece.castShadow=piece.receiveShadow=true;
    parent.add(piece);return piece;
  }
  function box(p,x,y,z,w,h,d,color) {
    const part=mesh(p,cube,color,x,y,z); part.scale.set(w,h,d);return part;
  }
  function cyl(p,x,y,z,top,bottom,height,color,sides=12) {
    const geo=new THREE.CylinderGeometry(top,bottom,height,sides);
    geometries.add(geo);return mesh(p,geo,color,x,y,z);
  }
  function turning(p,x,y,z,profile,color) {
    const line=profile.map(([radius,height])=>new THREE.Vector2(radius,height));
    const geo=new THREE.LatheGeometry(line,12);
    geometries.add(geo);return mesh(p,geo,color,x,y,z);
  }
  function molding(p,points,radius,color) {
    const path=new THREE.CatmullRomCurve3(points.map(v=>new THREE.Vector3(...v)));
    const geo=new THREE.TubeGeometry(path,points.length*3,radius,6,false);
    geometries.add(geo);return mesh(p,geo,color,0,0,0);
  }
  function loop(p,x,y,z,r,color) {
    const part=mesh(p,ring,color,x,y,z);part.rotation.x=-Math.PI/2;part.scale.setScalar(r);return part;
  }
  function release() {
    for(const geo of geometries) geo.dispose();
    for(const mat of materials.values()) mat.dispose();
  }
  return {box,cyl,turning,molding,loop,release};
}

function writingCorner(kit,furniture,seat,lamp) {
  const {box,cyl,turning,molding}=kit;
  // The front apron leaves the whole knee bay open under the writing surface.
  const legs=[[.072,0],[.086,.035],[.078,.072],[.049,.13],[.044,.44],[.063,.63],[.089,.69],[.089,.81]];
  for(const x of [-1.89,-1.21]) for(const z of [-2.27,-.73]) {
    turning(furniture,x,.18,z,legs,oak);
    cyl(furniture,x,.224,z,.086,.084,.017,brass);
    cyl(furniture,x,.865,z,.083,.081,.021,brass);
  }
  for(const x of [-1.91,-1.19]){
    box(furniture,x,.962,-1.50,.078,.10,1.59,oak);
    for(const side of [-1,1]) {
      const z=-1.50+side*.79;
      molding(furniture,[[x,.79,z],[x,.848,z-side*.08],[x,.844,z-side*.165],
        [x,.915,z-side*.28],[x,.925,z-side*.43]],.021,brass);
    }
  }
  for(const z of [-2.29,-.71]) box(furniture,-1.55,.945,z,.73,.13,.065,oak);
  box(furniture,-1.55,1.020,-1.50,.90,.112,1.79,edge);
  box(furniture,-1.55,1.057,-1.50,.894,.019,1.785,brass);
  box(furniture,-1.55,1.074,-1.50,.875,.020,1.768,lacquer);
  box(furniture,-1.55,1.087,-1.45,.645,.006,1.12,brass);
  box(furniture,-1.55,1.091,-1.45,.612,.005,1.081,teal);
  for(const [i,cover] of [ink,'#ad593d','#377466'].entries()) {
    const book=group(furniture,'Thread-bound volume',-1.55,1.088+i*.052,-2.145);
    book.rotation.y=.08-i*.069;
    box(book,0,.022,0,.32,.042,.35,silk);
    box(book,0,.046,0,.334,.009,.365,cover);
    for(const z of [-.109,0,.109]) box(book,-.136,.052,z,.054,.006,.012,brass);
    box(book,.085,.052,-.056,.047,.004,.124,silk);
  }
  // The horseshoe crest arches around the backpack, with the splat behind it.
  const chairLeg=[[.041,0],[.05,.025],[.038,.065],[.029,.31],[.048,.40],[.049,.47]];
  for(const x of [-.28,.23]) for(const z of [-.285,.285]) {
    turning(seat,x,0,z,chairLeg,edge);
    cyl(seat,x,.033,z,.047,.048,.017,brass);
  }
  box(seat,-.03,.446,0,.663,.062,.704,oak);
  box(seat,-.03,.486,0,.654,.025,.695,brass);
  box(seat,-.03,.522,0,.625,.056,.665,teal);
  for(const z of [-.316,.316]) {
    molding(seat,[[-.28,.47,z],[-.45,.66,z],[-.493,.94,z],[-.51,1.106,z]],.029,oak);
  }
  box(seat,-.55,.813,0,.044,.59,.157,oak);
  box(seat,-.523,.857,0,.012,.288,.116,jade);
  const crest=[[-.48,1.00,-.399],[-.51,1.10,-.333],[-.56,1.143,-.18],[-.58,1.18,0],
    [-.56,1.143,.18],[-.51,1.10,.333],[-.48,1.00,.399]];
  molding(seat,crest,.043,oak);
  molding(seat,crest.map(([x,y,z])=>[x+.023,y+.026,z]),.011,brass);

  // An eight-sided silk lantern stands over a turned celadon pedestal.
  turning(lamp,0,0,0,[[.111,0],[.134,.018],[.134,.038],[.093,.048],[.057,.076],
    [.074,.125],[.042,.167],[.034,.226],[.109,.236]],teal);
  cyl(lamp,0,.035,0,.134,.134,.012,brass);
  cyl(lamp,0,.245,0,.132,.095,.036,brass,8);
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    cyl(lamp,.123*Math.sin(a),.391,.123*Math.cos(a),.009,.009,.267,brass,6);
  }
  cyl(lamp,0,.531,0,.121,.148,.032,brass,8);
  cyl(lamp,0,.563,0,.040,.13,.050,teal,8);
  turning(lamp,0,.589,0,[[.021,0],[.032,.026],[.012,.055],[0,.073]],brass);
}

function palaceDoor({box,cyl,loop},door) {
  box(door,.88,1.19,0,1.76,2.38,.08,oak);
  for(const side of [-1,1]) {
    box(door,.88,1.19,side*.043,1.61,2.25,.010,lacquer);
    for(const x of [.146,1.614]) box(door,x,1.19,side*.052,.024,2.09,.011,brass);
    for(const y of [.149,1.11,2.23]) box(door,.88,y,side*.053,1.49,.029,.013,brass);
    box(door,.88,1.69,side*.055,1.18,.866,.015,ink);
    box(door,.88,1.69,side*.066,1.10,.785,.009,teal);
    const crest=loop(door,.88,1.69,side*.078,.222,brass);
    crest.rotation.x=0;
    for(const x of [.414,1.346]) for(const y of [1.37,2.01]){
      box(door,x,y,side*.075,.113,.018,.015,brass);
      box(door,x,y+(y<1.69?.045:-.045),side*.075,.018,.104,.015,brass);
    }
    for(const rowHeight of [.38,.65,.92]) for(const x of [.37,.7,1.03,1.36]){
      const stud=cyl(door,x,rowHeight,side*.059,.029,.036,.016,brass,10);
      stud.rotation.x=side*Math.PI/2;
    }
    const boss=cyl(door,1.49,1.30,side*.072,.072,.079,.023,brass);
    boss.rotation.x=side*Math.PI/2;
    const knocker=loop(door,1.49,1.222,side*.082,.069,brass);
    knocker.rotation.x=0;
  }
}

function makeDeskItem(kit,parent,name) {
  const {box,loop}=kit;
  if(name==='ticket') {
    box(parent,0,0,0,.27,.016,.44,'#ecb36f');
    box(parent,0,.01,-.14,.27,.004,.067,'#9a513d');
    for(const z of [-.04,0,.04]) box(parent,0,.01,z,.18,.003,.009,edge);
    for(let i=0;i<5;i++) box(parent,-.102+i*.05,.01,.105,.025,.003,.007,edge);
  } else if(name==='leaf') {
    const blade=new THREE.Shape();
    blade.moveTo(0,-.20);blade.quadraticCurveTo(-.23,-.04,-.025,.22);
    blade.quadraticCurveTo(.217,.076,0,-.20);
    const face=new THREE.ShapeGeometry(blade);
    const leaf=new THREE.Mesh(face,new THREE.MeshStandardMaterial({color:'#b88643',side:THREE.DoubleSide}));
    leaf.rotation.x=-Math.PI/2;parent.add(leaf);
    box(parent,-.003,.005,.009,.012,.008,.46,edge).rotation.y=.04;
  } else {
    loop(parent,-.072,.015,0,.070,brass);
    box(parent,.075,.018,0,.23,.023,.034,brass);
    box(parent,.136,.018,.026,.029,.023,.083,brass);
    box(parent,.181,.018,.018,.027,.023,.066,brass);
  }
}

// Lay the actual sheet from the lecture hall on the desk, with the same
// lettering and chosen route that were drawn at the discussion board.
function deskPaper(parent,lang) {
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=410;
  const context=canvas.getContext('2d'), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.59,.59*410/640),
    new THREE.MeshBasicMaterial({map,toneMapped:false}));
  mesh.position.set(-1.56,1.112,-1.46); mesh.rotation.order='YXZ';
  mesh.rotation.y=-1.50;mesh.rotation.x=-Math.PI/2;parent.add(mesh);
  const t=(en,zh)=>lang==='zh'?zh:en;
  let revision='';
  return function paint(state) {
    mesh.visible=state.deskItem==='sketch' || state.deskItem==='annotated';
    if (!mesh.visible) return;
    const route=state.deskItem==='annotated'?(state.deskPath || state.draftPath || 'DCAB'):'';
    const next=state.deskItem+route;
    if (revision===next) return;
    drawSheet(context,t,state.deskItem,false,[...route]);
    map.needsUpdate=true;revision=next;
  };
}

function lightPool() {
  const size=48, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++){
    const offset=4*(y*size+x);
    const r=Math.hypot((x+.5)/size*2-1,(y+.5)/size*2-1);
    pixels.set([255,218,142,Math.round(140*Math.max(0,1-r)**1.1)],offset);
  }
  const map=new THREE.DataTexture(pixels,size,size);
  map.colorSpace=THREE.SRGBColorSpace;map.magFilter=map.minFilter=THREE.LinearFilter;
  map.needsUpdate=true;
  const patch=new THREE.Mesh(new THREE.PlaneGeometry(.78,1.04),
    new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
  patch.rotation.x=-Math.PI/2;return patch;
}

export function createEveningRoomArt(scene,home,lang='zh') {
  const root=group(scene,'Home · evening room',home.x,0,home.z);
  const furniture=group(root,'Writing corner');
  const door=group(root,'Opening front door',palaceRoom.hinge,.19,palaceRoom.hingeZ);
  door.scale.x=palaceRoom.leafWidth/1.76;
  const seat=group(root,'Study chair',palaceRoom.chair.x,.18,palaceRoom.chair.z);
  const lamp=group(root,'Table lamp',-1.50,1.084,-.91);
  const luggage=group(root,'Graduation case',-2.45,.18,-3.03);
  const kit=roomKit(), {box,cyl}=kit;
  palaceDoor(kit,door);
  writingCorner(kit,furniture,seat,lamp);
  // The open case shows its brocade lining between four separate lacquered walls.
  for(const x of [-.48,.48]) for(const z of [-.176,.176]) {
    kit.turning(luggage,x,0,z,[[.043,0],[.052,.025],[.032,.065],[.04,.23],[.056,.30]],oak);
  }
  box(luggage,0,.318,0,1.14,.052,.455,edge);
  box(luggage,0,.348,0,1.119,.016,.448,brass);
  box(luggage,0,.364,0,1.096,.024,.435,oak);
  box(luggage,0,.392,0,.855,.035,.376,lacquer);
  box(luggage,0,.413,0,.797,.012,.315,'#be9560');
  for(const z of [-.173,.173]) box(luggage,0,.493,z,.854,.212,.029,oak);
  for(const x of [-.415,.415]) box(luggage,x,.494,0,.028,.214,.351,oak);
  for(const x of [-.376,-.265,.265,.376]) box(luggage,x,.493,.191,.028,.208,.011,brass);
  box(luggage,0,.515,.197,.165,.101,.016,brass);
  box(luggage,0,.512,.207,.070,.055,.011,ink);
  const lid=group(root,'Hinged luggage lid',-2.45,.782,-3.215);
  box(lid,0,.025,.185,.858,.051,.377,lacquer);
  box(lid,0,.053,.185,.804,.010,.330,brass);
  box(lid,0,.060,.185,.780,.008,.305,oak);
  const inlay=kit.loop(lid,0,.065,.185,.078,brass);
  inlay.scale.x*=1.45;
  for(const x of [-.265,.265]) box(lid,x,.067,.185,.027,.010,.368,brass);
  for(const x of [-.295,.295]) {
    const hinge=cyl(lid,x,0,0,.025,.025,.119,brass,10);
    hinge.rotation.z=Math.PI/2;
  }
  const props={};
  for(const name of ['ticket','leaf','key']) {
    props[name]=group(root,name,-1.56,1.107,-1.46);
    props[name].rotation.y=-.19;
    makeDeskItem(kit,props[name],name);
  }
  // Consolidate source pieces and release the transient geometry.
  const leaf=props.leaf.children.find(p=>p.geometry?.type==='ShapeGeometry');
  for(const part of [furniture,seat,door,lamp,luggage,lid,...Object.values(props)]) batchStatic(part);
  leaf.geometry.dispose();leaf.material.dispose();kit.release();
  const eastWall=addPalaceSalon(root);
  const exterior=scene.getObjectByName('Home · exterior cutaway');
  const pool=lightPool();pool.position.set(-1.56,1.100,-1.21);root.add(pool);
  const paintPaper=deskPaper(root,lang);
  const shade=new THREE.Mesh(new THREE.CylinderGeometry(.120,.120,.26,8),
    new THREE.MeshStandardMaterial({color:silk,roughness:.9,emissive:'#ffcf80',emissiveIntensity:0}));
  shade.position.y=.391;lamp.add(shade);
  let initialized=false, previousItem;
  function update(state,dt=0,reduced=false) {
    eastWall.visible=exterior?.visible!==false;
    const instant=!initialized || reduced || dt<=0;
    const blend=instant?1:1-Math.exp(-Math.min(dt,.2)*8);
    const open=state.door?palaceRoom.openAngle:0, caseAngle=state.packingOpen?-1.31:0;
    door.rotation.y=THREE.MathUtils.lerp(door.rotation.y,open,blend);
    lid.rotation.x=THREE.MathUtils.lerp(lid.rotation.x,caseAngle,blend);
    shade.material.emissiveIntensity=state.lamp?1.25:0;
    pool.visible=Boolean(state.lamp);
    if(!initialized || previousItem!==state.deskItem) {
      previousItem=state.deskItem;
      for(const [name,object] of Object.entries(props)) object.visible=name===previousItem;
    }
    paintPaper(state);
    initialized=true;
  }
  function dispose() {
    const geometries=new Set(), materials=new Set(), textures=new Set();
    root.traverse(node=>{if(node.geometry) geometries.add(node.geometry);if(node.material) materials.add(node.material);});
    for(const geo of geometries) geo.dispose();
    for(const mat of materials) {if(mat.map) textures.add(mat.map);mat.dispose();}
    for(const map of textures) map.dispose();
    root.removeFromParent();
  }
  // Keep the lid clickable even when it swings beyond the body of the case.
  luggage.attach(lid);
  return {root,door,lamp,seat,luggage,update,dispose};
}
