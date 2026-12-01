import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addHeroHair } from './hero-hair.js';
import { getHeroFaceTexture, getHeroEyeTexture, heroFaceUV } from './hero-complexion.js';

// Neck socket at the origin. The facial midline looks down +X.
const skull = [
  [-.017,.102,.101,.001], [-.014,.129,.077,.030], [-.006,.145,.048,.053],
  [.009,.154,.007,.077], [.031,.155,-.041,.102],
  [.055,.153,-.081,.124], [.079,.153,-.111,.140],
  [.104,.154,-.136,.153], [.142,.156,-.161,.165], [.18,.158,-.182,.176],
  [.225,.153,-.199,.184], [.270,.157,-.205,.190],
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
  // The cheek turns up and out toward the ear; the hollow turns down toward
  // the mouth. A constant-height cheek ridge reads as a stripe in profile.
  const malar=.168+.27*(a-.102);
  const mouthLine=.081+.004*(a/.052)**2+.0009*Math.sin(z*24);
  return .011*bump(y,a,malar,.108,.044,.057)
    -.0045*bump(y,a,.116+.28*(a-.112),.110,.046,.041)
    -.007*bump(y,a,.218,.078,.023,.047)
    +.006*bump(y,a,.240+.052*(a-.080),.076,.020,.051)
    +.0036*bump(y,a,.193+.095*(a-.080),.076,.010,.042)
    +.031*bump(y,z,.198,0,.064,.025)
    +.028*bump(y,z,.154,0,.021,.024)
    +.012*bump(y,a,.145,.025,.013,.014)
    -.0036*bump(y,a,.137,.021,.005,.011)
    +.0028*bump(y,a,.114,.009,.017,.0065)
    +.009*bump(y,z,.086,0,.023,.053)
    +.0058*bump(y,a,mouthLine+.006,.013,.0055,.022)
    -.0027*bump(y,z,mouthLine,0,.0032,.041)
    +.0057*bump(y,z,mouthLine-.008,0,.0075,.036)
    -.0016*bump(y,z,.057,0,.012,.034)
    +.0042*bump(y,z,.027,0,.026,.042);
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
    // Spend the existing rows on the lips and the eyelid margin. The covered
    // scalp needs fewer rings than the lower face.
    const y=mix(skull[0][0],skull.at(-1)[0],v-.092*Math.sin(Math.PI*v));
    const far=section(y,2), near=section(y,1), w=section(y,3);
    const z=w*Math.sin(t);
    const x=front>=0 ? surface(y,z) : (near+far)/2+(near-far)/2*front;
    // Lift the mandibular ramus towards the ear, independently of the chin.
    const jaw=.016*THREE.MathUtils.smoothstep(1-front,.24,1.72)
      *THREE.MathUtils.smoothstep(.20-y,0,.17)*THREE.MathUtils.smoothstep(y,-.017,.052);
    // Relax the inner brow and lift the two mouth corners by slightly
    // different amounts. The central lip seam stays on its sculpted ridge.
    const side=clamp(z/.046,-1,1), a=Math.abs(z);
    const expression=-.0048*bump(y,a,.244,.041,.019,.030)
      +side*.0026*bump(y,a,.245,.071,.021,.065)
      -(.0018+side*.0014)*bump(y,a,.081,.047,.014,.026);
    uv.push(...heroFaceUV(y+jaw+expression,z,front));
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
  const baseline=Y_EYE+.0096*(u-.46)+.00085*side;
  const arch=Math.max(0,Math.sin(Math.PI*u));
  const top=baseline+.0174*arch**.82*(1.12-.27*u);
  const bottom=baseline-.0123*arch**.90*(1.09-.21*u);
  return {z,baseline,top,bottom,arch};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  return surface(y,z)+.0014+.0039*arch*Math.max(.47,1-((y-baseline)/.027)**2);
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
  // Give the lid a turning plane between the lash line and the tarsal fold.
  // At both corners its height and projection taper into the existing orbit.
  // The outer edge sinks behind the textured face so the two surfaces meet
  // without a second drawn line or a visible material boundary.
  const lidSkin=pigment(0xe3b49d), lidEdge=pigment(0xa17366);
  const closedLid=[];
  const lid=makeGrid(fixed,32,6,(u,v)=>{
    const {z,top,baseline,arch}=eyeAt(u,side);
    const rim=top-.0006*arch;
    const fold=top+.0095*arch;
    const closed=baseline-.0027*arch;
    const y=mix(rim,fold,v), closedY=mix(closed,fold,v);
    const edge=eyeDepth(top,z,side)-surface(top,z)+corneaOffset;
    const offset=mix(edge,-.0016,v);
    closedLid.push(surface(closedY,z)+mix(.0007,-.0016,v)+.0013*Math.sin(Math.PI*v)*arch,closedY,z);
    const tint=lidEdge.clone().lerp(lidSkin,.27+.73*Math.sin(v*Math.PI*.5));
    return [surface(y,z)+offset,y,z,tint];
  },side<0);
  // The curved rim sits over the cornea. Blend its normals into the orbit
  // so a glancing light doesn't turn the entire lid into a bright stripe.
  const positions=lid.attributes.position, normals=lid.attributes.normal;
  const n=new THREE.Vector3(), orbit=new THREE.Vector3(), delta=.0004;
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i), z=positions.getZ(i);
    orbit.set(2*delta,surface(y-delta,z)-surface(y+delta,z),surface(y,z-delta)-surface(y,z+delta)).normalize();
    n.fromBufferAttribute(normals,i).lerp(orbit,.65).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
  lid.morphAttributes.position=[new THREE.Float32BufferAttribute(closedLid,3)];
  // The moist inner corner breaks the sharp point of the painted eye.
  faceStrip(fixed,side,(u,v)=>{
    const {z,top,bottom}=eyeAt(.085*u,side);
    const y=mix(bottom,top,v);
    return {z,y,offset:eyeDepth(y,z,side)-surface(y,z)+.0012-.004*u**2};
  },(u,v)=>pigment(0xc28c7c).clone().lerp(pigment(0xe4b5a0),.55*v),8,3);
  faceStrip(fixed,side,(u,v)=>{
    const {z,baseline,arch}=eyeAt(u,side);
    return {z,y:baseline-.0027*arch+(v-.5)*(.00025+.0022*arch),offset:.0008+.0002*arch};
  },(u)=>pigment(0x775649).clone().lerp(pigment(0xbc8975),1-Math.sin(Math.PI*u)),28,2);
}
function sculptEar(parent,side) {
  const bowl=pigment(0xc18979), skin=pigment(0xe6b59b);
  // The concha sits forward of the helix. The lobe hangs below it and is
  // flatter than the curled upper rim.
  makeGrid(parent,36,12,(u,r)=>{
    const angle=u*Math.PI*2, a=Math.cos(angle), b=Math.sin(angle);
    const x=-.035+r*(a*(.026+.006*b)-.011*b)-.003*r*r;
    const y=.205+r*(.046*b+.0035*a);
    const helix=Math.exp(-(((r-.75)/.19)**2))*(.75+.25*b);
    const join=THREE.MathUtils.smoothstep(r,.82,1);
    const depth=.187+.014*helix+.004*r*b-.012*(r*b)**2-.012*join;
    const tint=clamp(.26+.68*helix+.23*Math.max(0,-r*b)-.15*a*(1-r),0,1);
    return [x,y,side*depth,bowl.clone().lerp(skin,tint)];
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
  fold([-.038,.184],[-.045,.224],-.0055,.0068,.0038,.188);
  fold([-.044,.210],[-.037,.227],.002,.005,.0025,.189);
  fold([-.020,.194],[-.023,.207],.001,.0075,.0035,.190);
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
let prototype;
const featuresByHead=new WeakMap();
function artMaterial(map, fill, roughness) {
  return new THREE.MeshStandardMaterial({map,roughness,metalness:0,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:fill});
}
function eyeMaterial() {
  const material=artMaterial(getHeroEyeTexture(),.12,.52);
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
  sculptFace(root,artMaterial(getHeroFaceTexture(),.08,.83));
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
  featuresByHead.set(head,{eyes:head.getObjectByName('hero-eyes'),lids:head.getObjectByName('hero-lids-and-ears')});
  return head;
}
export function poseHeroHead(head,blink=0) {
  const features=featuresByHead.get(head);
  if (!features) return;
  const closed=clamp(blink,0,1);
  features.eyes.morphTargetInfluences[0]=closed;
  features.eyes.visible=closed<.96;
  features.lids.morphTargetInfluences[0]=closed;
}
