import { BoxGeometry, CylinderGeometry, DataTexture, Group, LinearFilter, LinearMipmapLinearFilter,
  Mesh, MeshStandardMaterial, RepeatWrapping, SphereGeometry, SRGBColorSpace, Vector3 } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {batchStatic} from '../batch.js';

// Local floor plan in metres. The central strip x=8.2..10.2 leads to the
// terrace-side entry; the sauna has its own open doorway and step-free aisle.
export const wellnessSolids = [
  [4.64,5.68,-21.23,-19.02], [6.52,7.34,-20.87,-19.46], // cardio machines
  [4.32,5.13,-25.91,-22.46], // linen storage
  [10.54,12.84,-21.71,-18.99], [13.04,15.34,-21.71,-18.99], // stone tubs
  [10.58,10.69,-26.33,-23.13], [15.39,15.50,-26.33,-23.13],
  [10.58,15.50,-26.33,-26.22], [12.18,15.50,-23.24,-23.13],
  [10.79,15.26,-26.19,-25.10], [14.68,15.28,-24.28,-23.67], // cedar benches and stove
];

function waterGlints() {
  const size=96, pixels=new Uint8Array(size*size*4);
  for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
    const u=2*Math.PI*x/size,v=2*Math.PI*y/size;
    const a=Math.sin(3*u+2*Math.sin(v)+Math.cos(2*v-u));
    const b=Math.cos(4*v+u+Math.sin(v+2*u));
    const line=Math.max(0,1-Math.abs(a+b)*7)**2;
    const i=4*(y*size+x);
    pixels[i]=126+76*line; pixels[i+1]=169+69*line; pixels[i+2]=173+58*line; pixels[i+3]=255;
  }
  const map=new DataTexture(pixels,size,size);
  map.wrapS=map.wrapT=RepeatWrapping; map.repeat.set(1.6,2.1);
  map.generateMipmaps=true;map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter;
  map.colorSpace=SRGBColorSpace;map.needsUpdate=true;
  return map;
}

export function buildHillsideWellness(root) {
  const room=new Group();
  room.name='Hillside · private gym, thermal baths and cedar sauna';
  room.position.y=.18; root.add(room);
  const cube=new BoxGeometry(1,1,1);
  const drum=new CylinderGeometry(.5,.5,1,24);
  const sphere=new SphereGeometry(.5,12,8);
  const cushion=new RoundedBoxGeometry(1,1,1,2,.13);
  const finishes=new Map();
  function finish(name,color,roughness,metalness=0,extra={}) {
    const material=new MeshStandardMaterial({color,roughness,metalness,...extra});
    material.name='Wellness · '+name;
    finishes.set(name,material);
  }
  finish('graphite','#282a2a',.58,.19);
  finish('rubber','#171c1b',.88);
  finish('brushed metal','#8c928c',.29,.66);
  finish('bronze','#ad8864',.41,.54);
  finish('smoked oak','#524437',.68);
  finish('cedar','#b0825a',.66);
  finish('cedar shade','#8c644b',.72);
  finish('quartzite','#726f68',.38,.08);
  finish('stone lip','#99948a',.32);
  finish('linen','#e0d9c9',.97);
  finish('linen stripe','#b4b4a6',.91);
  finish('warm light','#f5cb8e',.4,0,{emissive:'#efac55',emissiveIntensity:.55});
  finish('console','#1e322f',.25,.15);
  finish('glass','#a9c5bd',.14,.06,{transparent:true,opacity:.17,depthWrite:false});
  const waves=waterGlints();
  finish('cold water','#64b5b9',.22,.10,{map:waves});
  finish('warm water','#8cbeb0',.24,.08,{map:waves});
  const up=new Vector3(0,1,0);
  function object(name,x,z) {
    const group=new Group(); group.name=name; group.position.set(x,0,z); room.add(group);return group;
  }
  function piece(g,geometry,material,x,y,z,w,h,d) {
    const mesh=new Mesh(geometry,finishes.get(material));
    mesh.position.set(x,y,z); mesh.scale.set(w,h,d);
    mesh.castShadow=!['glass','cold water','warm water'].includes(material); mesh.receiveShadow=true;
    g.add(mesh);return mesh;
  }
  const box=(g,m,x,y,z,w,h,d)=>piece(g,cube,m,x,y,z,w,h,d);
  const soft=(g,m,x,y,z,w,h,d)=>piece(g,cushion,m,x,y,z,w,h,d);
  const cyl=(g,m,x,y,z,w,h,d=w)=>piece(g,drum,m,x,y,z,w,h,d);
  function rod(g,m,a,b,diameter) {
    const v=new Vector3(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
    const tube=cyl(g,m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,diameter,v.length());
    tube.quaternion.setFromUnitVectors(up,v.normalize());return tube;
  }

  const run=object('Incline treadmill',5.16,-20.12);
  soft(run,'graphite',0,.17,0,1.04,.24,2.20);
  soft(run,'rubber',0,.295,.11,.70,.050,1.61);
  for(const side of [-1,1]) {
    soft(run,'brushed metal',side*.425,.275,.12,.087,.066,1.66);
    rod(run,'graphite',[side*.42,.23,-.71],[side*.42,1.14,-.52],.079);
    rod(run,'rubber',[side*.42,1.14,-.52],[side*.42,1.04,-.12],.056);
  }
  const console=soft(run,'graphite',0,1.21,-.54,.82,.37,.103);
  console.rotation.x=-.38;
  const screen=soft(run,'console',0,1.23,-.477,.44,.24,.025);screen.rotation.x=-.38;
  for(let i=0;i<7;i++){
    const h=.030+.045*(1+Math.sin(i*1.4))/2;
    box(run,'warm light',-.073+i*.023,1.215+h/2,-.444,.013,h,.005);
  }
  soft(run,'graphite',0,.34,-.85,.78,.19,.33);

  const bike=object('Studio cycle',6.93,-20.15);
  for(const z of [-.48,.45]) {
    rod(bike,'graphite',[-.36,.080,z],[.36,.080,z],.10);
    for(const x of [-.35,.35]) soft(bike,'rubber',x,.043,z,.105,.084,.135);
  }
  rod(bike,'graphite',[0,.12,-.43],[0,.82,-.23],.10);
  rod(bike,'bronze',[0,.16,.43],[0,.78,-.22],.079);
  rod(bike,'graphite',[0,.16,.40],[0,.42,.03],.11);
  rod(bike,'graphite',[0,.39,.02],[0,.89,.24],.078);
  soft(bike,'rubber',0,.91,.24,.30,.084,.31);
  const wheel=cyl(bike,'brushed metal',0,.35,-.31,.50,.112);
  wheel.rotation.z=Math.PI/2;
  for(const side of [-1,1]) {
    const hub=cyl(bike,'graphite',side*.061,.35,-.31,.36,.014);hub.rotation.z=Math.PI/2;
    rod(bike,'brushed metal',[side*.14,.41,.027],[side*.14,.41+side*.14,.027+side*.07],.030);
    box(bike,'rubber',side*.21,.41+side*.14,.027+side*.07,.13,.039,.105);
    rod(bike,'rubber',[side*.23,1.15,-.35],[side*.25,1.12,-.16],.050);
  }
  rod(bike,'brushed metal',[0,.77,-.22],[0,1.13,-.35],.047);
  rod(bike,'graphite',[-.23,1.15,-.35],[.23,1.15,-.35],.050);
  soft(bike,'console',0,1.19,-.38,.19,.17,.037).rotation.x=-.5;

  for(const [x,water] of [[11.69,'cold water'],[14.19,'warm water']]){
    const pool=object(water==='cold water'?'Cold plunge':'Hot plunge',x,-20.35);
    // Stone sides continue down past the water line; the rim has an open centre.
    box(pool,'graphite',0,.036,0,2.23,.07,2.64);
    for(const side of [-1,1]) {
      box(pool,'quartzite',side*1.042,.36,0,.20,.64,2.66);
      box(pool,'stone lip',side*1.04,.707,0,.22,.056,2.72);
      box(pool,'quartzite',0,.36,side*1.235,1.90,.64,.18);
      box(pool,'stone lip',0,.707,side*1.25,1.86,.056,.22);
    }
    box(pool,water,0,.604,0,1.91,.018,2.31);
    box(pool,'bronze',0,.465,1.329,.28,.041,.012);
    for(const xx of [-.43,.43]){
      rod(pool,'brushed metal',[xx,.72,.86],[xx,.91,.86],.029);
      rod(pool,'brushed metal',[xx,.91,.86],[xx,.91,1.23],.029);
      rod(pool,'brushed metal',[xx,.91,1.23],[xx,.72,1.23],.029);
    }
  }

  const sauna=object('Cedar sauna · open entry',0,0);
  box(sauna,'cedar shade',10.635,1.10,-24.73,.11,2.20,3.20);
  box(sauna,'cedar shade',15.445,1.10,-24.73,.11,2.20,3.20);
  box(sauna,'cedar shade',13.04,1.10,-26.275,4.92,2.20,.11);
  for(let i=0;i<17;i++) {
    const y=.13+i*.125, tone=i%3?'cedar':'cedar shade';
    box(sauna,tone,13.04,y,-26.204,4.70,.119,.032);
    for(const x of [10.706,15.372]) box(sauna,tone,x,y,-24.73,.034,.119,3.03);
  }
  // Two bench tiers, separated by a recessed amber strip. A clear opening at
  // the left of the glazed frontage leads to the benches from the central lane.
  for(const [z,y,depth] of [[-25.36,.39,.51],[-25.91,.78,.54]]) {
    for(const x of [10.97,14.97]) box(sauna,'cedar shade',x,y/2,z,.12,y,.39);
    for(let i=0;i<5;i++) box(sauna,'cedar',13.02,y,z-depth*.40+i*depth*.20,4.38,.089,depth*.18);
    box(sauna,'warm light',13.02,y-.082,z+depth*.42,4.25,.018,.014);
  }
  box(sauna,'smoked oak',13.04,2.18,-23.185,4.92,.12,.11);
  box(sauna,'cedar',13.04,2.21,-26.04,4.92,.12,.50);
  box(sauna,'glass',13.81,1.10,-23.185,3.24,2.04,.035);
  for(const x of [12.21,15.435]) box(sauna,'smoked oak',x,1.10,-23.185,.051,2.12,.083);
  box(sauna,'smoked oak',13.81,.065,-23.185,3.24,.072,.086);
  box(sauna,'graphite',14.98,.42,-23.97,.56,.82,.56);
  for(let i=0;i<8;i++) box(sauna,'brushed metal',14.98-.24+i*.069,.40,-23.683,.014,.68,.016);
  for(let i=0;i<8;i++){
    piece(sauna,sphere,'graphite',14.79+(i%3)*.157,.838+(i%2)*.027,-24.14+Math.floor(i/3)*.16,.18,.12,.15);
  }

  const linen=object('Fitted towel and water station',4.725,-24.185);
  box(linen,'smoked oak',0,.475,0,.79,.91,3.37);
  soft(linen,'stone lip',0,.955,0,.81,.067,3.45);
  for(let i=0;i<6;i++){
    box(linen,'cedar shade',.405,.46,-1.39+i*.555,.017,.81,.535);
    box(linen,'bronze',.417,.76,-1.39+i*.555,.015,.025,.13);
  }
  for(let i=0;i<7;i++){
    const towel=cyl(linen,i%3?'linen':'linen stripe',.02,1.076+Math.floor(i/4)*.156,-1.11+(i%4)*.19,.174,.34);
    towel.rotation.z=Math.PI/2;
  }
  const bottle=cyl(linen,'glass',0,1.18,.88,.16,.38);
  cyl(linen,'bronze',0,bottle.position.y+.19,.88,.10,.03);
  for(const z of [1.13,1.31]) cyl(linen,'linen',0,1.05,z,.103,.135);
  batchStatic(room);
  for(const geometry of [cube,drum,sphere,cushion]) geometry.dispose();
  for(const material of finishes.values()) material.dispose();
  return room;
}
