import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {parkBicycle} from './parked-bicycle.js';
import {addPalaceRoof,addDistantPalaceRoof} from './palace-roof.js';

const ivory='#f0e4c9', marble='#d7d7bb', ochre='#b8823a', gold='#f5ca6f';
const cinnabar='#a83f35', oxblood='#673332', jade='#397c77', ink='#254d51';

function frame(parent,x,y,z,yaw=0) {
  const node=new THREE.Group();
  node.position.set(x,y,z); node.rotation.y=yaw; parent.add(node);
  return node;
}

// A carved ruyi head with a curling cloud on each side, seen in relief over
// the front door and again under the high lantern windows.
function cloudRelief() {
  const s=new THREE.Shape();
  s.moveTo(-.68,0);
  s.quadraticCurveTo(-.47,.055,-.45,.17);
  s.quadraticCurveTo(-.43,.28,-.33,.245);
  s.quadraticCurveTo(-.225,.225,-.28,.13);
  s.quadraticCurveTo(-.11,.15,-.095,.32);
  s.quadraticCurveTo(0,.48,.095,.32);
  s.quadraticCurveTo(.11,.15,.28,.13);
  s.quadraticCurveTo(.225,.225,.33,.245);
  s.quadraticCurveTo(.43,.28,.45,.17);
  s.quadraticCurveTo(.47,.055,.68,0);
  s.quadraticCurveTo(.36,-.045,.20,.045);
  s.lineTo(0,-.07); s.lineTo(-.20,.045);
  s.quadraticCurveTo(-.36,-.045,-.68,0);
  return new THREE.ExtrudeGeometry(s,{depth:.048,bevelEnabled:false,curveSegments:5});
}
const carvedCloud=cloudRelief();

function lantern(kit,wall,x,y,z,scale=1) {
  const node=frame(wall,x,y,z); node.scale.setScalar(scale);
  const {cyl}=kit;
  cyl(node,0,.45,0,.018,.018,.36,ochre,6);
  cyl(node,0,.26,0,.16,.216,.10,gold,8);
  cyl(node,0,.11,0,.21,.28,.24,'#f7c276',8);
  cyl(node,0,-.105,0,.28,.20,.19,'#ef9963',8);
  cyl(node,0,-.214,0,.21,.15,.06,gold,8);
  for(let side=0; side<8; side+=2) {
    const angle=side*Math.PI/4;
    kit.beam(node,[.21*Math.cos(angle),.22,.21*Math.sin(angle)],
      [.278*Math.cos(angle),-.005,.278*Math.sin(angle)],.012,ochre);
  }
  cyl(node,0,-.36,0,.024,.054,.23,cinnabar,8);
}

function column(kit,wall,x,y,z,height,radius) {
  const {cyl,box}=kit;
  cyl(wall,x,y+.075,z,radius*1.12,radius*1.22,.15,marble,12);
  cyl(wall,x,y+.205,z,radius*.87,radius*1.10,.13,ivory,12);
  cyl(wall,x,y+height/2+.06,z,radius*.82,radius*.94,height-.38,cinnabar,16);
  cyl(wall,x,y+.31,z,radius*.99,radius, .06,ochre,12);
  cyl(wall,x,y+height-.26,z,radius,radius*.9,.11,gold,12);
  // Cantilevered timber brackets carry the gilded purlin.
  box(wall,x,y+height-.14,z,radius*2.35,.16,radius*2.35,ink);
  box(wall,x,y+height-.025,z,radius*3.9,.12,radius*1.9,jade);
  box(wall,x,y+height+.07,z,radius*2.2,.09,radius*3.9,ochre);
}

// All elevations use the same silk-backed lattice. Varying its span keeps the
// octagonal opening centred on each bay, including the narrow clerestory.
function lattice(kit,wall,x,y,w,h) {
  const {box,beam}=kit;
  const z=.10, rw=w*.32, rh=h*.33, bevel=.32;
  box(wall,x,y,z,w,h,.12,oxblood);
  box(wall,x,y,z+.074,w-.14,h-.13,.04,'#e5be85');
  const rim=[
    [-rw+rw*bevel,rh],[rw-rw*bevel,rh],[rw,rh-rh*bevel],
    [rw,-rh+rh*bevel],[rw-rw*bevel,-rh],[-rw+rw*bevel,-rh],
    [-rw,-rh+rh*bevel],[-rw,rh-rh*bevel],
  ];
  const rib=(a,b,r,color)=>beam(wall,[x+a[0],y+a[1],z+.13],[x+b[0],y+b[1],z+.13],r,color);
  for(let i=0;i<rim.length;i++) rib(rim[i],rim[(i+1)%rim.length],.026,oxblood);
  for(const side of [-1,1]) {
    for(const vertical of [-1,1]) {
      rib([side*rw,vertical*rh*.65],[side*(w*.5-.07),vertical*rh*.65],.024,oxblood);
      rib([side*rw*.67,vertical*rh],[side*rw*.67,vertical*(h*.5-.07)],.024,oxblood);
    }
  }
  // A central lozenge links the four spokes but preserves the warm paper
  // between them; the smaller high windows read as a single lantern gallery.
  const cx=rw*.31,cy=rh*.42;
  for(const side of [-1,1]) {
    rib([side*cx,0],[0,cy],.023,ochre);
    rib([side*cx,0],[0,-cy],.023,ochre);
    rib([side*cx,0],[side*rw,0],.020,oxblood);
    rib([0,side*cy],[0,side*rh],.020,oxblood);
  }
  box(wall,x,y-h/2,z+.10,w+.10,.068,.24,ochre);
}

function facade(kit,cover) {
  const front=frame(cover,0,0,1.13);
  const {box,solid,sign}=kit;
  const left=-5.40,right=4.63,frontWidth=right-left,center=(left+right)/2;
  // The front door is animated by evening-room-art. Only the stone jambs,
  // transom and wall returns belong to this cutaway.
  for(const [a,b] of [[left,-3.30],[-1.54,.55]]) {
    box(front,(a+b)/2,1.77,0,b-a,3.18,.14,ivory);
    box(front,(a+b)/2,.47,.02,b-a,.57,.18,'#cba77b');
  }
  box(front,-2.42,3.01,0,1.76,1.10,.14,oxblood);
  box(front,center,3.42,.02,frontWidth+.16,.32,.26,ink);
  box(front,center,3.49,.166,frontWidth+.19,.057,.055,gold);
  box(front,center,3.23,.13,frontWidth+.12,.10,.17,jade);
  for(const x of [-5.35,-3.54,-1.30,.70,2.68,4.53]) column(kit,front,x,.18,.03,3.10,.177);
  for(const [x,w] of [[-4.43,1.46],[-.36,1.55],[1.68,1.51],[3.61,1.46]]) {
    lattice(kit,front,x,1.88,w,1.65);
    box(front,x,.66,.122,w-.08,.47,.07,ink);
    box(front,x,.66,.162,w-.16,.39,.032,jade);
    box(front,x,.435,.17,w-.06,.042,.063,ochre);
    const motif=solid(front,carvedCloud,gold,x,.597,.182);
    motif.scale.set(.66,.62,.56);
  }
  // The plaque sits above eye level, with lanterns mounted against the fixed
  // jambs so that the centre line stays clear from the street to the salon.
  box(front,-2.42,2.92,.19,1.94,.59,.14,ochre);
  sign(front,'天 上 宫 阙',-2.42,2.92,.269,1.82,.48,'#ffe4a5','#1e534f');
  for(const side of [-1,1]) {
    const x=-2.42+side*1.09;
    box(front,x,2.93,.23,.10,.09,.52,oxblood);
    lantern(kit,front,x,2.38,.46,.81);
  }
}

function upperGallery(kit,cover) {
  const x=-.38,z=-1.64;
  kit.box(cover,x,5.92,z,6.39,1.39,2.59,cinnabar);
  kit.box(cover,x,5.41,z,6.65,.14,2.82,ink);
  kit.box(cover,x,5.52,z,6.61,.065,2.80,gold);
  kit.box(cover,x,6.41,z,6.71,.21,2.93,ink);
  for(const side of [-1,1]) {
    const wall=frame(cover,x,0,z+side*1.30,side===1?0:Math.PI);
    for(const dx of [-2.48,-1.24,0,1.24,2.48]) lattice(kit,wall,dx,5.99,1.05,.76);
    for(const dx of [-3.15,-1.87,-.62,.62,1.87,3.15]) {
      kit.box(wall,dx,5.98,.055,.11,.94,.17,oxblood);
      kit.box(wall,dx,6.30,.07,.22,.10,.22,gold);
    }
    const end=frame(cover,x+side*3.2,0,z,side*Math.PI/2);
    lattice(kit,end,0,5.99,1.83,.76);
  }
}

function terrace(kit,plot) {
  const {box,cyl,groundBox}=kit;
  const slab=groundBox(plot,0,.09,-1.05,14.0,.18,8.70,ivory);
  groundBox(plot,0,.045,3.43,13.48,.09,.26,marble);
  // Brass inlay is level with the marble landing, so the ribbon reads as a
  // single threshold from outside without lifting the character's feet.
  for(const x of [-3.22,-1.62]) box(plot,x,.183,2.19,.038,.005,2.15,ochre);
  for(const z of [1.79,2.52,3.13]) box(plot,-2.42,.184,z,1.61,.006,.029,'#bd9a64');
  for(const z of [-2.86,-1.22,.41]) {
    box(plot,5.85,.65,z,.22,.94,.22,marble);
    cyl(plot,5.85,1.13,z,.155,.18,.10,ivory,8);
    cyl(plot,5.85,1.27,z,.04,.14,.20,ochre,8);
  }
  for(const y of [.51,.88]) box(plot,5.85,y,-1.22,.13,.15,3.38,ivory);
  parkBicycle(kit,slab,-6.01,1.78,.22,'#4e897f');
}

function streetElevation(kit,cover) {
  facade(kit,cover);
  const back=frame(cover,-.385,0,-4.59,Math.PI);
  for(const dx of [-3.77,-1.26,1.26,3.77]) lattice(kit,back,dx,1.93,1.93,1.64);
  for(const side of [-1,1]) {
    const end=frame(cover,side<0?-5.47:4.63,0,-1.695,side*Math.PI/2);
    for(const dz of [-1.42,1.42]) lattice(kit,end,dz,1.93,1.76,1.64);
    kit.box(end,0,3.41,0,5.92,.22,.24,ink);
    kit.box(end,0,3.48,.14,5.96,.055,.055,gold);
  }
  upperGallery(kit,cover);
  addPalaceRoof(kit,cover);
}

function overviewElevation(kit,group) {
  const {box}=kit;
  for(const [a,b] of [[-5.40,-3.30],[-1.54,.55]]) box(group,(a+b)/2,1.77,1.13,b-a,3.18,.14,ivory);
  box(group,-2.42,2.95,1.13,1.76,.98,.15,oxblood);
  for(const x of [-4.43,-.36,1.68,3.61]) {
    box(group,x,1.88,1.25,1.48,1.65,.10,oxblood);
    box(group,x,1.88,1.32,1.35,1.48,.06,'#e5be85');
  }
  for(const x of [-5.35,-3.54,-1.30,.70,2.68,4.53]) box(group,x,1.88,1.17,.23,3.24,.25,cinnabar);
  box(group,-.385,3.46,1.22,10.19,.21,.22,jade);
  box(group,-.38,5.92,-1.64,6.39,1.39,2.59,cinnabar);
  for(const sign of [-1,1]){
    box(group,-.38,5.95,-1.64+sign*1.31,6.13,.67,.08,'#e5be85');
    box(group,-.38+sign*3.21,5.95,-1.64,.08,.67,2.36,'#e5be85');
    for(const x of [-2,-.7,.7,2]) box(group,x-.38,5.94,-1.64+sign*1.37,.12,.79,.06,oxblood);
  }
  addDistantPalaceRoof(kit,group);
}

export function addPalaceExterior(kit,plot) {
  const cover=kit.cutaway(plot,'Home · exterior cutaway');
  terrace(kit,plot);
  // These two inner faces stay for the overhead cutaway. Their surfaces are
  // the mountings for the mural and window made by evening-room-art.
  kit.box(plot,-5.40,1.72,-1.695,.14,3.08,5.79,ivory);
  kit.box(plot,-2.425,1.72,-4.52,6.09,3.08,.14,ivory);
  kit.box(cover,2.59,1.89,-1.695,4.08,3.42,5.79,ivory);
  kit.box(cover,-.385,3.60,-1.695,10.16,.14,5.81,'#824332');
  kit.box(cover,-2.425,3.405,-4.52,6.09,.30,.18,ink);
  kit.box(cover,-5.40,3.405,-1.695,.18,.30,5.79,ink);
  const lod=new THREE.LOD(), near=new THREE.Group(), far=new THREE.Group();
  lod.name='Palace · glazed elevations';
  cover.add(lod);
  lod.add(near,far);
  streetElevation(kit,near);
  overviewElevation(kit,far);
  // Prebatch each level; the surrounding landmark batch must keep both sets
  // independent. Three selects their visibility as it visits the LOD.
  batchStatic(near); batchStatic(far);
  near.visible=far.visible=false;
  lod.update=camera=>{
    const reach=near.visible?91:83;
    const {elements}=lod.matrixWorld;
    const eye=camera.matrixWorld.elements;
    const span=camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom :
      Math.hypot(eye[12]-elements[12],eye[13]-elements[13]-4,eye[14]-elements[14]);
    near.visible=span<reach;
    far.visible=!near.visible;
  };
}
