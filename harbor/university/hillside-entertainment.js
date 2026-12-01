import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { batchStatic } from '../batch.js';
import { buildHillsideWellness, wellnessSolids } from './hillside-wellness.js';

// Basement footprint and screening-room orientation from SAOTA's basement plan.
// The furniture, Ozone bar and blue cinema are documented in MASS Beverly's
// Hillside project book, pp. 102–111. All three floors use the same plan origin.
const floor = .18, top = 3.02;
const outline = [
  [-13.6,.4],[14.5,.4],[14.5,-9],[16.3,-9],[16.3,-27.15],
  [3.58,-27.15],[3.58,-22.05],[-6.5,-22.05],[-6.5,-14.7],[-13.6,-14.7],
];
const innerPartitions = [
  [-6.5,-14.7,1.1,-14.7], [3.6,-14.7,3.6,-22.05],
  [3.6,-17.4,8.1,-17.4], [10.3,-17.4,16.3,-17.4],
];
const screeningRows = [-2.9,-.65,1.60];
const garageBays = [-3.6,-7.40,-11.2];
const wineWall = [11.02,14.05,-8.05,-7.49];
const cellarReturn = [13.36,14.05,-12.8,-8.05];
const glassDisplay = [11.27,15.86,-17.29,-16.42];
const barFootprint = [7.18,11.70,-10.95,-9.58];
const liftCabin = [[4.25,6.55,-4.26,-4.15],[4.25,4.38,-4.19,-2.78],[6.42,6.55,-4.19,-2.78]];
const wallThickness = .16;
const wallRuns = outline.map(([x,z],i) => [x,z,...outline[(i+1)%outline.length]]);
export const lowerPartitions=[...wallRuns,...innerPartitions];

function wallBox([x,z,endX,endZ]) {
  const h=wallThickness/2;
  return [Math.min(x,endX)-h,Math.max(x,endX)+h,Math.min(z,endZ)-h,Math.max(z,endZ)+h];
}
export const lowerSolids = [
  ...lowerPartitions.map(wallBox),
  ...screeningRows.map(x=>[x-.70,x+.80,-21.06,-16.55]),
  ...garageBays.map(z=>[-12.30,-7.13,z-1.15,z+1.15]),
  barFootprint,wineWall,cellarReturn,glassDisplay,...liftCabin,...wellnessSolids,
];

export const lowerStops = [
  {id:'hillside-cinema',x:2.62,z:-15.69,zh:'私人放映厅',en:'Screening room',
    detailZh:'三排钴蓝色软座朝向银幕，墙边的白色灯带一直折到顶面。',
    detailEn:'Three tiers of cobalt seating face the screen. White light strips fold from wall to ceiling.',
    target:[-6.1,-18.55]},
  {id:'hillside-wine',x:5.70,z:-9.34,zh:'酒廊与 Ozone 吧台',en:'Wine gallery and Ozone bar',
    detailZh:'黄铜柜体托起透光石纹台面。面对吧台可以看见整墙横放的酒瓶。',
    detailEn:'A bronze base holds a luminous stone counter. Horizontal bottles line the wall beyond.',
    target:[10.75,-9.70]},
  {id:'hillside-garage',x:-4.78,z:-6.0,zh:'藏车廊',en:'Motor gallery',
    detailZh:'沿着车头走过排灯和磨石地面，就能从藏车区走进放映厅。',
    detailEn:'A row of ceiling lights traces the motor gallery on the way to the screening room.',
    target:[-9.85,-7.4]},
  {id:'hillside-wellness',x:9.2,z:-19.4,zh:'健身与水疗',en:'Fitness and spa',
    detailZh:'穿过两组器械之间的过道，后方是雪松桑拿，两座独立池分别用于热浴和冷浸。',
    detailEn:'A central aisle leads past the equipment to a cedar sauna and separate hot and cold plunge pools.',
    target:[12.8,-23.0]},
];

function textileMap() {
  const n=128, pixels=new Uint8Array(n*n*4);
  let seed=51;
  const rand=()=>{seed=(1664525*seed+1013904223)>>>0;return seed/4294967296;};
  const lattice=Array.from({length:32*32},rand);
  function grain(x,y,steps) {
    const dx=x/n*steps,dy=y/n*steps, ix=Math.floor(dx),iy=Math.floor(dy);
    const sx=dx-ix,sy=dy-iy;
    const s=(a,b)=>lattice[(a%steps)+(b%steps)*32];
    return (1-sy)*((1-sx)*s(ix,iy)+sx*s(ix+1,iy))+
      sy*((1-sx)*s(ix,iy+1)+sx*s(ix+1,iy+1));
  }
  for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
    const pile=.39*grain(x,y,32)+.18*grain(x,y,8)+.43*rand();
    const fleck=Math.max(0,pile-.35);
    const k=(y*n+x)*4;
    pixels[k]=10+35*fleck;pixels[k+1]=29+66*fleck;pixels[k+2]=51+97*fleck;pixels[k+3]=255;
  }
  const map=new THREE.DataTexture(pixels,n,n);
  map.colorSpace=THREE.SRGBColorSpace;
  map.wrapS=map.wrapT=THREE.RepeatWrapping;map.repeat.set(3,2);
  map.magFilter=THREE.LinearFilter; map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function onyxMap() {
  // Flowing banded calcite, for the luminous slab at the valet bar.
  const w=256,h=128,pixels=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const u=i/w,v=j/h, wave=v+Math.sin(u*8.2+v*4)*.17+Math.sin(u*17-v*8)*.045;
    const vein=(Math.sin(wave*67+Math.sin(u*14)*1.6)*.5+.5)**7;
    const smoke=.5+.5*Math.sin(wave*21-u*7);
    const k=(j*w+i)*4;
    pixels[k]=248-53*vein-28*smoke;pixels[k+1]=236-64*vein-38*smoke;
    pixels[k+2]=213-71*vein-39*smoke;pixels[k+3]=255;
  }
  const map=new THREE.DataTexture(pixels,w,h);
  map.colorSpace=THREE.SRGBColorSpace; map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

function furnishings() {
  const cube=new THREE.BoxGeometry(), cushion=new RoundedBoxGeometry(1,1,1,1,.15);
  const tube=new THREE.CylinderGeometry(1,1,1,10), sphere=new THREE.SphereGeometry(1,12,8);
  const geometries=new Set([cube,cushion,tube,sphere]), materials=new Map();
  function mat(color,finish='stone') {
    const key=color+finish;
    if(!materials.has(key)) {
      const metal=finish==='metal'||finish==='polish';
      materials.set(key,new THREE.MeshStandardMaterial({
        color,roughness:finish==='fabric'?.93:finish==='polish'?.18:metal?.36:.67,
        metalness:metal?.46:0,
        ...(finish==='lamp'?{emissive:color,emissiveIntensity:.72}:{}),
      }));
    }
    return materials.get(key);
  }
  function part(parent,g,m,x,y,z) {
    const piece=new THREE.Mesh(g,m);piece.position.set(x,y,z);
    piece.castShadow=true;piece.receiveShadow=true;parent.add(piece);return piece;
  }
  function solid(parent,x,y,z,w,h,d,color,finish) {
    const piece=part(parent,cube,typeof color==='string'?mat(color,finish):color,x,y,z);
    piece.scale.set(w,h,d);return piece;
  }
  function soft(parent,x,y,z,w,h,d,col) {
    const p=part(parent,cushion,mat(col,'fabric'),x,y,z);p.scale.set(w,h,d);return p;
  }
  function cylinder(parent,x,y,z,r,h,col,finish='metal') {
    const p=part(parent,tube,mat(col,finish),x,y,z);p.scale.set(r,h,r);return p;
  }
  function line(parent,a,b,r,col,finish='metal') {
    const start=new THREE.Vector3(...a),end=new THREE.Vector3(...b);
    const delta=end.clone().sub(start),mid=start.add(end).multiplyScalar(.5);
    const p=cylinder(parent,mid.x,mid.y,mid.z,r,delta.length(),col,finish);
    p.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());return p;
  }
  function group(parent,x=0,y=0,z=0,name='') {
    const g=new THREE.Group();g.name=name;g.position.set(x,y,z);parent.add(g);return g;
  }
  const custom=g=>{geometries.add(g);return g;};
  function dispose() {for(const g of geometries)g.dispose();for(const m of materials.values())m.dispose();}
  return {solid,soft,cylinder,line,group,part,mat,sphere,custom,dispose};
}

function floorShell(a,g,cut) {
  const slabs=[
    [-13.6,14.5,-14.7,.4],[14.5,16.3,-14.7,-9],[-6.5,16.3,-22.05,-14.7],
    [3.58,16.3,-27.15,-22.05],
  ];
  for(const [x0,x1,z0,z1] of slabs) {
    a.solid(g,(x0+x1)/2,floor/2,(z0+z1)/2,x1-x0,floor,z1-z0,'#b3a99c');
    a.solid(cut,(x0+x1)/2,top+.043,(z0+z1)/2,x1-x0,.083,z1-z0,'#aaa498');
    for(let x=Math.ceil(x0/2.4)*2.4;x<x1;x+=2.4) {
      a.solid(g,x,floor+.001,(z0+z1)/2,.012,.002,z1-z0,'#9d968a');
    }
    for(let z=Math.ceil(z0/1.2)*1.2;z<z1;z+=1.2) {
      a.solid(g,(x0+x1)/2,floor+.001,z,x1-x0,.002,.010,'#a79e91');
    }
  }
  for(const [index,run] of [...wallRuns,...innerPartitions].entries()) {
    const [x0,x1,z0,z1]=wallBox(run), x=(x0+x1)/2,z=(z0+z1)/2;
    const towardsCamera=index===0 || index===1 || index===3 || index===10 || index===11;
    const parent=towardsCamera?cut:g;
    const col=index>=10?'#6a6464':'#aba298';
    a.solid(g,x,.25,z,x1-x0,.14,z1-z0,'#504e49');
    a.solid(parent,x,(top+.32)/2,z,x1-x0,top-.32,z1-z0,col);
    a.solid(parent,x,top-.06,z,x1-x0+.016,.08,z1-z0+.016,'#484746');
  }
}

function theater(a,g,cut) {
  const west=-6.34,mid=-18.48;
  const carpet=new THREE.MeshStandardMaterial({map:textileMap(),roughness:.99});
  const dirt=a.solid(g,-1.41,floor+.012,mid,9.92,.021,7.13,carpet);
  dirt.castShadow=false;
  a.solid(cut,-1.40,3.002,mid,9.98,.051,7.12,'#36363b');
  a.solid(g,west-.040,1.60,mid,.065,2.80,6.97,'#353538');
  for(const side of [-1,1]) {
    a.solid(g,west+.003,1.62,mid+side*2.96,.016,2.76,.68,'#414044');
    a.line(g,[west+.015,.72,mid+side*3.00],[west+.015,1.42,mid+side*2.72],.010,'#302f33','stone');
  }
  a.solid(g,west+.035,1.71,mid,.115,2.24,5.21,'#17181c');
  for(const [end,z] of [['back',-21.93],['front',-14.82]]) {
    const container=end==='front'?cut:g;
    const maxX=end==='front'?1.03:3.48;
    for(let x=west+.55;x+.52<maxX;x+=1.10) {
      a.solid(container,x,1.58,z,1.086,2.56,.048,'#38383c');
      a.line(container,[x-.5,1.36,z+(end==='front'?-.03:.03)],
        [x+.5,1.62,z+(end==='front'?-.03:.03)],.009,'#29292c','stone');
    }
  }
  // Three stripes continue from the wall onto the ceiling. Ceiling pieces
  // disappear in the plan view so a visitor can still see the seat tiers.
  for(const x of [-5.25,-1.7,1.7]) {
    a.solid(g,x,1.61,-21.84,.095,2.78,.075,'#fff4e3','lamp');
    a.solid(cut,x,2.99,mid,.095,.057,6.82,'#fff4e3','lamp');
  }
  a.solid(cut,-1.45,2.99,mid,9.70,.06,.08,'#fff9f0','lamp');
  const cols=['#165585','#184c77','#1b5684'];
  screeningRows.forEach((x,row)=>{
    const rise=.16*row;
    a.solid(g,x,floor+.07+rise/2,mid,1.50,.14+rise,4.50,carpet);
    a.solid(g,x-.749,floor+.080+rise,mid,.011,.019,4.43,'#c6ab83','lamp');
    const y=floor+.14+rise;
    for(const z of [-20.33,-18.82,-17.31]) {
      a.soft(g,x+.06,y+.25,z,.98,.34,1.40,cols[row]);
      const back=a.soft(g,x+.53,y+.62,z,.23,.70,1.41,cols[row]);
      back.rotation.z=-.15;
      a.soft(g,x+.38,y+.57,z,.18,.42,.85,'#25465e').rotation.z=-.23;
      a.soft(g,x+.42,y+.64,z+.40,.20,.34,.32,(row%2)?'#3f4856':'#285069').rotation.x=.16;
      a.line(g,[x+.591,y+.76,z-.67],[x+.591,y+.76,z+.67],.009,'#49647a','fabric');
      for(const side of [-1,1]) a.soft(g,x+.065,y+.43,z+side*.65,.97,.26,.14,cols[row]);
      const table=a.cylinder(g,x-.43,y+.45,z-.56,.225,.025,'#ab8f68');
      table.scale.x*=1.36;a.cylinder(g,x-.43,y+.22,z-.56,.025,.44,'#565453');
    }
  });
  // Concealed lights skim the dark back of the room without exposing a
  // luminous open ceiling in first person.
  a.solid(cut,3.43,2.90,mid,.028,.028,6.77,'#cebda9','lamp');
}

function wineGallery(a,g,cut) {
  const bottle=a.custom(new THREE.LatheGeometry(
    [[0,0],[.052,.015],[.052,.208],[.048,.226],[.021,.255],[.018,.324],[.021,.344],[0,.344]]
      .map(([r,y])=>new THREE.Vector2(r,y)),8));
  const finishes=['#364c34','#5c643c','#654645','#364743'];
  for(const [length,x,z,angle] of [[3.03,12.535,-7.77,0],[4.75,13.76,-10.425,Math.PI/2]]) {
    const rack=a.group(g,x,floor,z);rack.rotation.y=angle;
    a.solid(rack,0,1.34,.30,length,2.64,.075,'#29434a','polish');
    const bays=Math.max(1,Math.round(length/.68)), width=length/bays;
    for(let b=0;b<=bays;b++) {
      const dx=-length/2+b*width;
      a.solid(rack,dx,1.35,.035,.045,2.63,.54,'#726451','metal');
    }
    for(let j=0;j<6;j++) {
      const yy=.34+j*.39;
      a.solid(rack,0,yy,.02,length,.035,.48,'#735942');
      a.solid(rack,0,yy-.028,-.20,length,.018,.015,'#f0cd83','lamp');
      for(let b=0;b<bays;b++) for(let t=0;t<2+(b+j)%2;t++) {
        const dx=-length/2+(b+.5)*width+(t-.5-((b+j)%2)/2)*width*.24;
        const bay=a.group(rack,dx,yy+.081,.20);bay.rotation.x=-Math.PI*.5-.07;
        a.part(bay,bottle,a.mat(finishes[(b+t+j)%finishes.length],'polish'),0,0,0);
        a.cylinder(bay,0,.14,0,.053,.082,(b+j)%3===0?'#cab89c':'#e2dbc2','fabric');
        a.cylinder(bay,0,.321,0,.020,.043,(b+t)%2?'#aa8d61':'#713d42');
      }
    }
  }
  // The catalogue's valet photograph shows a luminous agate surface on an
  // asymmetrical bronze Ozone cabinet and a suspended three-tube light.
  const shape=new THREE.Shape();
  [[-2.18,-.55],[1.29,-.67],[2.20,-.16],[1.73,.62],[-1.74,.66],[-2.18,-.55]]
    .forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
  const counter=new THREE.Group();counter.position.set(9.43,floor,-10.25);g.add(counter);
  const plinth=a.custom(new THREE.ExtrudeGeometry(shape,{depth:.98,bevelEnabled:false}));
  const cabinet=a.part(counter,plinth,a.mat('#8c7554','metal'),0,0,0);
  cabinet.rotation.x=-Math.PI/2;
  const slabGeometry=a.custom(new THREE.ShapeGeometry(shape));
  const pos=slabGeometry.getAttribute('position'),uv=slabGeometry.getAttribute('uv');
  for(let i=0;i<pos.count;i++) uv.setXY(i,(pos.getX(i)+2.2)/4.4,(pos.getY(i)+.66)/1.34);
  const agate=new THREE.MeshStandardMaterial({map:onyxMap(),roughness:.20,metalness:.06,emissive:'#e5ce9f',emissiveIntensity:.18});
  const top=a.part(counter,slabGeometry,agate,0,.986,0);top.rotation.x=-Math.PI/2;
  for(const [i,x] of [-.71,0,.71].entries()) {
    a.line(counter,[x-.60,2.46-i*.13,-.09],[x+.62,2.46-i*.13,.13],.052,'#aa936c');
    a.line(counter,[x-.54,2.40-i*.13,-.07],[x+.55,2.40-i*.13,.11],.018,'#ffddb4','lamp');
    a.line(counter,[x,2.47-i*.13,.02],[x,2.81,.02],.006,'#63574e');
  }
  const vase=a.custom(new THREE.LatheGeometry(
    [[.12,0],[.19,.04],[.23,.17],[.20,.29],[.14,.32],[.127,.312],[.184,.282],[.208,.17],[.17,.055],[.12,.026]]
      .map(([r,y])=>new THREE.Vector2(r,y)),10));
  const smokeGlass=new THREE.MeshStandardMaterial({color:'#a4a299',metalness:.24,
    roughness:.12,transparent:true,opacity:.58,depthWrite:false});
  a.part(counter,vase,smokeGlass,.43,1.002,0);
  // The blue mirrored niche and polished spheres are visible beyond the bar
  // in the catalogue. Set the display into a shallow gallery at the spa wall.
  const display=a.group(g,13.57,floor,-16.91);
  a.solid(display,0,.13,0,4.58,.26,.78,'#545e61','metal');
  a.solid(display,0,1.52,-.28,4.54,2.57,.13,'#255c76','polish');
  a.solid(display,0,2.79,-.12,4.53,.038,.42,'#8ec4cc','lamp');
  for(const col of [-2.27,-.76,.76,2.27]) a.solid(display,col,1.51,-.12,.029,2.55,.15,'#484d4e','metal');
  const chrome=a.mat('#adc5ca','polish');
  for(let i=0;i<30;i++) {
    const turn=i*2.39996, y=.36+i*.075, radius=.122+.043*Math.sin(i*1.71);
    const sphere=a.part(display,a.sphere,chrome,-.40+Math.cos(turn)*.27,y,.09+Math.sin(turn)*.12);
    sphere.scale.setScalar(radius);
  }
  const hues=['#887459','#7e6550','#685947','#978976','#775548','#665c50','#8f7661'];
  // Mineral tesserae beside the bar, like the warm-toned composition on the
  // wall opposite the glass in the design team's valet photograph.
  a.solid(cut,16.12,1.64,-12.60,.090,1.93,4.66,'#665444');
  for(let row=0;row<5;row++) for(let col=0;col<12;col++) {
    const z=-14.84+col*.385, y=.89+row*.363;
    const index=(col*3+row*5+Math.floor((col+row)/3))%hues.length;
    a.solid(cut,16.066,y,z,.033,.356,.378,hues[index]);
    const split=a.custom(new THREE.BufferGeometry());
    split.setAttribute('position',new THREE.Float32BufferAttribute([
      0,0,0,0,.347,0,0,.347,.366,
    ],3));split.computeVertexNormals();
    const plane=a.part(cut,split,a.mat(hues[(index+2)%hues.length]),16.046,y-.173,z-.183);
    plane.rotation.y=Math.PI;plane.position.z+=.366;
  }
}

function bodyShell(slices) {
  const vertices=[],indices=[];
  for(const [x,w,bottom,shoulder,roof,topW] of slices) {
    vertices.push(x,bottom,-w*.92,x,bottom,w*.92,x,shoulder,w,x,roof,topW,x,roof,-topW,x,shoulder,-w);
  }
  for(let k=0;k<slices.length-1;k++) for(let j=0;j<6;j++) {
    const i=k*6+j,next=k*6+(j+1)%6;indices.push(i,next+6,next,i,i+6,next+6);
  }
  for(let i=1;i<5;i++) {
    const o=(slices.length-1)*6;indices.push(0,i,i+1,o,o+i+1,o+i);
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setIndex(indices);g.computeVertexNormals();return g;
}

function motorGallery(a,g,cut) {
  const wheels=a.custom(new THREE.CylinderGeometry(.32,.32,.17,20));
  const rim=a.custom(new THREE.CylinderGeometry(.238,.238,.023,20));
  const paint=['#485d63','#887463','#56565c'];
  garageBays.forEach((z,i)=>{
    const car=a.group(g,-9.72,floor+.025,z);car.name='Motor gallery · display coupe';
    const length=i===1?1.07:1, tint=paint[i];
    const body=a.custom(bodyShell([
      [-2.22,.66,.29,.51,.56,.53],[-1.82,.87,.24,.64,.73,.70],
      [-1.12,.94,.22,.75,.80,.73],[.46,.93,.21,.70,.78,.75],
      [1.48,.90,.24,.64,.71,.65],[2.20,.76,.30,.46,.51,.53],
    ]));
    a.part(car,body,a.mat(tint,'polish'),0,0,0).scale.x=length;
    const glasshouse=a.custom(bodyShell([
      [-1.36,.70,.69,.78,.80,.62],[-.62,.75,.72,1.06,1.22,.56],
      [.12,.73,.73,1.06,1.21,.55],[.94,.69,.73,.80,.81,.55],
    ]));
    a.part(car,glasshouse,a.mat('#2a3a40','polish'),0,0,0);
    a.solid(car,-.22,1.218,0,.75,.032,1.02,tint,'polish');
    for(const side of [-1,1]) {
      const s=side;
      a.line(car,[-1.31,.776,s*.68],[-.59,1.205,s*.553],.021,tint,'polish');
      a.line(car,[.12,1.202,s*.551],[.90,.788,s*.67],.019,tint,'polish');
      a.line(car,[-1.28,.783,s*.71],[.89,.783,s*.701],.013,'#a7a99e');
      a.line(car,[-.37,.789,s*.742],[-.34,1.19,s*.56],.018,'#272b2c');
      const mirror=a.part(car,a.sphere,a.mat(tint,'polish'),.44,.86,s*.898);
      mirror.scale.set(.115,.062,.095);
      a.line(car,[.4,.82,s*.747],[.44,.851,s*.881],.021,tint);
      const wheelZ=.879*side;
      for(const x of [-1.43,1.41]) {
        const w=a.part(car,wheels,a.mat('#292b2d'),x,.34,wheelZ);w.rotation.x=Math.PI/2;
        const hub=a.part(car,rim,a.mat('#7e8180','metal'),x,.34,wheelZ+side*.090);hub.rotation.x=Math.PI/2;
        for(let n=0;n<5;n++) {
          const r=n*Math.PI*2/5;
          a.line(car,[x,.34,wheelZ+side*.106],[x+Math.cos(r)*.19,.34+Math.sin(r)*.19,wheelZ+side*.106],.012,'#c7c4b5');
        }
      }
      a.line(car,[-1.5,.64,side*.887],[1.32,.55,side*.888],.012,'#b0ada4');
      a.solid(car,-.21,.70,side*.933,.17,.023,.018,'#b3afa7','metal');
      a.solid(car,1.931*length,.543,side*.62,.40,.044,.21,'#e0eae7','lamp').rotation.y=side*.13;
      a.line(car,[2.205*length,.487,side*.68],[2.21*length,.467,side*.43],.018,'#e9eae2','lamp');
      a.solid(car,-2.174*length,.51,side*.53,.077,.086,.26,'#922d32');
    }
    a.solid(car,2.204*length,.397,0,.019,.132,.77,'#202125');
    for(const y of [.362,.396,.429])a.solid(car,2.219*length,y,0,.014,.009,.68,'#676966','metal');
    a.solid(car,-2.20*length,.35,0,.055,.103,.30,'#a6aaa6');
    a.solid(g,-9.73,.194,z-1.48,5.58,.012,.033,'#d9d2c0');
    a.solid(cut,-9.73,top-.04,z,4.6,.07,.16,'#fff1d9','lamp');
  });
}

function elevator(a,g) {
  const x=5.4;
  for(const [x0,x1,z0,z1] of liftCabin) {
    a.solid(g,(x0+x1)/2,1.57,(z0+z1)/2,x1-x0,2.78,z1-z0,'#394348','polish');
  }
  for(const side of [-1,1]) {
    a.solid(g,x+side*1.10,1.55,-2.85,.10,2.74,.16,'#7b6954','metal');
    a.solid(g,x+side*.985,1.55,-2.86,.042,2.74,.105,'#574d40','metal');
    a.solid(g,x+side*1.019,1.52,-2.755,.018,2.55,.013,'#f0d4a3','lamp');
  }
  a.solid(g,x,2.90,-2.85,2.30,.13,.19,'#866f53','metal');
  a.solid(g,6.49,1.22,-2.705,.085,.14,.02,'#e9d7a7','lamp');
  a.solid(g,x,.192,-3.01,2.08,.015,.39,'#a19988','metal');
}

export function buildHillsideEntertainment(parent) {
  const a=furnishings(), root=new THREE.Group();
  parent.add(root);root.name='Hillside · lower entertainment level';
  root.userData.hillsideLightingRoot=true;root.userData.hillsideLightLevel=.55;
  const visible=a.group(root),cut=a.group(root);cut.userData.hideInPlan=true;
  floorShell(a,visible,cut);theater(a,visible,cut);wineGallery(a,visible,cut);motorGallery(a,visible,cut);elevator(a,visible);
  batchStatic(visible);batchStatic(cut);
  a.dispose();
  const screen=new THREE.Mesh(new THREE.PlaneGeometry(5.014,2.035),
    new THREE.MeshBasicMaterial({color:'#35373b',toneMapped:false}));
  screen.name='Hillside cinema screen';screen.rotation.y=Math.PI/2;
  screen.position.set(-6.225,1.71,-18.48);
  root.add(screen);
  buildHillsideWellness(root);
  return root;
}
