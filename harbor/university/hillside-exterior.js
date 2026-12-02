import * as THREE from 'three';
import {batchStatic} from '../batch.js';
import {houseFloorOutline,mainEnvelopePiers,mainEnvelopeWalls,upperEnvelopeWalls,planPoint} from './hillside-envelope.js';
import {addHillsideTerrace} from './hillside-terrace.js';
import {cladLimestonePanel,honedLimestone} from './hillside-limestone.js';
import {cladOakBoard,cladDistantScreen} from './hillside-timber.js';
import {innerCourtWater} from './hillside-terrace-plan.js';
import {addArrivalArchitecture,addGalleryBalustrade,galleryOpening} from './hillside-arrival.js';
import {addCourtyardTree,addBalconyPlanting} from './hillside-planting.js';

// The dimensions come from the architect's three plan sheets and section.
// Main floor at island grade; the upper suite and its decks sit 4.20 m above.
const grade=.18, upperFloor=4.38, roofTop=7.94;
const ivory='#f4f1e9', travertine='#dbd0bb', bronze='#403c36', metal='#322f2c';
const oak='#986c4d', shadow='#4e473d', clerestory='#bfccd0';
const toPlan=points=>points.map(([px,py])=>planPoint(px,py));

function prism(kit,parent,outline,top,depth,color,voids=[]) {
  const contour=(path,polygon)=>{
    polygon.forEach(([x,z],i)=>i ? path.lineTo(x,-z) : path.moveTo(x,-z));
    path.closePath();
    return path;
  };
  const shape=contour(new THREE.Shape(),outline);
  shape.holes=voids.map(hole=>contour(new THREE.Path(),hole));
  const geo=new THREE.ExtrudeGeometry(shape,{depth,bevelEnabled:false,curveSegments:1});
  const surface=kit.solid(parent,geo,color,0,top-depth,0);
  surface.rotation.x=-Math.PI/2;
  return surface;
}

// Local Y is vertical. X runs along the wall; Z measures its thickness.
function wallFrame(parent,a,b) {
  const wall=new THREE.Group(), dx=b[0]-a[0], dz=b[1]-a[1];
  wall.position.set((a[0]+b[0])*.5,0,(a[1]+b[1])*.5);
  wall.rotation.y=-Math.atan2(dz,dx); parent.add(wall);
  return [wall,Math.hypot(dx,dz)];
}

function ribbon(kit,parent,a,b,y,h,depth,color) {
  const [wall,w]=wallFrame(parent,a,b);
  return kit.box(wall,0,y,0,w,h,depth,color);
}

function rect(kit,parent,x1,z1,x2,z2,y,h,finish) {
  return kit.box(parent,(x1+x2)/2,y,(z1+z2)/2,Math.abs(x2-x1),h,Math.abs(z2-z1),finish);
}

function materials() {
  const glass=new THREE.MeshStandardMaterial({
    color:'#a4c6c9',roughness:.12,metalness:.13,transparent:true,opacity:.135,
    depthWrite:false,side:THREE.DoubleSide,
  });
  const led=new THREE.MeshBasicMaterial({color:'#ffdfab',toneMapped:false});
  const window=glass.clone();
  window.name='Hillside · pool glazing';
  // Keep facade panes in their own static batch beside the balcony glass.
  window.opacity=.14;
  return {glass,window,led};
}

function atCampusDistance(group, close, overview) {
  const lod=new THREE.LOD(), near=new THREE.Group(), far=new THREE.Group();
  group.add(lod); lod.add(near,far);
  close(near); overview(far);
  batchStatic(near); batchStatic(far);
  // Preserve the two independent batches when the district is assembled.
  near.visible=far.visible=false;
  lod.update=camera=>{
    const eye=camera.matrixWorld.elements, origin=lod.matrixWorld.elements;
    const distance=camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom :
      Math.hypot(eye[12]-origin[12],eye[13]-origin[13]-4,eye[14]-origin[14]+10);
    near.visible=distance<(near.visible?104:96);
    far.visible=!near.visible;
  };
}

function bandedWall(kit,wall,width,bottom,top,finish,surfaces,poolSide) {
  const h=top-bottom,mid=(top+bottom)*.5, x0=-width/2;
  if(finish==='glass') {
    const panels=Math.max(1,Math.round(width/2.30));
    const pane=kit.box(wall,0,mid,0,width,h-.10,.031,clerestory);
    pane.material=poolSide?surfaces.window:surfaces.glass;pane.castShadow=false;
    for(const y of [bottom+.035,top-.033]) kit.box(wall,0,y,0,width,.066,.11,bronze);
    for(let i=0;i<=panels;i++) {
      const post=(i===0 || i===panels) ? .068 : .043;
      kit.box(wall,x0+width*i/panels,mid,0,post,h,.10,metal);
    }
  } else if(finish==='slats') {
    kit.box(wall,0,mid,0,width,h,.13,'#5d4739');
    const count=Math.max(1,Math.floor(width/.155));
    for(let i=0;i<count;i++) {
      cladOakBoard(kit.box(wall,x0+(i+.5)*width/count,mid,0,.081,h,.215,oak),i);
    }
    for(const y of [bottom+.045,top-.045]) kit.box(wall,0,y,0,width,.086,.22,bronze);
  } else {
    kit.box(wall,0,mid,0,width,h,.24,travertine);
    const n=Math.max(1,Math.ceil(width/2.42)), bands=Math.max(2,Math.round(h/1.16));
    const stone=surfaces.stone??=honedLimestone(.66);
    for(let i=0;i<n;i++) for(let j=0;j<bands;j++){
      const tile=kit.box(wall,x0+(i+.5)*width/n,bottom+(j+.5)*h/bands,0,
        width/n-.014,h/bands-.013,.254,travertine);
      cladLimestonePanel(tile,i,j,stone);
    }
  }
}

function walls(kit,fixed,near,spans,base,head,surfaces,overview=false) {
  for(const {a,b,finish,front} of spans) {
    const [wall,width]=wallFrame(front?near:fixed,a,b);
    if(overview && finish!=='glass') {
      const surface=kit.box(wall,0,(base+head)/2,0,width,head-base,.19,finish==='slats'?oak:travertine);
      if(finish==='slats') cladDistantScreen(surface,width);
    } else bandedWall(kit,wall,width,base,head,finish,surfaces,!front);
  }
}

// Board lines remain readable in first person under the canopy. These are
// drawn on its underside only; the roof above is a continuous pale slab.
function timberCeiling(kit,group,xa,za,xb,zb,y) {
  const x1=Math.min(xa,xb), x2=Math.max(xa,xb), z1=Math.min(za,zb), z2=Math.max(za,zb);
  rect(kit,group,x1,z1,x2,z2,y,.065,'#694b39');
  const count=Math.max(1,Math.floor((x2-x1)/.18));
  for(let i=0;i<count;i++){
    const x=x1+(x2-x1)*(i+.5)/count;
    cladOakBoard(kit.box(group,x,y-.042,(z1+z2)*.5,(x2-x1)/count-.035,.050,z2-z1,oak),i,true);
  }
}

function ceilings(kit,group,patches,y) {
  for(const [a,b,c,d] of patches){
    const [x1,z1]=planPoint(a,b),[x2,z2]=planPoint(c,d);
    timberCeiling(kit,group,x1,z1,x2,z2,y);
  }
}

function slab(kit,group,points,top,thickness,surfaces,voids=[]) {
  const outline=toPlan(points);
  prism(kit,group,outline,top,thickness,ivory,voids);
  // Recessed continuous reveal: it catches the light under the cantilever.
  for(let i=0;i<outline.length;i++){
    const a=outline[i], b=outline[(i+1)%outline.length];
    ribbon(kit,group,a,b,top-thickness+.048,.033,.018,'#84786a');
    const light=ribbon(kit,group,a,b,top-thickness+.072,.016,.021,'#f2d8aa');
    light.material=surfaces.led; light.castShadow=false;
  }
}

function guard(kit,parent,start,end,y,glass) {
  const a=planPoint(...start), b=planPoint(...end);
  const [frame,width]=wallFrame(parent,a,b);
  const sheet=kit.box(frame,0,y+.49,0,width,.90,.034,clerestory);
  sheet.material=glass; sheet.castShadow=false;
  kit.box(frame,0,y+.04,0,width,.08,.067,bronze);
  kit.box(frame,0,y+.95,0,width,.023,.038,'#8b9690');
  const count=Math.ceil(width/2.0);
  for(let i=1;i<count;i++) kit.box(frame,width*(i/count-.5),y+.50,0,.012,.89,.036,'#92a8a8');
}

function upperBalcony(kit,group,surfaces,overview=false) {
  // Keep the internal tree court top-lit between perpendicular bedroom wings.
  const outlines=[
    [[180,135],[501,135],[537,179],[629,179],[666,265],[554,265],[554,207],[470,207],[470,191],[405,191],[405,315],[179,315]],
    [[448,282],[472,282],[472,207],[554,207],[554,265],[557,265],[557,409],[448,409]],
  ];
  // Solid white planter parapets are the deep horizontal bands seen from the
  // pool. Their outer arris lines up with the cascading vines and lower slab.
  for(const [p,q] of [
    [[180,314],[405,314]], [[180,189],[180,314]],
    [[449,282],[449,409]], [[449,409],[557,409]],
  ]) {
    const [frame,w]=wallFrame(group,planPoint(...p),planPoint(...q));
    kit.box(frame,0,upperFloor+.30,.155,w,.64,.31,ivory);
    if(!overview) kit.box(frame,0,upperFloor+.626,.156,w,.045,.325,'#e5dfd2');
  }
  // The first slab already carries the full street-side bar and its lift landing.
  if(overview) {
    for(const p of outlines) prism(kit,group,toPlan(p),upperFloor,.44,ivory,p===outlines[0]?[galleryOpening]:[]);
    return;
  }
  slab(kit,group,outlines[0],upperFloor,.44,surfaces,[galleryOpening]);
  slab(kit,group,outlines[1],upperFloor,.44,surfaces);
  addGalleryBalustrade(kit,group,surfaces.glass,upperFloor);
  ceilings(kit,group,[[180,190,224,313],[225,284,404,314],[449,355,556,408],
    [449,282,474,354],[580,224,624,252]],upperFloor-.454);
  guard(kit,group,[180,189],[180,314],upperFloor,surfaces.glass);
  guard(kit,group,[180,314],[405,314],upperFloor,surfaces.glass);
  guard(kit,group,[449,409],[557,409],upperFloor,surfaces.glass);
  guard(kit,group,[449,282],[449,409],upperFloor,surfaces.glass);
  const [ax,az]=planPoint(186,314), [bx,bz]=planPoint(300,314);
  addBalconyPlanting(kit,group,ax,az,bx,bz,upperFloor+.646);
  const [cx,cz]=planPoint(449,326), [dx,dz]=planPoint(449,402);
  addBalconyPlanting(kit,group,cx,cz,dx,dz,upperFloor+.646);
}

function liftPortal(kit,parent,x,z,base,surfaces) {
  const back=z-1.32;
  kit.box(parent,x,base+1.24,back,1.96,2.48,.12,'#484342');
  for(const side of [-1,1]){
    kit.box(parent,x+side*.99,base+1.22,back+.46,.11,2.44,1.0,'#56514b');
    kit.box(parent,x+side*.99,base+1.22,back+1.01,.115,2.44,.1,'#9a8774');
    const led=kit.box(parent,x+side*.88,base+1.22,back+.11,.036,2.33,.023,ivory);
    led.material=surfaces.led;led.castShadow=false;
  }
  kit.box(parent,x,base+2.49,back+.47,2.08,.12,1.21,metal);
  kit.box(parent,x,base+.035,back+.51,1.83,.07,.94,'#958a79');
}

function entry(kit,parent,surfaces) {
  kit.box(parent,-2.42,3.56,1.13,1.76,.90,.22,'#946e52');
  for(const x of [-3.33,-1.51]) kit.box(parent,x,1.63,1.13,.068,2.90,.22,bronze);
  kit.box(parent,-2.42,3.08,1.13,1.86,.080,.23,bronze);
  const x=-1.10;
  kit.box(parent,x,1.73,1.36,.13,.65,.045,bronze);
  const slot=kit.box(parent,x,1.75,1.39,.068,.46,.015,ivory);
  slot.material=surfaces.led;slot.castShadow=false;
}

function roofDeck(kit,parent,surfaces,overview=false) {
  const west=[[179,135],[451,135],[451,172],[405,172],[405,314],[179,314]];
  const east=[[448,178],[628,178],[666,265],[557,265],[557,408],[430,408],[430,299],[470,299],[470,210],[448,210]];
  for(const [points,y] of [[west,roofTop],[east,roofTop-.20]]) {
    const outline=toPlan(points);
    for(let i=0;i<outline.length;i++)
      ribbon(kit,parent,outline[i],outline[(i+1)%outline.length],y-.032,.067,.030,'#52514c');
  }
  if(overview) {
    prism(kit,parent,toPlan(west),roofTop,.26,ivory);
    prism(kit,parent,toPlan(east),roofTop-.20,.25,ivory);
    const [x,z]=planPoint(278,244), [px,pz]=planPoint(503,324);
    kit.box(parent,x,roofTop+.028,z,5.66,.05,3.26,'#bb9271');
    kit.box(parent,px,roofTop-.075,pz,2.50,.25,2.50,'#6badaa');
    return;
  }
  slab(kit,parent,west,roofTop,.26,surfaces);
  slab(kit,parent,east,roofTop-.20,.25,surfaces);
  ceilings(kit,parent,[[180,172,208,312],[208,301,404,313],[215,168,402,299],
    [448,381,555,407],[442,303,458,380],[558,224,643,244]],roofTop-.283);
  guard(kit,parent,[209,172],[209,299],roofTop,surfaces.glass);
  guard(kit,parent,[209,299],[390,299],roofTop,surfaces.glass);
  guard(kit,parent,[390,299],[390,206],roofTop,surfaces.glass);
  guard(kit,parent,[449,390],[555,390],roofTop-.20,surfaces.glass);
  // Furnished roof terrace, visible from the campus overview.
  const [cx,cz]=planPoint(278,244);
  const terraceY=roofTop+.015;
  rect(kit,parent,cx-2.83,cz-1.63,cx+2.83,cz+1.63,terraceY,.023,'#bb9271');
  for(const side of [-1,1]){
    kit.box(parent,cx+side*1.96,terraceY+.25,cz,.72,.47,2.55,'#d9cbbd');
    kit.box(parent,cx+side*2.27,terraceY+.48,cz,.12,.54,2.53,'#c0a88e');
  }
  rect(kit,parent,cx-.43,cz-1.05,cx+.43,cz+1.05,terraceY+.19,.37,bronze);
  const fire=kit.box(parent,cx,terraceY+.39,cz,.18,.038,1.61,'#ffce82');
  fire.material=surfaces.led;fire.castShadow=false;
  const [dx,dz]=planPoint(351,243);
  rect(kit,parent,dx-1.53,dz-.57,dx+1.53,dz+.57,terraceY+.76,.09,travertine);
  for(const side of [-1,1])for(const mx of [-1,0,1]){
    kit.box(parent,dx+mx,terraceY+.27,dz+side*.92,.52,.50,.49,'#998575');
    kit.box(parent,dx+mx,terraceY+.53,dz+side*1.10,.52,.39,.11,'#ad9781');
  }
  // The east roof plan places a small square plunge pool on its south terrace.
  const [px,pz]=planPoint(503,324), bathY=roofTop-.20;
  kit.box(parent,px,bathY+.105,pz,2.76,.21,2.76,'#cabfaa');
  const pool=kit.box(parent,px,bathY+.212,pz,2.50,.015,2.50,'#6badaa');
  pool.castShadow=false;
  for(const side of [-1,1]) {
    kit.box(parent,px+side*1.32,bathY+.22,pz,.105,.085,2.76,ivory);
    kit.box(parent,px,bathY+.22,pz+side*1.32,2.55,.085,.105,ivory);
  }
}

export function addHillsideExterior(kit,plot) {
  const surfaces=materials();
  const cut=name=>{
    const group=kit.cutaway(plot,'Hillside · '+name);
    group.userData.hillsideLightingRoot=true;
    return group;
  };
  const fixed=cut('ground fixed'), street=cut('main shell'), deck=cut('upper slab'),
    bedrooms=cut('upper'), roof=cut('roof');
  // The grade slab follows the diagonal / stepped silhouette. Only this face
  // is registered as walking ground so the roof cannot lift a visitor below it.
  const mainFloor=prism(kit,fixed,houseFloorOutline,grade,.58,ivory,[innerCourtWater]);
  mainFloor.material=honedLimestone(.46);
  kit.groundSurface(mainFloor);
  walls(kit,fixed,street,mainEnvelopeWalls,grade,upperFloor-.42,surfaces);
  entry(kit,street,surfaces);
  addArrivalArchitecture(kit,fixed,street,surfaces);
  for(const [x,z] of mainEnvelopePiers) kit.box(fixed,x,2.06,z,.16,3.76,.21,metal);
  const [tx,tz]=planPoint(424.4,228.5);
  atCampusDistance(fixed,
    near=>addCourtyardTree(kit,near,tx,tz,grade),
    far=>{
      kit.cyl(far,tx,grade+1.40,tz,.09,.15,2.80,'#827864',6);
      const crown=new THREE.IcosahedronGeometry(1,0);
      for(const [dx,dy,dz,r] of [[-.50,3.56,.30,1.13],[.50,3.91,.05,1.29],[-.09,4.70,-.37,.98]])
        kit.solid(far,crown,'#71906b',tx+dx,grade+dy,tz+dz).scale.set(r,r*.81,r);
    });
  liftPortal(kit,fixed,5.4,-2.8,grade,surfaces);
  atCampusDistance(deck,near=>upperBalcony(kit,near,surfaces),far=>upperBalcony(kit,far,surfaces,true));
  atCampusDistance(bedrooms,
    near=>walls(kit,near,near,upperEnvelopeWalls,upperFloor,roofTop-.25,surfaces),
    far=>walls(kit,far,far,upperEnvelopeWalls,upperFloor,roofTop-.25,surfaces,true));
  liftPortal(kit,deck,5.4,-2.8,upperFloor,surfaces);
  atCampusDistance(roof,near=>roofDeck(kit,near,surfaces),far=>roofDeck(kit,far,surfaces,true));
  addHillsideTerrace(kit,plot);
}
