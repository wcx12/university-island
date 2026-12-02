import * as THREE from 'three';
import {buildCampusWalks,nearQuadWalk} from './campus-walks.js';
import { addAutumnCampus } from './autumn-campus.js';
import { addScenery as addCoastalTerrain } from '../scenery.js';
import { nearNorthLake, nearResidenceSite, residenceSite, routes } from './geography.js';
import { residencePlatformOutline } from './hillside-terrace-plan.js';
import { addNorthLake } from './lake.js';
import { elevenPlacesReserve } from './eleven-places.js';
import { createCampusTrees } from './campus-trees.js';
import { dressRock } from './rock-strata.js';
import { campusBorders } from './perennial-borders.js';
import { streetFinishes } from './street-art.js';

// In the residential streets the trees are warm deciduous crowns. The groves
// around the lecture rooms are silver-green, and pines shelter the headlands.
const colors = {
  ink: '#294d50', chalk: '#f3ddb1', pale: '#e4ceb1', brick: '#ac614e',
  copper: '#bd7957', roof: '#54726d', timber: '#815e49', light: '#f3c675',
};

function pitchedRoof() {
  const profile = new THREE.Shape();
  profile.moveTo(-1, 0);
  profile.lineTo(0, 1);
  profile.lineTo(1, 0);
  profile.closePath();
  const geometry = new THREE.ExtrudeGeometry(profile, { depth: 1, bevelEnabled: false });
  geometry.translate(0, 0, -.5);
  return geometry;
}

// Signs are part of the diorama, so they stay legible in the driving view.
function inscription(parent, text, sub, width, height, x, y, z, back, front) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = Math.round(canvas.width * height / width);
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.fillStyle = back;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = front;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `700 ${Math.round(canvas.height * (sub ? .50 : .69))}px "Microsoft YaHei", Arial, sans-serif`;
  ctx.fillText(text, canvas.width / 2, canvas.height * (sub ? .36 : .53), canvas.width * .93);
  if (sub) {
    ctx.font = `700 ${Math.round(canvas.height * .19)}px Arial, sans-serif`;
    ctx.fillText(sub, canvas.width / 2, canvas.height * .78, canvas.width * .91);
  }
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height),
    new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  mesh.position.set(x, y, z);
  parent.add(mesh);
}

function buildCoastalPlatform(kit) {
  const outline=residencePlatformOutline.map(([x,z])=>[residenceSite.x+x,residenceSite.z+z]);
  // The finished terrace and the pool basin supply the visible upper surfaces.
  // The sampled support gives the walker one level across their joinery and
  // the section cantilevered over the inlet. Pool walls govern water access.
  const support=kit.groundPolygon(kit.root,outline,.18,'#978e80');
  support.removeFromParent();
  support.geometry.dispose();

  // Tuck the structural concrete behind the coping. The deeper substructure
  // only shows where the shore falls away, under the stone face of the weir.
  const insideX=residenceSite.x, insideZ=residenceSite.z-12;
  const face=[],colors=[];
  const limestone=new THREE.Color('#bdbaaa'), shadowLine=new THREE.Color('#696c65');
  const concrete=new THREE.Color('#958f80');
  function inset(pt,dist,y) {
    const dx=insideX-pt[0],dz=insideZ-pt[1],scale=dist/Math.hypot(dx,dz);
    return [pt[0]+dx*scale,y,pt[1]+dz*scale];
  }
  function band(a,b,top,topInset,bottom,baseInset,tint) {
    const p=inset(a,topInset,top),q=inset(b,topInset,top);
    const r=inset(a,baseInset,bottom),s=inset(b,baseInset,bottom);
    for(const point of [p,r,s,p,s,q]) {
      face.push(...point);colors.push(tint.r,tint.g,tint.b);
    }
  }
  for(let i=0;i<outline.length;i++) {
    const a=outline[i],b=outline[(i+1)%outline.length];
    band(a,b,-.055,.03,-.37,.03,limestone);
    band(a,b,-.37,.03,-.48,.55,shadowLine);
    band(a,b,-.48,.55,-1.7,.55,concrete);
    band(a,b,-1.7,.55,-2.9,.88,concrete);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(face,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.computeVertexNormals();
  const skirt=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({
    vertexColors:true,roughness:.94,side:THREE.DoubleSide,
  }));
  skirt.name='Coastal residence · cantilever foundation';
  skirt.receiveShadow=true;
  kit.root.add(skirt);
}

export function addScenery(kit) {
  const { root, group, box, cylinder, beam, stone, shadow, polygon,
    random, isClear, isLand, roadDistance, hills, landContours, obstacles } = kit;
  // The common coastal renderer makes the actual ridge surfaces and places
  // their timberline at the surface height. The surrounding landscape is ours.
  const trees=createCampusTrees(root.parent);
  const animateHills = addCoastalTerrain({ ...kit, landContours: [], addTree:trees.add, dressRock });
  const occupied = [];
  const roofGeometry = pitchedRoof();
  const roofMaterials = new Map();
  const finishes=streetFinishes();
  buildCoastalPlatform(kit);

  function occupy(x, z, r) { occupied.push([x, z, r]); }
  function vacant(x, z, r) {
    return !nearQuadWalk(x,z,r) && !nearResidenceSite(x,z,r) && !nearNorthLake(x, z, r + 2.1) && !elevenPlacesReserve(x,z,r) && isClear(x, z, r) &&
      hills.every(h => ((x-h.x)/(h.rx+r))**2 + ((z-h.z)/(h.rz+r))**2 > 1) &&
      occupied.every(([a,b,s]) => (x-a)**2 + (z-b)**2 > (r+s)**2);
  }
  buildCampusWalks(kit,occupy);
  const animateLeaves=addAutumnCampus(kit,occupy);
  function block(x,z,wx,wz) { obstacles.push({ x, z, halfX: wx/2, halfZ: wz/2 }); }
  function pitch(parent,x,y,z,halfW,h,d,color) {
    if (!roofMaterials.has(color)) {
      roofMaterials.set(color,new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
    }
    const m=new THREE.Mesh(roofGeometry,roofMaterials.get(color));
    m.scale.set(halfW,h,d); m.position.set(x,y,z);
    m.castShadow=m.receiveShadow=true; parent.add(m);
  }

  const entry = group();
  entry.position.set(-73, 0, 40);
  entry.rotation.y = -Math.atan2(.65,.76);
  for (const side of [-1, 1]) {
    const sx=side*6;
    box(entry,sx,.20,0,2.38,.40,2.66,colors.pale);
    finishes.bricks(entry,sx,2.73,0,1.47,4.67,1.63);
    box(entry,sx,.48,0,1.88,.22,2.1,'#c3ac89');
    for(const y of [.69,2.9,4.5]) box(entry,sx,y,0,1.56,.13,1.77,colors.copper);
    box(entry,sx,5.12,0,1.96,.37,2.12,colors.chalk);
    box(entry,sx,5.48,0,2.37,.34,2.49,colors.roof);
    finishes.bricks(entry,side*7.67,.89,0,2.1,1.51,1.07);
    box(entry,side*7.67,1.69,0,2.3,.19,1.27,colors.pale);
    for(const d of [-1,1]) {
      // The lantern stands off the pier, with a metal hood and two amber panes.
      box(entry,sx,3.57,d*.88,.32,.69,.20,colors.ink);
      box(entry,sx,3.56,d*1.02,.34,.56,.18,colors.light);
      box(entry,sx,3.86,d*1.00,.54,.13,.35,colors.roof);
      box(entry,sx,3.24,d*1.01,.40,.085,.26,colors.ink);
      box(entry,sx,3.58,d*1.119,.028,.54,.025,colors.ink);
      // Cornice brackets and their stone bearing blocks carry the lintel.
      box(entry,sx-side*.69,4.48,d*.46,.77,.22,.24,'#d6b895');
      beam(entry,[sx-side*.59,3.97,d*.46],[sx-side*1.14,4.61,d*.46],.095,'#7c6a51');
    }
    for (const [offset,size] of [[6,1.96],[7.85,1.60]]) {
      const cx=-73+.76*side*offset, cz=40+.65*side*offset;
      block(cx,cz,size,size);
      occupy(cx,cz,size+.45);
    }
  }
  box(entry,0,4.80,0,12,.52,1.16,colors.chalk);
  box(entry,0,5.29,0,11.85,.70,1.06,colors.roof);
  box(entry,0,5.81,0,12.75,.22,1.38,colors.ink);
  const gateRoof=group(entry);
  gateRoof.rotation.y=Math.PI/2;
  pitch(gateRoof,0,5.89,0,1.06,.38,13.42,'#45615c');
  finishes.roof(gateRoof,5.905,2.12,13.42,.38,'#476660');
  box(entry,0,6.31,0,13.54,.14,.19,'#375852');
  for(const side of [-1,1]) {
    const facade=group(entry); facade.rotation.y=side===1?0:Math.PI;
    box(facade,0,5.095,.66,5.57,1.36,.26,'#a38556');
    inscription(facade,'北京理工大学','BEIJING INSTITUTE OF TECHNOLOGY',5.36,1.19,0,5.095,.802,colors.ink,'#ffe1ac');
    for(const x of [-4.84,-4.22,-3.60,3.60,4.22,4.84]) {
      box(facade,x,5.31,.554,.38,.26,.12,'#809483');
      box(facade,x,5.31,.625,.22,.12,.029,'#496960');
    }
  }

  function tree(x,z,h,type) {
    shadow(root,x+.23,z+.12,h*.25,h*.17);
    const angle=type==='pine' ? 0 : (random()+random())*Math.PI;
    trees.add(x,0,z,h,type,angle);
    block(x,z,h*.095,h*.095);
  }

  function plant(x,z,h,type) {
    const space=.35*h;
    if (!vacant(x,z,space)) return false;
    tree(x,z,h,type);
    occupy(x,z,space);
    return true;
  }

  function rowHouse(x,z,width,depth,levels,angle,facade,roof) {
    const r=Math.hypot(width*.5,depth*.5)+.65;
    if(!vacant(x,z,r)) return false;
    const v=group(); v.position.set(x,0,z); v.rotation.y=angle;
    const floors=1.90, h=levels*floors, edge=depth*.5;
    box(v,0,.12,0,width+.34,.24,depth+.32,'#c5b498');
    box(v,0,h*.5+.24,0,width,h,depth,facade);
    const eaves=h+.24, roofWidth=width+.44, roofDepth=depth+.48;
    pitch(v,0,eaves,0,roofWidth*.5,.72,roofDepth,'#b5a082');
    finishes.roof(v,eaves+.025,roofWidth,roofDepth,.72,roof);
    finishes.vent(v,eaves+.24,roofDepth*.5+.005);
    box(v,0,eaves+.77,0,.12,.10,roofDepth+.02,roof);
    for(const s of [-1,1]) box(v,s*roofWidth*.50,eaves,0,.12,.12,roofDepth,roof);
    finishes.bricks(v,width*.30,h+.96,-depth*.23,.32,.89,.41);
    box(v,width*.30,h+1.43,-depth*.23,.41,.11,.49,roof);
    const pebble='#d2b591';
    box(v,0,.48,edge+.018,width,.33,.045,pebble);
    for (let k=1;k<levels;k++) box(v,0,k*floors+.20,0,width+.05,.095,depth+.075,'#ccaf91');
    for (let k=0;k<levels;k++) {
      const y=1.31+k*floors;
      for(const a of [-.32,0,.32]) {
        if(k===0 && a===0) {
          box(v,0,1.17,edge+.027,.85,1.87,.07,'#89775d');
          box(v,0,1.16,edge+.078,.70,1.75,.07,colors.roof);
          finishes.window(v,0,1.52,edge+.12,.47,.67);
          box(v,.24,1.00,edge+.142,.055,.17,.055,'#dfc28c');
          box(v,0,.22,edge+.17,.98,.16,.42,'#e3c9a5');
          box(v,0,2.16,edge+.21,1.20,.12,.55,roof);
        } else {
          box(v,a*width,y,edge+.03,.78,.88,.10,colors.chalk);
          finishes.window(v,a*width,y,edge+.086,.63,.73);
          box(v,a*width,y-.46,edge+.11,.86,.085,.21,'#ba9b7b');
        }
      }
      for(const side of [-1,1]) {
        box(v,side*(width*.5+.021),y,-depth*.16,.065,.79,.64,pebble);
        finishes.window(v,side*(width*.5+.060),y,-depth*.16,.50,.65,side*Math.PI/2);
      }
    }
    // The rear elevation faces the larger roads. Recessed landing windows,
    // a service door and a rainwater head make that approach readable too.
    const rear=group(v);rear.rotation.y=Math.PI;
    box(rear,-width*.24,1.16,edge+.023,.76,1.82,.065,'#776d5d');
    box(rear,-width*.24,2.11,edge+.115,1.02,.10,.26,colors.chalk);
    for(let k=0;k<levels;k++) {
      const y=1.38+floors*k;
      for(const f of (k===0?[.24]:[-.24,.24])) {
        box(rear,width*f,y,edge+.017,.75,.86,.08,'#d0ba9b');
        finishes.window(rear,width*f,y,edge+.069,.59,.70);
        box(rear,width*f,y-.45,edge+.074,.84,.074,.19,'#b09777');
      }
    }
    box(rear,width*.45,h*.5+.24,edge+.055,.055,h,.061,'#807e6f');
    box(rear,width*.45,h+.17,edge+.06,.16,.14,.14,'#8a8879');
    box(v,-width*.46,h*.5+.23,edge+.08,.065,h,.07,'#807f6e');
    box(v,-width*.46,.31,edge+.13,.095,.13,.18,'#687268');
    block(x,z,Math.abs(Math.cos(angle))*width+Math.abs(Math.sin(angle))*depth,
      Math.abs(Math.sin(angle))*width+Math.abs(Math.cos(angle))*depth);
    occupy(x,z,r);
    return true;
  }

  // Offset lanes of terraced buildings; the intersections stay open even if
  // the road controls move during a later map revision.
  const houses=[
    [-110,32,.12],[-119,31,-.05],[-86,40,-.37],[-110,56,3.02],
    [-100,56,3.12],[-90,56,3.22],[-126,42,.24],
    [-140,88,-.65],[-130,96,3.14],[-120,96,3.21],[-110,96,3.22],
    [-106,80,-.18],[-100,96,3.38],
    [-14,93,3.24],[-4,93,3.12],[6,93,3.14],[16,93,3.28],
    [-6,77,.13],[30,81,-.46],
  ];
  const facades=['#dfba91','#c88d6e','#dfc8a9','#b0bead'];
  const roofs=['#506d69','#9b6e5c','#677c76'];
  for (const [i,[x,z,angle]] of houses.entries()) {
    rowHouse(x,z,3.3+random()*.9,3.5+random()*.65,
      1+Math.floor(random()*3),angle,facades[i%4],roofs[i%3]);
  }

  // Only the lived-in streets have curbs. Bounded strips share the actual
  // road's tangent and stop where their outside edge would cover a junction.
  function nearest(points, [x,z]) {
    let best=0;
    for(let i=1;i<points.length;i++) {
      if((points[i][0]-x)**2+(points[i][1]-z)**2 < (points[best][0]-x)**2+(points[best][1]-z)**2) best=i;
    }
    return best;
  }
  function roadside([x,z], index, points, side) {
    const a=points[Math.max(0,index-1)], b=points[Math.min(points.length-1,index+1)];
    const dx=b[0]-a[0], dz=b[1]-a[1], len=Math.hypot(dx,dz);
    return { x,z,tx:dx/len,tz:dz/len,nx:-dz*side/len,nz:dx*side/len };
  }
  function strip(samples, inner,outer, y, color) {
    if(samples.length<2) return;
    const a=samples.map(p=>[p.x+p.nx*inner,p.z+p.nz*inner]);
    const b=samples.map(p=>[p.x+p.nx*outer,p.z+p.nz*outer]);
    kit.groundPolygon(root,[...a,...b.reverse()],y,color);
  }
  function street(routeIndex, from, to, width, side) {
    const {points,width:roadWidth}=routes[routeIndex];
    const start=nearest(points,from), end=nearest(points,to);
    let samples=[];
    const inner=roadWidth/2+.18, outer=inner+width;
    function finish() {
      strip(samples,inner-.10,outer+.09,.091,'#af9e85');
      strip(samples,inner,outer,.107,'#d9c7a8');
      strip(samples,inner-.11,inner+.09,.128,'#f1d8b0');
      for(let i=2;i<samples.length-1;i+=3) {
        const p=samples[i], offset=inner+width*.5;
        const seam=box(root,p.x+p.nx*offset,.12,p.z+p.nz*offset,width-.18,.009,.025,'#ad9e85',
          -Math.atan2(p.nz,p.nx));
        seam.castShadow=false;
      }
      samples=[];
    }
    for(let i=Math.min(start,end);i<=Math.max(start,end);i++) {
      const p=roadside(points[i],i,points,side);
      const x=p.x+p.nx*outer,z=p.z+p.nz*outer;
      if(!isLand(x,z)||roadDistance(x,z)<inner+.06) {finish();continue;}
      samples.push(p);
    }
    finish();
  }
  for(const [route,from,to,width] of [
    [0,[-124,49],[-65,29],1.5],[1,[-61,24],[-49,9],1.25],
    [2,[-58,-52],[-22,-55],2.08],[13,[-136,73],[-100,89],1.52],
    [14,[-17,84],[24,88],1.68],
  ]) for (const side of [-1,1]) street(route,from,to,width,side);

  // Tiled door paths join the front steps to the street surface. The stone
  // paths and road paint sit at distinct heights and are traversable.
  function doorstep(x,z,rz,width,angle=0) {
    const g=group();g.position.set(x,.114,z);g.rotation.y=angle;
    kit.groundBox(g,0,0,0,width,.044,rz,'#d1b799');
    for(let d=-rz*.5+.22;d<rz*.5;d+=.55) {
      box(g,0,.026,d,width*.93,.011,.034,'#b0997c');
    }
  }
  doorstep(-38.48,-57.93,1.05,3.85);
  doorstep(-117.83,84.79,2.0,1.90);
  doorstep(5.42,81.81,2.04,1.70);
  // The neighbouring row opposite the apartment has a shared garden walk.
  doorstep(-100,53.94,1.7,1.12);
  doorstep(-110,53.99,1.8,1.1,-.06);
  doorstep(-90,53.87,1.65,1.12,.06);

  function crossing(routeIndex,at) {
    const {points,width}=routes[routeIndex],i=nearest(points,at);
    const p=roadside(points[i],i,points,1), angle=-Math.atan2(p.tz,p.tx);
    for(let stripe=-3;stripe<=3;stripe++) {
      const r=stripe*width/8;
      const paint=kit.groundBox(root,p.x+p.nx*r,.103,p.z+p.nz*r,1.65,.011,.33,'#e9d6ad',angle);
      paint.castShadow=false;
    }
  }
  crossing(0,[-81,47]);crossing(2,[-44,-55]);crossing(13,[-126,88]);crossing(14,[18,86]);

  function lamp(routeIndex,at,side) {
    const {points,width}=routes[routeIndex],i=nearest(points,at);
    const p=roadside(points[i],i,points,side), offset=width/2+1.16;
    const x=p.x+p.nx*offset,z=p.z+p.nz*offset;
    if(nearResidenceSite(x,z,.31)||!isLand(x,z)||roadDistance(x,z)<3.40||occupied.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+.18)) return;
    cylinder(root,x,.24,z,.25,.31,.48,'#8f8c77',6);
    cylinder(root,x,1.54,z,.080,.108,2.72,colors.ink,8);
    const tx=x-p.nx*.57,tz=z-p.nz*.57;
    beam(root,[x,2.64,z],[tx,2.96,tz],.067,colors.ink);
    beam(root,[x,2.39,z],[tx+p.nx*.12,2.86,tz+p.nz*.12],.032,'#61776c');
    cylinder(root,tx,2.92,tz,.08,.26,.13,colors.roof,8);
    cylinder(root,tx,2.73,tz,.218,.136,.28,'#edcc92',8);
    box(root,tx,2.566,tz,.20,.07,.20,colors.ink);
    block(x,z,.25,.25);occupy(x,z,.44);
  }
  for(const p of [[0,[-115,49],1],[0,[-124,50],-1],[0,[-94,49],1],
    [0,[-84,48],-1],[0,[-70,35],1],[1,[-54,15],1],
    [2,[-48,-55],-1],[2,[-30,-55],1],[13,[-128,88],-1],
    [13,[-111,88],1],[14,[-7,85],1],[14,[12,85],-1]]) lamp(...p);

  const shrubGeometry=new THREE.IcosahedronGeometry(1,0);
  const shrubColors=['#6a8057','#819059','#84965c'].map(color=>
    new THREE.MeshStandardMaterial({color,roughness:1,flatShading:true}));
  function hedge(x,z,width,angle) {
    const v=group();v.position.set(x,0,z);v.rotation.y=angle;
    box(v,0,.22,0,width,.42,.52,'#b5836e');
    box(v,0,.45,0,width+.12,.12,.62,'#e5cead');
    box(v,0,.516,0,width-.11,.045,.46,'#796751');
    const count=Math.ceil(width/.57);
    for(let i=0;i<count;i++) {
      const shrub=new THREE.Mesh(shrubGeometry,shrubColors[i%3]);
      shrub.position.set(width*((i+.5)/count-.5),.67,(i%2-.5)*.08);
      shrub.scale.set(width/count*.64,.23+(i%3)*.029,.30);
      shrub.rotation.y=i*1.71; shrub.castShadow=shrub.receiveShadow=true; v.add(shrub);
    }
    block(x,z,width*Math.abs(Math.cos(angle))+.56*Math.abs(Math.sin(angle)),
      width*Math.abs(Math.sin(angle))+.56*Math.abs(Math.cos(angle)));
  }
  for(const h of [[-104.2,53.57,3.35,0],[-95.1,53.52,4.14,0],
    [-32.30,-58.17,3.35,.04],[-125.35,80.15,2.65,Math.PI/2],
    [.72,81.5,2.37,0]]) hedge(...h);

  function bench(x,z,angle) {
    const b=group(); b.position.set(x,0,z); b.rotation.y=angle;
    for(const z of [-.19,0,.19]) box(b,0,.53,z,1.75,.098,.154,colors.timber);
    for(const y of [.81,1.03]) box(b,0,y,-.25-(y-.81)*.18,1.75,.164,.09,'#a37554');
    for(const u of [-.63,.63]) {
      box(b,u,.27,0,.108,.49,.38,colors.ink);
      const back=box(b,u,.79,-.31,.08,.70,.082,colors.ink); back.rotation.x=-.18;
      box(b,u,.466,0,.11,.072,.56,'#5a7064');
    }
    block(x,z,1.70,1.21);
  }
  function garden(x,z,scale=1) {
    const radius=4.25*scale;
    if (!vacant(x,z,radius)) return;
    occupy(x,z,radius);
    cylinder(root,x,.08,z,3.8*scale,3.8*scale,.16,'#cabfa0',10);
    cylinder(root,x,.23,z,2.66*scale,2.8*scale,.29,colors.pale,8);
    cylinder(root,x,.39,z,2.55*scale,2.54*scale,.14,'#8a9e69',8);
    for(let j=0;j<8;j++) {
      const a=j*Math.PI/4;
      const px=x+1.62*scale*Math.cos(a), pz=z+1.62*scale*Math.sin(a);
      cylinder(root,px,.58,pz,.43*scale,.48*scale,.41,'#728b63',7);
      cylinder(root,px,.83,pz,.30*scale,.32*scale,.19,j%3?'#d4ac69':'#cb8976',7);
    }
    tree(x,z,3.7*scale,'willow');
    bench(x+3*scale,z+.42,Math.PI/2);
    block(x,z,4.16*scale,4.16*scale);
  }
  [[-50,-64,1],[-24,-64,.83],[-36,-46,.88],[-46,-46,.82],[-50,0,.80],
    [21,-49,.83],[111,14,.95],[117,27,.9],[73,-80,.86]].forEach(p=>garden(...p));

  // The old reading garden, a rank of ginkgo, wind-pruned pines and the
  // waterside willows create larger patches of colour in the atlas view.
  const avenues = [
    [-68,29,-53,15,'poplar'],[-50,-48,-47,-75,'sycamore'],[-22,-63,-16,-50,'sycamore'],
    [-7,-44,11,-60,'poplar'],[35,-57,49,-71,'poplar'],[67,-77,97,-98,'pine'],
    [-137,75,-117,64,'willow'],[-107,38,-88,31,'sycamore'],[-14,91,12,89,'willow'],
    [99,-11,121,-14,'pine'],[127,-42,123,-25,'poplar'],
  ];
  for (const [x,z,nx,nz,type] of avenues) {
    const length=Math.hypot(nx-x,nz-z), n=Math.round(length/4.3);
    for(let i=0;i<=n;i++) plant(x+(nx-x)*i/n,z+(nz-z)*i/n,3.3+random()*.9,type);
  }

  function meadow(x,z,a,b,tone) {
    const shape=[];
    for(let j=0;j<11;j++) {
      const th=j*2*Math.PI/11, r=.84+.14*random();
      const px=x+a*r*Math.cos(th), pz=z+b*r*Math.sin(th);
      if(!isLand(px,pz)) return;
      shape.push([px,pz]);
    }
    kit.groundPolygon(root,shape,-.008,tone);
  }
  [[-77,84,12,7,-.32],[-105,100,11,6,-.31],[-24,-79,13,7,-.35],
    [0,-71,10,6,-.40],[-64,-63,11,6,-.31],[38,83,12,7,.41],
    [58,81,13,8,.46],[34,107,12,6,.43],[52,109,14,6,.44]].forEach(p=>fields(...p));

  const groves=[
    [-157,47,21,19,'sycamore'],[-130,9,17,14,'willow'],[-111,-49,19,17,'pine'],
    [-72,-68,23,12,'pine'],[-42,-95,20,12,'willow'],[-12,-93,19,17,'pine'],
    [15,-14,16,13,'poplar'],[51,-27,17,14,'pine'],[73,-4,16,17,'pine'],
    [152,-55,18,13,'pine'],[149,-15,18,15,'pine'],[103,34,20,16,'willow'],
    [68,51,22,13,'sycamore'],[38,67,15,17,'willow'],[-34,63,20,12,'sycamore'],
    [-64,83,20,14,'willow'],[-79,2,15,19,'sycamore'],[83,-91,9,5,'pine'],
  ];
  for(const [x,z,a,b,type] of groves) {
    const grass=type==='pine'?'#a2b17b':type==='sycamore'?'#c3bc81':'#b8c793';
    meadow(x,z,a,b,grass);
    for(let j=0;j<26;j++) {
      const th=random()*Math.PI*2, r=Math.sqrt(random());
      plant(x+a*r*Math.cos(th),z+b*r*Math.sin(th),2.8+random()*2.8,type);
    }
  }

  // Long grass in cultivated strips. The patch itself carries no collider;
  // a car can cut across a field when all four wheels are on the island.
  function fields(x,z,width,depth,angle) {
    const s=Math.sin(angle), c=Math.cos(angle);
    const point=(u,v)=>[x+c*u+s*v,z-s*u+c*v];
    if(!vacant(x,z,Math.hypot(width/2,depth/2))) return;
    const corners=[point(-width/2,-depth/2),point(width/2,-depth/2),
      point(width/2,depth/2),point(-width/2,depth/2)];
    kit.groundPolygon(root,corners,.002,'#c4b581');
    for(let i=0;i<Math.floor(depth/1.1);i++) {
      const v=-depth/2+.8+i*1.1;
      kit.groundPolygon(root,[point(-width/2+.5,v),point(width/2-.5,v),
        point(width/2-.5,v+.53),point(-width/2+.5,v+.53)],.009,
        i%3===0?'#b2a56a':'#97a570');
    }
    occupy(x,z,Math.min(width,depth)/2);
  }

  // The sign face looks toward the driver approaching the junction, while
  // the pennant points toward the named stop in the island's coordinate system.
  function waymark(cx,cz,tx,tz,label,sub,color) {
    let best;
    for(let i=0;i<19;i++) {
      const a=i*2*Math.PI/19, distance=5.3+(i%3)*.65;
      const x=cx+Math.cos(a)*distance,z=cz+Math.sin(a)*distance;
      if(!vacant(x,z,1.12)) continue;
      const score=Math.abs(roadDistance(x,z)-5.0);
      if(!best||score<best.score) best={x,z,score};
    }
    if(!best) return;
    const {x,z}=best;
    const g=group();g.position.set(x,0,z);
    cylinder(g,0,1.55,0,.12,.15,3.10,colors.timber,7);
    box(g,0,.17,0,.63,.34,.66,colors.pale);
    const length=Math.hypot(tx-cx,tz-cz), dx=(tx-cx)/length, dz=(tz-cz)/length;
    const sign=group(g);
    sign.rotation.y=-Math.atan2(dz,dx);
    box(sign,.46,2.65,0,2.9,.85,.16,color);
    const arrow=box(sign,1.83,2.65,0,.60,.60,.15,color);
    arrow.rotation.z=Math.PI/4;
    for(const side of [-1,1]) {
      const face=group(sign); face.rotation.y=side===1?0:Math.PI;
      inscription(face,label,sub,2.42,.69,side*.40,2.65,.09,color,'#ffedcb');
    }
    block(x,z,.26,.26); occupy(x,z,1.18);
  }
  waymark(-50,9,-56,2,'图书馆','LIBRARY',colors.ink);
  waymark(-64,27,-58,19,'学习与创新中心','DISCUSSION ROOM',colors.ink);
  waymark(-125,50,-132,54,'火炉火','HUO LU HUO',colors.brick);
  waymark(-12,85,-3,85,'麻辣渔夫','MALA YUFU',colors.brick);
  waymark(-4,-39,9,-39,'教学楼','TEACHING BUILDING',colors.ink);
  waymark(98,-34,106,-34,'研究工作室','RESEARCH STUDIO',colors.roof);
  waymark(23,-39,25,-45,'北湖','NORTH LAKE',colors.ink);

  // Sparse outcrops mark the water's edge. Every sample is kept on the
  // outside of the shore and away from bridge decks crossing the inlet.
  for(const contour of landContours) {
    for(let i=0;i<contour.length;i+=4) {
      const [ax,az]=contour[i],[bx,bz]=contour[(i+1)%contour.length];
      const d=Math.hypot(bx-ax,bz-az);
      if(d<.1) continue;
      for(const side of [-1,1]) {
        const dx=side*(bz-az)/d, dz=-side*(bx-ax)/d;
        const x=(ax+bx)/2+dx*3.8, z=(az+bz)/2+dz*3.8;
        if(isLand(x,z)||isLand(x+dx*2,z+dz*2)||roadDistance(x,z)<7) continue;
        const count=i%12===0?4:2;
        for(let j=0;j<count;j++) {
          const size=.64+random()*1.32;
          stone(x+dx*j*1.32,-2.08+size*.18,z+dz*j*1.28,
            size*1.10,size*.72,size*.74,j%2?'#a6a58e':'#a49883');
        }
        break;
      }
    }
  }
  campusBorders(kit,vacant);
  trees.finish();
  const animateLake = addNorthLake(kit, inscription);
  return elapsed => {
    animateLeaves(elapsed);
    animateHills(elapsed);
    animateLake(elapsed);
  };
}
