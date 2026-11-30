import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addHeroHair } from './hero-hair.js';
import { getHeroFaceTexture, getHeroEyeTexture, heroFaceUV } from './hero-complexion.js';

// Neck socket at the origin. The facial midline looks down +X.
const skull = [
  [-.017,.111,.110,.001], [-.015,.128,.085,.025], [-.007,.143,.053,.049],
  [.009,.151,.011,.072], [.031,.153,-.041,.096],
  [.055,.152,-.084,.121], [.079,.155,-.114,.142],
  [.104,.157,-.138,.153], [.142,.157,-.162,.165], [.18,.160,-.180,.178],
  [.225,.154,-.200,.184], [.270,.157,-.205,.190],
  [.32,.151,-.198,.187], [.365,.126,-.178,.167],
  [.403,.086,-.150,.130], [.43,.040,-.108,.076],
  [.441,-.032,-.046,.016],
];
const Y_EYE = .213;
const EYE_HALF = .0505;
const EYE_CENTER = .080;
const vertexMaterial = new THREE.MeshStandardMaterial({
  color: 0xffffff, vertexColors: true, roughness: .78,
});
const colors = new Map();
function pigment(value) {
  if (!colors.has(value)) colors.set(value, new THREE.Color(value));
  return colors.get(value);
}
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
function relief(y,z) {
  const a=Math.abs(z);
  // An oblique cheek plane leads into the temple. Keeping the cheek below the
  // orbit softly convex gives the drawn upper eyelid a quiet, clear surround.
  const cheekLine=.162+.19*(a-.094);
  return .0038*bump(y,a,cheekLine,.111,.045,.053)
    -.005*bump(y,a,.217,.080,.024,.046)
    +.006*bump(y,a,.246,.074,.019,.050)
    +.026*bump(y,z,.194,0,.070,.024)              // straight upper dorsum
    +.026*bump(y,z,.152,0,.025,.027)              // the turned tip
    +.009*bump(y,a,.144,.022,.014,.015)
    -.002*bump(y,a,.134,.020,.012,.016)
    +.003*bump(y,a,.113,.009,.015,.008)
    +.006*bump(y,z,.084,0,.025,.051)
    +.0028*bump(y,z,.086,0,.005,.041)             // upper lip bead
    +.0035*bump(y,z,.075,0,.006,.035)
    -.0013*bump(y,z,.064,0,.015,.033)
    +.0028*bump(y,z,.025,0,.029,.040);
}
function surface(y,z) {
  const front=section(y,1), back=section(y,2), width=section(y,3);
  const s=clamp(Math.abs(z)/width,0,1), c=Math.sqrt(1-s*s);
  return (front+back)/2 + (front-back)/2*(1-s**2.24)**(1/2.24) + relief(y,z)*c;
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
function sculptFace(parent, material) {
  const cols=96, rows=64, uv=[];
  const geometry=makeGrid(parent,cols,rows,(u,v)=>{
    const angle=(u-.5)*2*Math.PI;
    const t=angle-.38*Math.sin(angle), front=Math.cos(t);
    const y=mix(skull[0][0],skull.at(-1)[0],v);
    const far=section(y,2), near=section(y,1), w=section(y,3);
    const z=w*Math.sin(t);
    const x=front>=0 ? surface(y,z) : (near+far)/2+(near-far)/2*front;
    // Lift the mandibular ramus towards the ear, independently of the chin.
    const jaw=.021*THREE.MathUtils.smoothstep(1-front,.32,1.62)
      *THREE.MathUtils.smoothstep(.16-y,0,.12)*THREE.MathUtils.smoothstep(y,-.016,.046);
    // Keep a touch of expression when looking straight at the camera: one
    // brow is a little higher and the opposite mouth corner picks up the smile.
    const asymmetry=clamp(z/.046,-1,1)*(.0017*bump(y,Math.abs(z),.245,.071,.021,.065)
      -.0013*bump(y,Math.abs(z),.081,.047,.014,.026));
    uv.push(...heroFaceUV(y+jaw+asymmetry,z,front));
    return [x,y+jaw,z];
  });
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  parent.children.at(-1).material=material;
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
  const baseline=Y_EYE+.0118*(u-.46)+.0011*side;
  const arch=Math.max(0,Math.sin(Math.PI*u));
  const top=baseline+.0154*arch**.75*(1.08-.23*u);
  const bottom=baseline-.0112*arch**.84*(1.13-.32*u);
  return {z,baseline,top,bottom,arch};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  return surface(y,z)+.0014+.0030*arch*Math.max(.52,1-((y-baseline)/.026)**2);
}
const corneaOffset = .0009;
const eyeMidpoint = new THREE.Vector3();
for (const side of [-1,1]) {
  const {z,top,bottom} = eyeAt(.5,side);
  const y = (top+bottom)/2;
  eyeMidpoint.x += (eyeDepth(y,z,side)+corneaOffset)/2;
  eyeMidpoint.y += y/2;
}
export function getHeroEyePosition(head,out) {
  return head.localToWorld(out.copy(eyeMidpoint));
}
function faceStrip(parent, side, profile, shade, cols=24, rows=3) {
  makeGrid(parent,cols,rows,(u,v)=>{
    const {z,y,offset}=profile(u,v);
    const c=typeof shade==='number' ? pigment(shade) : shade(u,v);
    return [surface(y,z)+offset,y,z,c];
  },side<0);
}
function sculptEye(fixed, eyes, side) {
  // The iris, sclera, and inked lid edge share one painted corneal surface.
  // The blink morph follows the eyelid arc in 3D instead of flattening a decal.
  const uv=[], shut=[], lidUv=[];
  const geometry=makeGrid(eyes,48,10,(u,v)=>{
    const {z,baseline,top,bottom,arch}=eyeAt(u,side);
    const y=mix(bottom,top,v), depth=eyeDepth(y,z,side)+corneaOffset;
    const closedY=baseline-.0027*arch;
    uv.push(u,v);
    lidUv.push(clamp((closedY-bottom)/Math.max(.0001,top-bottom),0,1));
    shut.push(surface(closedY,z)+.0011,closedY+(v-.5)*.00045,z);
    return [depth,y,z];
  },side<0);
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setAttribute('lidUv',new THREE.Float32BufferAttribute(lidUv,1));
  geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(shut,3)];
  faceStrip(fixed,side,(u,v)=>{
    const {z,baseline,arch}=eyeAt(u,side);
    return {z,y:baseline-.0027*arch+(v-.5)*(.00025+.0022*arch),offset:.0008+.0002*arch};
  },(u)=>pigment(0x775649).clone().lerp(pigment(0xbc8975),1-Math.sin(Math.PI*u)),28,2);
}
function sculptEar(parent,side) {
  const contour=[
    [0,.183,0xcd9586],[.36,.191,0xd59884],[.59,.198,0xe9ad95],
    [.78,.208,0xefb99c],[.93,.198,0xe6ad92],[1,.176,0xd99e87],
  ];
  // A shared shell flows from the conchal bowl over the rolled helix and
  // back into the temporal surface. The upper rim is broader than the lobe.
  makeGrid(parent,38,contour.length-1,(u,v)=>{
    const angle=u*Math.PI*2, a=Math.cos(angle), b=Math.sin(angle);
    const [r,deep,col]=contour[Math.round(v*(contour.length-1))];
    const x=-.038+r*(a*(.025+.007*b)-.008*b);
    const y=.206+r*(.045*b+.0045*a);
    const z=side*(deep-.003+.004*r*b-.0017*r*a-.017*(r*b)**2);
    return [x,y,z,pigment(col)];
  },side<0);
  // Two tiny curved folds define the antihelix and tragus, particularly in profile.
  function fold(start,end,bow,width,depth,base) {
    makeGrid(parent,20,4,(u,v)=>{
      const t=Math.sin(Math.PI*u);
      const x=mix(start[0],end[0],u)+bow*t+(v-.5)*width*t;
      const y=mix(start[1],end[1],u);
      const z=side*(base+depth*t*Math.sin(Math.PI*v));
      return [x,y,z,pigment(0xe2a58b)];
    },side<0);
  }
  fold([-.039,.180],[-.047,.227],-.008,.007,.004,.197);
  fold([-.022,.191],[-.025,.206],.001,.0075,.004,.199);
}
function finishGroup(group) {
  // The sculpted pieces already occupy head space and carry their own colors.
  // Retain their indices so shared vertices are shaded once in each draw.
  const geometry=mergeGeometries(group.children.map(mesh=>mesh.geometry));
  const combined=new THREE.Mesh(geometry,vertexMaterial);
  combined.castShadow=true;
  group.clear().add(combined);
}
let prototype;
const eyesByHead=new WeakMap();
function artMaterial(map, fill) {
  return new THREE.MeshStandardMaterial({map,roughness:.96,metalness:0,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:fill});
}
function eyeMaterial() {
  const material=artMaterial(getHeroEyeTexture(),.12);
  // The eyelid obscures a stationary iris. Contracting an unchanged UV island
  // instead would make the pupil visibly flatten halfway through every blink.
  material.onBeforeCompile=shader=>{
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute float lidUv; varying vec2 vLidFrame; varying float vClosure;')
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vLidFrame=uv;
        vClosure=morphTargetInfluences[0];
        vMapUv.y=mix(vMapUv.y,lidUv,vClosure);
        vEmissiveMapUv.y=vMapUv.y;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec2 vLidFrame; varying float vClosure;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        float outer=smoothstep(0.015,0.15,min(vLidFrame.x,1.0-vLidFrame.x));
        float margin=0.12/max(0.14,1.0-vClosure);
        float lash=smoothstep(1.0-margin,1.0-margin*0.65,vLidFrame.y)*outer;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.095,0.053,0.051),lash*smoothstep(0.05,0.54,vClosure));`);
  };
  return material;
}
function buildHead() {
  const root=new THREE.Group(), details=new THREE.Group(), eyes=new THREE.Group();
  sculptFace(root,artMaterial(getHeroFaceTexture(),.08));
  for (const side of [-1,1]) {
    sculptEar(details,side);
    sculptEye(details,eyes,side);
  }
  finishGroup(details);
  const pairGeometry=mergeGeometries(eyes.children.map(mesh=>mesh.geometry));
  const pair=new THREE.Mesh(pairGeometry,eyeMaterial());
  pair.name='hero-eyes';
  root.add(details,pair);
  addHeroHair(root);
  root.name='hero-head';
  return root;
}
export function createHeroHead() {
  prototype??=buildHead();
  const head=prototype.clone(true);
  eyesByHead.set(head,head.getObjectByName('hero-eyes'));
  return head;
}
export function poseHeroHead(head,blink=0) {
  const eyes=eyesByHead.get(head);
  if (!eyes) return;
  const closed=clamp(blink,0,1);
  eyes.morphTargetInfluences[0]=closed;
  eyes.visible=closed<.96;
}
