import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {drawSheet} from './evening-studies-art.js';
import {hillsideHome} from './hillside-layout.js';
import {studyKit,furnishStudy,makeEntrance,makeTravelCase} from './hillside-study-art.js';

const edge='#493f36',brass='#bc9c64';

function group(parent,name,x=0,y=0,z=0) {
  const node=new THREE.Group();
  node.name=name;node.position.set(x,y,z);parent.add(node);return node;
}

function makeDeskItem(kit,parent,name) {
  const {box,loop}=kit;
  if(['wolf','sun','eleven','routeSlip','graphCopy'].includes(name)) {
    const ink={wolf:'#254f54',sun:'#aa4530',eleven:'#b26337',routeSlip:'#527562',graphCopy:'#31566a'}[name];
    box(parent,0,0,0,.38,.012,.30,'#f7ebc8');
    box(parent,0,.01,-.10,.34,.007,.036,ink);
    if(name==='eleven') {
      box(parent,0,.01,.02,.31,.005,.17,'#659795');
      for(const x of [-.07,.07]){box(parent,x,.017,.04,.083,.008,.087,ink);box(parent,x,.017,-.026,.053,.008,.051,'#deb189');}
    } else for(let i=0;i<3;i++) box(parent,-.02,.011,-.034+i*.052,.27-i*.042,.006,.013,ink);
  } else if(name==='ticket') {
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
function deskPaper(parent,x,z,lang) {
  const canvas=document.createElement('canvas');
  canvas.width=640;canvas.height=410;
  const context=canvas.getContext('2d'), map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=4;
  const mesh=new THREE.Mesh(new THREE.PlaneGeometry(.59,.59*410/640),
    new THREE.MeshBasicMaterial({map,toneMapped:false}));
  mesh.position.set(x,1.104,z); mesh.rotation.order='YXZ';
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
  const study=group(root,'Hillside · executive office');
  const furniture=group(study,'Oak executive desk and bronze shelving');
  const door=group(root,'Opening front door',hillsideHome.hinge,.19,hillsideHome.hingeZ);
  const seat=group(study,'Study chair',hillsideHome.chair.x,.18,hillsideHome.chair.z);
  const deskX=-4.04,deskZ=-1.80;
  const lamp=group(study,'Table lamp',deskX+.27,1.084,deskZ+.91);
  const luggage=group(study,'Graduation case',-5.18,.18,-3.40);
  const lid=group(luggage,'Hinged luggage lid',0,.535,-.18);
  const kit=studyKit();
  makeEntrance(kit,door,hillsideHome.leafWidth);
  furnishStudy(kit,furniture,seat,lamp,deskX,deskZ);
  makeTravelCase(kit,luggage,lid);
  const props={};
  for(const name of ['ticket','leaf','key','wolf','sun','eleven','routeSlip','graphCopy']) {
    props[name]=group(study,name,deskX-.04,1.103,deskZ);
    props[name].rotation.y=-.19;makeDeskItem(kit,props[name],name);
  }
  // Batch the moving lid on its own pivot before consolidating the shell.
  // Temporarily remove it so the body's geometry cannot swallow its hinge.
  luggage.remove(lid);
  const leaf=props.leaf.children.find(p=>p.geometry?.type==='ShapeGeometry');
  for(const part of [furniture,seat,door,lamp,luggage,lid,...Object.values(props)]) batchStatic(part);
  luggage.add(lid);
  leaf.geometry.dispose();leaf.material.dispose();kit.release();

  const pool=lightPool();pool.position.set(deskX+.04,1.095,deskZ+.66);study.add(pool);
  const paintPaper=deskPaper(study,deskX-.04,deskZ,lang);
  const diffuser=new THREE.Mesh(new THREE.BoxGeometry(.063,.012,.255),
    new THREE.MeshStandardMaterial({color:'#d8d5c1',roughness:.52,emissive:'#ffcf86'}));
  diffuser.position.set(-.187,.424,0);lamp.add(diffuser);
  let initialized=false,previousItem;
  function update(state,dt=0,reduced=false) {
    const blend=!initialized||reduced||dt<=0 ? 1 : 1-Math.exp(-Math.min(dt,.2)*8);
    door.rotation.y=THREE.MathUtils.lerp(door.rotation.y,state.door?hillsideHome.openAngle:0,blend);
    lid.rotation.x=THREE.MathUtils.lerp(lid.rotation.x,state.packingOpen?-1.31:0,blend);
    diffuser.material.emissiveIntensity=state.lamp?1.45:0;
    pool.visible=Boolean(state.lamp);
    if(!initialized||previousItem!==state.deskItem) {
      previousItem=state.deskItem;
      for(const [name,object] of Object.entries(props)) object.visible=name===previousItem;
    }
    paintPaper(state);initialized=true;
  }
  function dispose() {
    const geometries=new Set(),materials=new Set(),textures=new Set();
    root.traverse(node=>{
      if(node.geometry) geometries.add(node.geometry);
      if(node.material) materials.add(node.material);
    });
    for(const geo of geometries) geo.dispose();
    for(const mat of materials) {if(mat.map) textures.add(mat.map);mat.dispose();}
    for(const texture of textures) texture.dispose();
    root.removeFromParent();
  }
  return {root,study,door,lamp,seat,luggage,update,dispose};
}
