import * as THREE from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {addHeroHair} from './hero-hair.js';
import {complexion,eyeMaterial,pigment,portraitSurface} from './hero-complexion.js';

// Every horizontal section describes height, facial plane, nape and half
// breadth in neck-local space. +X is forward. The tapered menton and jaw
// hinge project into different planes when seen from a three-quarter turn.
const skull=[
  [-.011,.133,.130,.002],[-.008,.142,.096,.025],[-.002,.150,.056,.044],
  [.017,.156,-.012,.076],[.043,.154,-.070,.111],[.065,.156,-.104,.133],
  [.082,.154,-.123,.142],[.112,.153,-.146,.154],[.151,.151,-.170,.165],
  [.181,.149,-.184,.175],[.218,.146,-.196,.183],[.270,.157,-.205,.188],
  [.32,.151,-.198,.187],[.365,.126,-.178,.167],[.403,.086,-.150,.130],
  [.43,.040,-.108,.076],[.441,-.032,-.046,.016],
];
const Y_EYE=.208, EYE_HALF=.045, EYE_CENTER=.077;
const vertexMaterial=portraitSurface();
const clamp = THREE.MathUtils.clamp;
const mix = THREE.MathUtils.lerp;
function bump(y,z,cy,cz,ry,rz) {
  return Math.exp(-(((y-cy)/ry)**2 + ((z-cz)/rz)**2));
}
// Monotone cubic sections leave a continuous jaw and avoid visible latitude bands.
function section(y, field) {
  let i = 0;
  while (i < skull.length-2 && y > skull[i+1][0]) i++;
  const a=skull[i], b=skull[i+1];
  const delta=(b[field]-a[field])/(b[0]-a[0]);
  function tangent(n) {
    if (n <= 0 || n >= skull.length-1) return delta;
    const l=skull[n-1], m=skull[n], r=skull[n+1];
    const left=(m[field]-l[field])/(m[0]-l[0]);
    const right=(r[field]-m[field])/(r[0]-m[0]);
    return left*right <= 0 ? 0 : 2*left*right/(left+right);
  }
  const h=b[0]-a[0], t=clamp((y-a[0])/h,0,1), q=t*t, k=q*t;
  return (2*k-3*q+1)*a[field] + (k-2*q+t)*h*tangent(i)
    + (-2*k+3*q)*b[field] + (k-q)*h*tangent(i+1);
}
function lipLine(z) {
  const t=z/.057;
  return .0775+.0045*t*t+.0021*t+.00065*Math.cos(2*Math.PI*t);
}
function relief(y,z) {
  const a=Math.abs(z), seam=lipLine(z);
  // Long planar bridge, lifted tip and shallow wing. The eye recess flows
  // into the same malar plane instead of forming two separate spherical pits.
  const bone=.0071*bump(y,a,.160+.21*(a-.10),.096,.05,.064)
    -.0028*bump(y,a,.108+.55*(a-.118),.113,.043,.05)
    -.0065*bump(y,a,.210+.11*(a-.076),.081,.03,.048)
    +.0061*bump(y,a,.246+.09*(a-.08),.080,.022,.061);
  const nose=.019*bump(y,z,.209,0,.059,.026)
    +.022*bump(y,z,.167,0,.049,.022)
    +.0153*bump(y,z,.143,0,.018,.019)
    +.0089*bump(y,a,.136,.023,.014,.014)
    +.004*bump(y,z,.126,0,.015,.012);
  const mouth=.0106*bump(y,z,.089,0,.030,.051)
    +.004*bump(y,a,seam+.006,.009,.007,.024)
    -.0013*bump(y,z,seam,0,.003,.042)
    +.0047*bump(y,z,seam-.0077,0,.0075,.032)
    -.0028*bump(y,z,.053,0,.010,.033)
    +.0018*bump(y,z,.025,0,.017,.031)
    -.0022*bump(y,a,seam,.057,.010,.015);
  return bone+nose+mouth;
}
function surface(y,z) {
  const front=section(y,1), back=section(y,2), width=section(y,3);
  const s=clamp(Math.abs(z)/width,0,1), c=Math.sqrt(1-s*s);
  const exponent=2.17+.32*bump(y,z,.195,0,.10,.33);
  return (front+back)/2+(front-back)/2*(1-s**exponent)**(1/exponent)+relief(y,z)*c;
}
function makeGrid(parent, cols, rows, sample, reverse=false) {
  const positions=[], color=[], indices=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const [x,y,z,c]=sample(i/cols,j/rows);
    positions.push(x,y,z);
    if (c) color.push(c.r,c.g,c.b);
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const a=j*(cols+1)+i,b=a+1,d=a+cols+1,c=d+1;
    if (reverse) indices.push(a,b,d,b,c,d);
    else indices.push(a,d,b,b,d,c);
  }
  const geom=new THREE.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  if (color.length) geom.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geom.computeVertexNormals();
  const mesh=new THREE.Mesh(geom,vertexMaterial);
  mesh.castShadow=true;
  parent.add(mesh);
  return geom;
}
function sculptFace(parent) {
  const cols=112, rows=86;
  const geometry=makeGrid(parent,cols,rows,(u,v)=>{
    const angle=(u-.5)*2*Math.PI;
    const t=angle-.56*Math.sin(angle), front=Math.cos(t);
    const y=mix(skull[0][0],skull.at(-1)[0],v-.134*Math.sin(Math.PI*v));
    const far=section(y,2), near=section(y,1), w=section(y,3);
    const z=w*Math.sin(t);
    const x=front>=0 ? surface(y,z) : (near+far)/2+(near-far)/2*front;
    const jaw=.032*THREE.MathUtils.smoothstep(1-front,.27,1.82)
      *THREE.MathUtils.smoothstep(.20-y,0,.17)*THREE.MathUtils.smoothstep(y,-.017,.060);
    return [x,y+jaw,z,complexion(y+jaw,z,front)];
  });
  parent.children.at(-1).name='hero-face';
  // The seam runs up the back. Weld its normals before the batch is expanded.
  const normals=geometry.attributes.normal, normal=new THREE.Vector3(), end=new THREE.Vector3();
  for (let j=0;j<=rows;j++) {
    const a=j*(cols+1), b=a+cols;
    normal.fromBufferAttribute(normals,a).add(end.fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,normal.x,normal.y,normal.z); normals.setXYZ(b,normal.x,normal.y,normal.z);
  }
}
function eyeAt(u,side) {
  const z=side*(EYE_CENTER+(u*2-1)*EYE_HALF);
  const baseline=Y_EYE+.013*(u-.46)+.00035*side;
  const arch=Math.max(0,Math.sin(Math.PI*u));
  const top=baseline+.0123*arch**.71*(1.17-.4*u)*(1+.035*side);
  const bottom=baseline-.0111*arch**.93*(1.012-.12*u);
  const closed=baseline-.0047*arch;
  return {z,baseline,top,bottom,arch,closed};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  const cap=arch**.91*Math.max(.36,1-((y-baseline)/.024)**2);
  return surface(y,z)+.0015+.0063*cap;
}
const eyeMidpoint = new THREE.Vector3();
for (const side of [-1,1]) {
  const {z,top,bottom} = eyeAt(.5,side);
  const y = (top+bottom)/2;
  eyeMidpoint.x += (eyeDepth(y,z,side))/2;
  eyeMidpoint.y += y/2;
}
export function getHeroEyePosition(head,out) {
  return head.localToWorld(out.copy(eyeMidpoint));
}
function faceStrip(parent, side, profile, shade, cols=24, rows=3) {
  return makeGrid(parent,cols,rows,(u,v)=>{
    const {z,y,offset}=profile(u,v);
    const c=typeof shade==='number' ? pigment(shade) : shade(u,v);
    return [surface(y,z)+offset,y,z,c];
  },side<0);
}
function sculptEye(fixed,eyes,side) {
  const uv=[],shut=[],iris=[];
  const geometry=makeGrid(eyes,42,10,(u,v)=>{
    const {z,top,bottom,closed}=eyeAt(u,side);
    const y=mix(bottom,top,v);
    uv.push(u,v);
    iris.push(0,Y_EYE+.0037+.00055*side,side*(EYE_CENTER-.0007));
    shut.push(surface(closed,z)+.001,closed+(v-.5)*.00035,z);
    return [eyeDepth(y,z,side),y,z];
  },side<0);
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('irisOrigin',new THREE.Float32BufferAttribute(iris,3));
  geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(shut,3)];

  for(const upper of [true,false]) {
    // Each lid is a ribbon with a stationary outer edge and a mobile rim.
    const closedLid=[];
    const lid=makeGrid(fixed,38,5,(u,v)=>{
      const {z,top,bottom,closed,arch}=eyeAt(u,side);
      const rim=upper?top:bottom;
      const fold=rim+(upper ? .010 : -.009)*arch;
      const t=upper?v:1-v;
      const y=mix(rim,fold,t),shutY=mix(closed,fold,t);
      const depth=eyeDepth(rim,z,side)-surface(rim,z);
      const roll=.0011*Math.sin(t*Math.PI)*arch;
      const offset=mix(depth,-.0007,t)+roll;
      closedLid.push(surface(shutY,z)+mix(.0015,-.0007,t)+1.3*roll,shutY,z);
      const c=complexion(y,z,1).lerp(pigment(upper?0xab6045:0xb87155),.61*(1-t)**2);
      return [surface(y,z)+offset,y,z,c];
    },side<0);
    blendFaceNormals(lid,.83);
    lid.morphAttributes.position=[new THREE.Float32BufferAttribute(closedLid,3)];
    const lashShut=[];
    const lash=makeGrid(fixed,38,2,(u,v)=>{
      const {z,top,bottom,closed,arch}=eyeAt(u,side);
      const thickness=upper ? .0006+.0047*arch**.61*(.33+1.2*u) : .0003+.0016*arch**.57*(.29+1.28*u);
      const delta=(v-(upper ? .32 : .58))*thickness;
      const rim=upper?top:bottom;
      const y=rim+delta,shutY=closed+delta*(upper ? .80 : .28);
      lashShut.push(surface(shutY,z)+.0026,shutY,z);
      const ink=pigment(upper?0x753923:0xbd6d56).clone().lerp(pigment(0x281719),Math.min(1,u*(upper?4.1:.83)));
      return [eyeDepth(rim,z,side)+.0013,y,z,ink];
    },side<0);
    blendFaceNormals(lash,.93);
    lash.morphAttributes.position=[new THREE.Float32BufferAttribute(lashShut,3)];
  }
  // Taper both corners, leaving the warm waterline visible in the centre.
  faceStrip(fixed,side,(u,v)=>({
    y:Y_EYE+.0071+.00035*side+.0034*u+(v-.51)*.0033*(1-u),
    z:side*(.120+.008*u),offset:.003*(1-u)+.0006,
  }),0x2c1718,8,1);
  faceStrip(fixed,side,(u,v)=>{
    const {z,top,arch}=eyeAt(.073+.822*u,side);
    const y=top+.0086*arch+(v-.5)*.0019*Math.sin(Math.PI*u);
    return {z,y,offset:.0012};
  },(u,v)=>pigment(0xe39575).clone().lerp(pigment(0x794131),Math.sin(Math.PI*u)*(.97-.25*v)),28,2);
  // The crease under an open eye catches light near the cheek and fades
  // out by the inner corner. Wide pigment strokes stay legible at game scale.
  faceStrip(fixed,side,(u,v)=>{
    const {z,bottom,arch}=eyeAt(.22+.61*u,side);
    const y=bottom-.0076*arch+(v-.5)*.0016*Math.sin(Math.PI*u);
    return {z,y,offset:.0016};
  },(u,v)=>pigment(0xd78b67).clone().lerp(pigment(0xa45f4d),.53*Math.sin(u*Math.PI)),26,2);
  faceStrip(fixed,side,(u,v)=>{
    const {z,bottom,arch}=eyeAt(.27+.47*u,side);
    const y=bottom-.0052*arch+(v-.5)*.0014*Math.sin(Math.PI*u);
    return {z,y,offset:.0018};
  },0xf2af87,22,1);
  for(let n=0;n<2;n++) {
    faceStrip(fixed,side,(u,v)=>{
      const {z,top}=eyeAt(.963-.038*n+.033*u,side);
      const y=top+.0046*u+(v-.5)*.0014*Math.sin(Math.PI*u);
      return {z:z+side*.0058*u,y,offset:.0038-.002*u};
    },0x56362e,8,1);
  }
}
function blendFaceNormals(geometry,weight) {
  const positions=geometry.attributes.position,normals=geometry.attributes.normal;
  const n=new THREE.Vector3(), orbit=new THREE.Vector3(), delta=.0004;
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i), z=positions.getZ(i);
    orbit.set(2*delta,surface(y-delta,z)-surface(y+delta,z),surface(y,z-delta)-surface(y,z+delta)).normalize();
    n.fromBufferAttribute(normals,i).lerp(orbit,weight).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
}
function sculptBrow(parent,side) {
  const mid=(u)=>.241+.014*u+.0043*Math.sin(Math.PI*u)-.009*(u**5)+.00125*side;
  const profile=(u,v)=>{
    const w=.0112*(.18+.89*Math.sin(Math.PI*u)**.61)*(1-u**4)+.0005;
    return {z:side*(.029+.106*u+.0042*(1-v)*(1-u)**3),y:mid(u)+(v-.5)*w+.0014*v*(1-u),offset:.0025+.0016*Math.sin(Math.PI*v)};
  };
  const brow=faceStrip(parent,side,profile,(u,v)=>pigment(0x251d22).clone()
    .lerp(pigment(0x754939),.22*v+.56*(1-u)**8),36,4);
  blendFaceNormals(brow,.97);
  for(let n=0;n<9;n++) {
    faceStrip(parent,side,(u,v)=>{
      const at=n*.09+.105*u, height=.22+.835*u+(v-.5)*.145*Math.sin(Math.PI*u);
      const p=profile(at,height); p.offset+=.0017;
      return p;
    },0x422f2b,9,1);
  }
}
function sculptNostril(parent,side) {
  const opening=faceStrip(parent,side,(u,v)=>{
    const arch=Math.sin(Math.PI*u);
    const y=.1257+.0024*u+.0023*arch+(v-.5)*.0027*Math.sqrt(arch);
    return {y,z:side*(.010+.0165*u),offset:.00105};
  },(u,v)=>pigment(0xdc8867).clone().lerp(pigment(0x743928),(.51+.48*v)*Math.sin(Math.PI*u)**.36),18,3);
  blendFaceNormals(opening,.90);
  // One warm brush of reflected light follows the front of the nasal ridge.
  if(side===1) faceStrip(parent,side,(u,v)=>({
    y:.146+.024*u, z:.0019+.0018*u+.0014*Math.sin(3*u)+(v-.5)*.0036*Math.sin(Math.PI*u), offset:.0013,
  }),0xffe1ba,12,2);
  faceStrip(parent,side,(u,v)=>{
    const a=(u-.39)*1.58;
    const r=.013+(v-.5)*.0014*Math.sin(Math.PI*u);
    return {y:.133+r*Math.sin(a),z:side*(.019+r*Math.cos(a)),offset:.00105};
  },0xca795c,12,1);
}
function sculptLips(parent) {
  for(const upper of [false,true]) {
    const lip=faceStrip(parent,1,(u,v)=>{
      const z=(u-.5)*.115, arch=Math.sin(u*Math.PI);
      const thickness=upper ? .006+.0028*Math.sin(Math.abs(z)*122) : .0126;
      const y=lipLine(z)+(upper?v:v-1)*thickness*arch**.71;
      return {y,z,offset:.0012};
    },(u,v)=>{
      const t=upper?v:1-v;
      return pigment(upper?0xc7755b:0xe99477).clone().lerp(pigment(0xffbf9b),.94*t*t);
    },40,4);
    blendFaceNormals(lip,.80);
  }
  const mouth=faceStrip(parent,1,(u,v)=>{
    const z=(u-.5)*.119, arch=Math.sin(Math.PI*u);
    const w=.0016*arch**.38+.0011*Math.sin(2*Math.PI*u)**2+.0017*(1-arch)**5*Math.min(1,35*arch);
    return {y:lipLine(z)+(v-.5)*w,z,offset:.00205};
  },(u,v)=>pigment(0x874430).clone().lerp(pigment(0xaa5740),.53*v+.30*Math.sin(Math.PI*u)),48,3);
  blendFaceNormals(mouth,.96);
  faceStrip(parent,1,(u,v)=>{
    const z=(u-.4)*.024;
    return {y:lipLine(z)-.0069+(v-.5)*.0018*Math.sin(Math.PI*u),z,offset:.002};
  },0xffd4af,14,1);
}
function sculptEar(parent,side) {
  const bowl=pigment(0x8b4135), skin=pigment(0xffbe9a);
  // Tilt the pinna back and away from the temple. Its outer roll, forked
  // inner ridge and tragus all share one continuous surface with the lobe.
  makeGrid(parent,40,18,(u,r)=>{
    const angle=u*Math.PI*2, a=r*Math.cos(angle), b=r*Math.sin(angle);
    const helix=Math.exp(-(((r-.79)/.135)**2))*(.77+.23*b);
    const branch=bump(b,a,.09,-.34+.21*b,.46,.18)+.71*bump(b,a,.35,.02,.15,.37);
    const tragus=bump(b,a,-.10,.42,.18,.17);
    const roll=.012*helix+.007*branch+.008*tragus;
    const join=THREE.MathUtils.smoothstep(r,.81,1);
    const x=-.020+a*(.035+.006*b)-.011*b+.57*roll-.003*r*r;
    const y=.196+.051*b+.004*a;
    const depth=.19-.016*a+.007*b+roll-.008*b*b-.041*join;
    const tint=clamp(.14+.80*helix+.48*branch+.33*tragus+.85*Math.max(0,-b)-.19*a+.48*join,0,1);
    return [x,y,side*depth,bowl.clone().lerp(skin,tint)];
  },side<0);
}
function finishGroup(group) {
  // The sculpted pieces already occupy head space and carry their own colors.
  // Retain their indices so shared vertices are shaded once in each draw.
  const parts=group.children.map(mesh=>mesh.geometry);
  for(const geometry of parts) geometry.morphAttributes.position??=[geometry.attributes.position];
  const geometry=mergeGeometries(parts);
  const combined=new THREE.Mesh(geometry,vertexMaterial);
  combined.castShadow=true;
  combined.name='hero-lids-and-ears';
  group.clear().add(combined);
}
// The lip seam and the cheek beneath it use the same deformation field.
// A raised corner draws a little volume up towards the outer eye.
function smileTarget(geometry) {
  const position=geometry.attributes.position, smile=position.clone();
  for(let i=0;i<position.count;i++) {
    const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
    if(x<.055 || y>.19) continue;
    const a=Math.abs(z), weight=THREE.MathUtils.smoothstep(x,.055,.12);
    const mouth=weight*bump(y,a,.082,.057,.021,.034);
    const cheek=weight*bump(y,a,.115,.096,.043,.036);
    smile.setXYZ(i,x-.0018*mouth+.002*cheek,y+.0065*mouth+.0018*cheek,
      z+Math.sign(z)*(.004*mouth+.0008*cheek));
  }
  geometry.morphAttributes.position??=[position];
  geometry.morphAttributes.position.push(smile);
}
let prototype;
const featuresByHead=new WeakMap();
function buildHead() {
  const root=new THREE.Group(),details=new THREE.Group(),eyes=new THREE.Group();
  sculptFace(root);
  sculptLips(details);
  for(const side of [-1,1]) {
    sculptEar(details,side);
    sculptNostril(details,side);
    sculptBrow(details,side);
    sculptEye(details,eyes,side);
  }
  finishGroup(details);
  const pairGeometry=mergeGeometries(eyes.children.map(mesh=>mesh.geometry));
  const pair=new THREE.Mesh(pairGeometry,vertexMaterial);
  pair.name='hero-eyes';
  for(const mesh of [root.children[0],details.children[0]]) {
    smileTarget(mesh.geometry);
    mesh.updateMorphTargets();
  }
  root.add(details,pair);
  addHeroHair(root);
  const head=new THREE.Group();
  root.scale.z=.945;
  head.name='hero-head';
  head.add(root);
  return head;
}
export function createHeroHead() {
  prototype??=buildHead();
  const head=prototype.clone(true);
  const eyes=head.getObjectByName('hero-eyes'),gaze=new THREE.Vector2();
  eyes.material=eyeMaterial(gaze);
  featuresByHead.set(head,{eyes,gaze,lids:head.getObjectByName('hero-lids-and-ears'),
    face:head.getObjectByName('hero-face')});
  return head;
}

export function setHeroSmile(head,value=0) {
  const features=featuresByHead.get(head);
  if(!features) return;
  const smiling=clamp(value,0,1);
  features.face.morphTargetInfluences[1]=smiling;
  features.lids.morphTargetInfluences[1]=smiling;
}
// The neck follows the eyes with a small delay. Both joints use the same
// two fixations, with a longer forward gaze between them.
export function heroLook(time, delay=0, duration=.11, release=.15) {
  const phase=(time-delay)%7.6;
  const window=(start,stop)=>THREE.MathUtils.smoothstep(phase,start,start+duration)
    *(1-THREE.MathUtils.smoothstep(phase,stop,stop+release));
  return window(1.8,2.72)-window(4.65,5.35);
}
export function poseHeroHead(head,blink=0,time=0) {
  const features=featuresByHead.get(head);
  if (!features) return;
  const closed=clamp(blink,0,1);
  // The gaze and expression are independent of the physical eye socket.
  const glance=heroLook(time);
  features.gaze.set(-glance*.0037,glance*.00095);
  features.eyes.morphTargetInfluences[0]=closed;
  features.eyes.visible=closed<.96;
  features.lids.morphTargetInfluences[0]=closed;
}

// Portrait camera in head coordinates. Follow it only across the front
// arc so rotating to a profile or the back gently releases eye contact.
// Moving the irises changes neither the socket nor first-person tracking.
export function lookAtPortraitLens(head,lens,time) {
  const features=featuresByHead.get(head);
  if (!features) return;
  const yaw=Math.atan2(lens.z,lens.x);
  const lift=Math.atan2(lens.y-.2,Math.hypot(lens.x,lens.z));
  const weight=1-THREE.MathUtils.smoothstep(Math.abs(yaw),.62,1.34);
  const glance=heroLook(time);
  features.gaze.set(
    .0175*Math.sin(yaw)*weight-.0026*glance,
    .0105*Math.sin(lift)*weight+.0008*glance);
  setHeroSmile(head,weight*(.43+.08*Math.sin(time*1.35)));
}
