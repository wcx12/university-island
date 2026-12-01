import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {drawSheet} from './evening-studies-art.js';

const oak='#a06b43', edge='#684734', brass='#c99857', teal='#557d70';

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
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.81}));
    const piece=new THREE.Mesh(geo,materials.get(color));
    piece.position.set(x,y,z); piece.castShadow=piece.receiveShadow=true;
    parent.add(piece);return piece;
  }
  function box(p,x,y,z,w,h,d,color) {
    const part=mesh(p,cube,color,x,y,z); part.scale.set(w,h,d);return part;
  }
  function cyl(p,x,y,z,top,bottom,height,color) {
    const geo=new THREE.CylinderGeometry(top,bottom,height,12);
    geometries.add(geo);return mesh(p,geo,color,x,y,z);
  }
  function loop(p,x,y,z,r,color) {
    const part=mesh(p,ring,color,x,y,z);part.rotation.x=-Math.PI/2;part.scale.setScalar(r);return part;
  }
  function release() {
    for(const geo of geometries) geo.dispose();
    for(const mat of materials.values()) mat.dispose();
  }
  return {box,cyl,loop,release};
}

function writingCorner(kit,furniture,seat,lamp) {
  const {box,cyl}=kit;
  // The open side faces the chair, with a shallow drawer beneath the front edge.
  for(const x of [-1.90,-1.19]) for(const z of [-2.25,-.77]) {
    box(furniture,x,.59,z,.072,.82,.072,edge);
  }
  box(furniture,-1.55,1.035,-1.50,.90,.09,1.72,oak);
  box(furniture,-1.54,.92,-1.98,.76,.14,.55,'#b78457');
  box(furniture,-1.934,.92,-1.98,.04,.03,.18,brass);
  box(furniture,-1.54,1.082,-1.43,.61,.008,.89,'#516a5d');
  for(const [i,cover] of ['#af6051','#6d8c89','#d4b47e'].entries()) {
    const book=group(furniture,'Paperback',-1.55,1.108+i*.067,-2.11);
    book.rotation.y=.08-i*.069;
    box(book,0,.017,0,.34,.043,.43,'#e6ceab');
    box(book,0,.042,0,.355,.012,.45,cover);
    box(book,.174,.016,0,.013,.061,.45,cover);
  }
  // The stripe and bound ends catch the light under the chair.
  box(furniture,-2.62,.191,-1.39,1.30,.018,1.64,'#9c6651');
  for(const z of [-2.11,-2.02,-.76,-.67]) box(furniture,-2.62,.202,z,1.29,.005,.029,'#d5ab81');
  for(const x of [-.20,.20]) for(const z of [-.217,.217]) {
    box(seat,x,.235,z,.055,.47,.055,edge);
  }
  box(seat,0,.48,0,.53,.077,.56,oak);
  box(seat,.015,.53,0,.45,.04,.49,teal);
  for(const z of [-.215,.215]) box(seat,-.296,.735,z,.047,.47,.048,edge).rotation.z=.34;
  box(seat,-.369,.91,0,.072,.15,.52,oak);
  box(seat,-.336,.79,0,.048,.033,.48,brass);

  cyl(lamp,0,.028,0,.114,.144,.056,'#485f57');
  cyl(lamp,0,.15,0,.018,.022,.22,brass);
  const arm=box(lamp,-.058,.315,0,.034,.17,.034,brass);arm.rotation.z=.59;
  cyl(lamp,-.11,.381,0,.081,.19,.175,'#567465');
  cyl(lamp,-.11,.30,0,.193,.19,.021,brass);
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
  const door=group(root,'Opening front door',-3.2,.32,1.14);
  const seat=group(root,'Study chair',-2.52,.18,-1.65);
  const lamp=group(root,'Table lamp',-1.50,1.084,-.91);
  const luggage=group(root,'Graduation case',-2.45,.18,-3.03);
  const kit=roomKit(), {box,cyl}=kit;
  box(door,.78,1.055,0,1.54,2.11,.087,teal);
  for(const side of [-1,1]) {
    box(door,.77,1.42,side*.049,1.14,.84,.021,'#c0ac84');
    box(door,.77,1.42,side*.063,1.02,.72,.015,'#8da69c');
    box(door,.77,.56,side*.047,1.12,.57,.025,'#47685f');
    box(door,1.37,1.01,side*.059,.075,.155,.034,brass);
    box(door,1.32,1.04,side*.102,.16,.034,.058,brass);
  }
  writingCorner(kit,furniture,seat,lamp);
  // Low slatted bench, canvas case and a hinged lid against the rear wall.
  for(const x of [-.49,.49]) for(const z of [-.179,.179]) box(luggage,x,.15,z,.07,.30,.08,edge);
  box(luggage,0,.341,0,1.14,.074,.46,oak);
  box(luggage,0,.467,0,.83,.18,.37,'#7c5841');
  box(luggage,0,.56,0,.75,.018,.31,'#d4b484');
  for(const x of [-.28,.28]) box(luggage,x,.467,.19,.051,.18,.013,'#d7a460');
  box(luggage,0,.453,.212,.176,.035,.056,'#533e31');
  const lid=group(root,'Hinged luggage lid',-2.45,.751,-3.214);
  box(lid,0,.033,.182,.83,.066,.375,'#a7774f');
  for(const x of [-.28,.28]) box(lid,x,.070,.182,.048,.012,.372,brass);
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
  const pool=lightPool();pool.position.set(-1.56,1.093,-1.21);root.add(pool);
  const paintPaper=deskPaper(root,lang);
  const bulb=new THREE.Mesh(new THREE.SphereGeometry(.078,10,8),
    new THREE.MeshBasicMaterial({color:'#ffedb5'}));
  bulb.position.set(-.11,.28,0);lamp.add(bulb);
  let initialized=false, previousItem;
  function update(state,dt=0,reduced=false) {
    const instant=!initialized || reduced || dt<=0;
    const blend=instant?1:1-Math.exp(-Math.min(dt,.2)*8);
    const open=state.door?1.56:0, caseAngle=state.packed && !state.packingOpen?0:-1.31;
    door.rotation.y=THREE.MathUtils.lerp(door.rotation.y,open,blend);
    lid.rotation.x=THREE.MathUtils.lerp(lid.rotation.x,caseAngle,blend);
    bulb.visible=pool.visible=Boolean(state.lamp);
    if(!initialized || previousItem!==state.deskItem) {
      previousItem=state.deskItem;
      for(const [name,object] of Object.entries(props)) object.visible=name===previousItem;
    }
    paintPaper(state);
    initialized=true;
  }
  function dispose() {
    const geometries=new Set(), materials=new Set();
    root.traverse(node=>{if(node.geometry) geometries.add(node.geometry);if(node.material) materials.add(node.material);});
    for(const geo of geometries) geo.dispose();
    for(const mat of materials) {mat.map?.dispose();mat.dispose();}
    root.removeFromParent();
  }
  // Keep the lid clickable even when it swings beyond the body of the case.
  luggage.attach(lid);
  return {root,door,lamp,seat,luggage,update,dispose};
}
