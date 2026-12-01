import * as THREE from 'three';
import { addScenery as addCoastalTerrain } from '../scenery.js';
import { nearNorthLake, routes } from './geography.js';
import { addNorthLake } from './lake.js';
import { elevenPlacesReserve } from './eleven-places.js';

// In the residential streets the trees are warm deciduous crowns. The groves
// around the lecture rooms are silver-green, and pines shelter the headlands.
const colors = {
  ink: '#294d50', chalk: '#f3ddb1', pale: '#e4ceb1', brick: '#ac614e',
  copper: '#bd7957', roof: '#54726d', timber: '#815e49', light: '#f3c675',
  pine: ['#365f55', '#53826a'], poplar: ['#749361', '#a8b675'],
  sycamore: ['#a29458', '#d1ad65'], willow: ['#689478', '#a4b879'],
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

export function addScenery(kit) {
  const { root, group, box, cylinder, beam, stone, shadow, polygon,
    random, isClear, isLand, roadDistance, hills, landContours, obstacles } = kit;
  // The common coastal renderer makes the actual ridge surfaces and places
  // their timberline at the surface height. The surrounding landscape is ours.
  const animateHills = addCoastalTerrain({ ...kit, landContours: [] });
  const occupied = [];
  const roofGeometry = pitchedRoof();
  const roofMaterials = new Map();

  function occupy(x, z, r) { occupied.push([x, z, r]); }
  function vacant(x, z, r) {
    return !nearNorthLake(x, z, r + 2.1) && !elevenPlacesReserve(x,z,r) && isClear(x, z, r) &&
      hills.every(h => ((x-h.x)/(h.rx+r))**2 + ((z-h.z)/(h.rz+r))**2 > 1) &&
      occupied.every(([a,b,s]) => (x-a)**2 + (z-b)**2 > (r+s)**2);
  }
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
    box(entry,sx,2.73,0,1.47,4.67,1.63,colors.brick);
    for(const y of [.69,2.9,4.5]) box(entry,sx,y,0,1.56,.15,1.77,colors.copper);
    box(entry,sx,5.12,0,1.96,.37,2.12,colors.chalk);
    box(entry,sx,5.48,0,2.37,.34,2.49,colors.roof);
    box(entry,side*7.67,.89,0,2.1,1.51,1.07,colors.brick);
    box(entry,side*7.67,1.69,0,2.3,.19,1.27,colors.pale);
    for(const d of [-1,1]) {
      box(entry,sx,3.57,d*.88,.42,.91,.14,colors.ink);
      box(entry,sx,3.6,d*.973,.27,.61,.08,colors.light);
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
  box(entry,0,5.09,.66,5.45,1.38,.30,colors.chalk);
  inscription(entry,'北京理工大学','BEIJING INSTITUTE OF TECHNOLOGY',5.20,1.15,0,5.09,.82,colors.ink,'#ffe1ac');

  function tree(x,z,h,type) {
    const leaves=colors[type];
    shadow(root,x+.23,z+.12,h*.25,h*.17);
    cylinder(root,x,.27*h,z,.045*h,.065*h,.54*h,colors.timber,6);
    if(type==='pine') {
      cylinder(root,x,.64*h,z,0,.29*h,.84*h,leaves[0],7);
      cylinder(root,x,.87*h,z,0,.205*h,.61*h,leaves[1],7);
    } else {
      const slender=type==='poplar';
      const w=(slender?.22:.35)*h;
      stone(x-.09*h,.65*h,z,w,slender?.48*h:.33*h,w*.84,leaves[0]);
      stone(x+.13*h,.81*h,z-.07*h,w*.77,slender?.37*h:.29*h,w*.77,leaves[1]);
    }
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
    const h=levels*1.18, edge=depth*.5;
    box(v,0,.12,0,width+.34,.24,depth+.32,'#c5b498');
    box(v,0,h*.5+.24,0,width,h,depth,facade);
    pitch(v,0,h+.23,0,width*.55,.63,depth+.48,roof);
    box(v,width*.30,h+.70,-depth*.23,.34,.94,.41,colors.brick);
    for (let k=0;k<levels;k++) {
      const y=1.03+k*1.18;
      for(const a of [-.32,0,.32]) {
        if(k===0 && a===0) {
          box(v,0,.93,edge+.025,.63,1.34,.06,colors.roof);
          box(v,0,.22,edge+.17,.98,.16,.42,'#e3c9a5');
        } else {
          box(v,a*width,y,edge+.035,.62,.61,.065,colors.chalk);
          box(v,a*width,y,edge+.080,.48,.46,.04,colors.ink);
        }
      }
      box(v,width*.5+.021,y,-depth*.16,.056,.57,.69,colors.roof);
    }
    block(x,z,Math.abs(Math.cos(angle))*width+Math.abs(Math.sin(angle))*depth,
      Math.abs(Math.sin(angle))*width+Math.abs(Math.cos(angle))*depth);
    occupy(x,z,r);
    return true;
  }

  // Offset lanes of terraced buildings; the intersections stay open even if
  // the road controls move during a later map revision.
  const houses=[
    [-110,32,.12],[-100,32,-.05],[-86,40,-.37],[-110,56,3.02],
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
  doorstep(-101.42,45.12,1.81,1.62);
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
    if(!isLand(x,z)||roadDistance(x,z)<3.40||occupied.some(([a,b,r])=>Math.hypot(a-x,b-z)<r+.18)) return;
    cylinder(root,x,.24,z,.25,.31,.48,'#8f8c77',6);
    cylinder(root,x,1.54,z,.080,.108,2.72,colors.ink,8);
    const tx=x-p.nx*.57,tz=z-p.nz*.57;
    beam(root,[x,2.64,z],[tx,2.96,tz],.067,colors.ink);
    cylinder(root,tx,2.91,tz,.17,.22,.17,colors.roof,7);
    cylinder(root,tx,2.78,tz,.17,.12,.19,'#f7d992',7);
    block(x,z,.25,.25);occupy(x,z,.44);
  }
  for(const p of [[0,[-115,49],1],[0,[-105,49],-1],[0,[-94,49],1],
    [0,[-84,48],-1],[0,[-70,35],1],[1,[-54,15],1],
    [2,[-48,-55],-1],[2,[-30,-55],1],[13,[-128,88],-1],
    [13,[-111,88],1],[14,[-7,85],1],[14,[12,85],-1]]) lamp(...p);

  function hedge(x,z,width,angle) {
    const v=group();v.position.set(x,0,z);v.rotation.y=angle;
    box(v,0,.22,0,width,.42,.52,'#b5836e');
    box(v,0,.45,0,width+.12,.12,.62,'#e5cead');
    box(v,0,.67,0,width-.13,.38,.54,'#73885e');
    block(x,z,width*Math.abs(Math.cos(angle))+.56*Math.abs(Math.sin(angle)),
      width*Math.abs(Math.sin(angle))+.56*Math.abs(Math.cos(angle)));
  }
  for(const h of [[-104.2,53.57,3.35,0],[-95.1,53.52,4.14,0],
    [-106.25,44.79,2.30,0],[-32.30,-58.17,3.35,.04],[-125.35,80.15,2.65,Math.PI/2],
    [.72,81.5,2.37,0]]) hedge(...h);

  const wheelGeometry=new THREE.TorusGeometry(.31,.049,5,14);
  const tyre=new THREE.MeshStandardMaterial({color:colors.ink,roughness:1});
  function bicycle(x,z,angle,frameColor) {
    const g=group();g.position.set(x,.14,z);g.rotation.y=angle;
    for(const px of [-.48,.48]) {
      const wheel=new THREE.Mesh(wheelGeometry,tyre);wheel.castShadow=true;
      wheel.position.set(px,.33,0);g.add(wheel);
      beam(g,[px-.29,.33,0],[px+.29,.33,0],.016,'#b0a995');
      beam(g,[px,.04,0],[px,.62,0],.016,'#b0a995');
    }
    const rear=[-.48,.33,0], crank=[-.04,.32,0], seat=[-.21,.74,0], front=[.27,.66,0];
    for (const [a,b] of [[rear,crank],[crank,seat],[seat,rear],[seat,front],[crank,front],[front,[.48,.33,0]]]) beam(g,a,b,.043,frameColor);
    beam(g,front,[.22,.86,0],.031,colors.ink);
    beam(g,[.22,.86,-.12],[.22,.86,.12],.034,colors.ink);
    box(g,-.23,.81,0,.28,.074,.13,colors.timber);
    block(x,z,1.16,.39);
  }
  bicycle(-96.27,45.03,-.11,'#b36148');
  bicycle(-95.32,45.38,-.31,'#619584');
  bicycle(-42.1,-58.63,.17,'#cc914c');

  function bench(x,z,angle) {
    const b=group(); b.position.set(x,0,z); b.rotation.y=angle;
    box(b,0,.53,0,1.75,.17,.56,colors.timber);
    box(b,0,.91,-.23,1.75,.43,.11,colors.copper);
    for(const u of [-.63,.63]) box(b,u,.28,0,.15,.5,.42,colors.ink);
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
  const animateLake = addNorthLake(kit, inscription);
  return elapsed => {
    animateHills(elapsed);
    animateLake(elapsed);
  };
}
