import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addHeroHair } from './hero-hair.js';
import { getHeroFaceTexture, getHeroEyeTexture, getHeroSkinRoughness, heroFaceUV } from './hero-complexion.js';

// Neck socket at the origin. The facial midline looks down +X.
const skull = [
  [-.017,.116,.105,.003], [-.013,.148,.068,.047], [-.002,.161,.032,.075],
  [.013,.167,-.014,.091], [.033,.164,-.067,.118],
  [.056,.154,-.111,.144], [.080,.152,-.135,.154],
  [.105,.155,-.149,.157], [.142,.158,-.168,.166], [.18,.159,-.185,.177],
  [.225,.153,-.199,.183], [.270,.157,-.205,.188],
  [.32,.151,-.198,.187], [.365,.126,-.178,.167], [.403,.086,-.150,.130],
  [.43,.040,-.108,.076], [.441,-.032,-.046,.016],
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
  const malar=.177+.24*(a-.102);
  const mouthLine=.081+.0028*(a/.052)**2+.0007*Math.sin(z*24);
  // The brow, cheek and mandible form three ledges around the softer orbit
  // and buccal hollow. Keep broad transitions where skin crosses the bone.
  const bone=.016*bump(y,a,malar,.108,.043,.054)
    -.0095*bump(y,a,.121+.23*(a-.112),.104,.041,.049)
    +.006*bump(y,a,.082,.136,.028,.024)
    -.012*bump(y,a,.218,.080,.024,.052)
    +.012*bump(y,a,.246+.043*(a-.080),.066,.019,.061)
    +.003*bump(y,a,.192+.10*(a-.080),.078,.010,.046);
  // A slender nasion widens into paired domes and separate alar wings.
  // The soft steps along the ridge stay legible in side light.
  const nose=.023*bump(y,z,.215,0,.064,.029)
    +.026*bump(y,z,.183,0,.046,.025)
    +.020*bump(y,z,.158,0,.025,.023)
    +.010*bump(y,a,.154,.011,.017,.014)
    +.018*bump(y,a,.146,.030,.015,.013)
    -.0020*bump(y,a,.136,.026,.006,.009)
    +.009*bump(y,z,.134,0,.021,.013);
  const mouth=.003*bump(y,a,.114,.009,.017,.006)
    +.010*bump(y,z,.087,0,.025,.052)
    +.0065*bump(y,a,mouthLine+.006,.012,.0055,.020)
    -.0032*bump(y,z,mouthLine,0,.0035,.044)
    +.0075*bump(y,z,mouthLine-.009,0,.0075,.034)
    -.004*bump(y,z,.056,0,.011,.031)
    +.007*bump(y,z,.026,0,.021,.043)
    -.002*bump(y,a,.082,.050,.006,.009);
  return bone+nose+mouth;
}
function surface(y,z) {
  const front=section(y,1), back=section(y,2), width=section(y,3);
  const s=clamp(Math.abs(z)/width,0,1), c=Math.sqrt(1-s*s);
  // Broader jaw corners and a softer transition to the temple, independent
  // of the nose depth. A single oval made the jaw disappear in three quarters.
  const exponent=2.17+.43*bump(y,z,.079,0,.055,.29);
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
    const jaw=.022*THREE.MathUtils.smoothstep(1-front,.24,1.72)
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
  const baseline=Y_EYE+.0082*(u-.46)+.00085*side;
  const arch=Math.max(0,Math.sin(Math.PI*u));
  const top=baseline+.0170*arch**.93*(1.07-.10*u)*(1+.014*side);
  const bottom=baseline-.0112*arch**.96*(1.08-.17*u);
  return {z,baseline,top,bottom,arch};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  // The cornea projects in front of the orbit. Looking across its lateral
  // edge should show a rounded eye behind the eyelid instead of a flat print.
  const cap=arch**.95*Math.max(.37,1-((y-baseline)/.022)**2);
  return surface(y,z)+.0011+.010*cap;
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
  return makeGrid(parent,cols,rows,(u,v)=>{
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
  geometry.setAttribute('eyeSide',new THREE.Float32BufferAttribute(new Float32Array(lidUv.length).fill(side),1));
  geometry.morphAttributes.position=[new THREE.Float32BufferAttribute(shut,3)];
  // Give the lid a turning plane between the lash line and the tarsal fold.
  // At both corners its height and projection taper into the existing orbit.
  // The outer edge sinks behind the textured face so the two surfaces meet
  // without a second drawn line or a visible material boundary.
  const lidSkin=pigment(0xe3b49d), lidEdge=pigment(0x92675c);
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
    const tint=lidEdge.clone().lerp(lidSkin,.20+.80*Math.sin(v*Math.PI*.5));
    return [surface(y,z)+offset,y,z,tint];
  },side<0);
  // The curved rim sits over the cornea. Blend its normals into the orbit
  // so a glancing light doesn't turn the entire lid into a bright stripe.
  softenLidNormals(lid,.65);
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
function softenLidNormals(geometry,weight) {
  const positions=geometry.attributes.position,normals=geometry.attributes.normal;
  const n=new THREE.Vector3(), orbit=new THREE.Vector3(), delta=.0004;
  for(let i=0;i<positions.count;i++){
    const y=positions.getY(i), z=positions.getZ(i);
    orbit.set(2*delta,surface(y-delta,z)-surface(y+delta,z),surface(y,z-delta)-surface(y,z+delta)).normalize();
    n.fromBufferAttribute(normals,i).lerp(orbit,weight).normalize();
    normals.setXYZ(i,n.x,n.y,n.z);
  }
}
// The lower lid supports the cornea across the centre and fades into the
// tear trough at each end. Its outer edge is buried in the cheek surface.
function sculptLowerLid(parent,side) {
  const skin=pigment(0xe6b29a), rim=pigment(0xc99180);
  const lid=faceStrip(parent,side,(u,v)=>{
    const {z,bottom,arch}=eyeAt(u,side);
    const y=bottom-(.0105*arch+.0002)*(1-v);
    const edge=eyeDepth(bottom,z,side)-surface(bottom,z)+.0002;
    const offset=mix(-.0017,edge,v)+.00055*Math.sin(v*Math.PI)*arch;
    return {y,z,offset};
  },(u,v)=>skin.clone().lerp(rim,.24*v*v*Math.sin(u*Math.PI)),32,4);
  softenLidNormals(lid,.90);
}
function sculptEar(parent,side) {
  const bowl=pigment(0xbd8e7b), skin=pigment(0xe6b29a);
  // The concha sits forward of the helix. The lobe hangs below it and is
  // flatter than the curled upper rim.
  makeGrid(parent,36,12,(u,r)=>{
    const angle=u*Math.PI*2, a=Math.cos(angle), b=Math.sin(angle);
    const x=-.032+r*(a*(.028+.005*b)-.010*b)-.003*r*r;
    const y=.201+r*(.052*b+.0045*a);
    const helix=Math.exp(-(((r-.75)/.19)**2))*(.75+.25*b);
    const join=THREE.MathUtils.smoothstep(r,.82,1);
    const depth=.187+.013*helix+.005*r*b-.010*(r*b)**2-.016*join;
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
  return new THREE.MeshStandardMaterial({map,roughness,roughnessMap:getHeroSkinRoughness(),metalness:0,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:fill});
}
function eyeMaterial(gaze) {
  const map=getHeroEyeTexture();
  const material=new THREE.MeshPhysicalMaterial({map,color:0xf6efeb,roughness:.26,metalness:0,specularIntensity:.18,
    clearcoat:.035,clearcoatRoughness:.19,ior:1.30,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:.045});

  // The eyelid obscures a stationary iris. Contracting an unchanged UV island
  // instead would make the pupil visibly flatten halfway through every blink.
  material.onBeforeCompile=shader=>{
    shader.uniforms.heroGaze={value:gaze};
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute float lidUv; attribute float eyeSide; uniform vec2 heroGaze; varying vec2 vLidFrame; varying float vClosure;')
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vLidFrame=uv;
        vClosure=morphTargetInfluences[0];
        vMapUv.y=mix(vMapUv.y,lidUv,vClosure);
        // Only the iris moves. Fade out the offset toward the tear duct and
        // the lid margins to keep lashes and the outer sclera stationary.
        float centre=smoothstep(0.04,0.23,min(uv.x,1.0-uv.x));
        float aperture=smoothstep(0.02,0.22,min(uv.y,1.0-uv.y));
        vMapUv+=heroGaze*vec2(eyeSide,1.0)*centre*aperture*(1.0-vClosure);
        vEmissiveMapUv=vMapUv;`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\nvarying vec2 vLidFrame; varying float vClosure;')
      .replace('#include <map_fragment>',`#include <map_fragment>
        float outer=smoothstep(0.015,0.15,min(vLidFrame.x,1.0-vLidFrame.x));
        float lidShade=smoothstep(0.52,1.0,vLidFrame.y)*outer;
        diffuseColor.rgb*=mix(vec3(1.0),vec3(0.84,0.79,0.78),lidShade);
        float margin=0.12/max(0.14,1.0-vClosure);
        float lash=smoothstep(1.0-margin,1.0-margin*0.65,vLidFrame.y)*outer;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.095,0.053,0.051),lash*smoothstep(0.05,0.54,vClosure));`);
  };
  return material;
}
function buildHead() {
  const root=new THREE.Group(), details=new THREE.Group(), eyes=new THREE.Group();
  sculptFace(root,artMaterial(getHeroFaceTexture(),.027,.82));
  for (const side of [-1,1]) {
    sculptEar(details,side);
    sculptLowerLid(details,side);
    sculptEye(details,eyes,side);
  }
  finishGroup(details);
  const pairGeometry=mergeGeometries(eyes.children.map(mesh=>mesh.geometry));
  const pair=new THREE.Mesh(pairGeometry,vertexMaterial);
  pair.name='hero-eyes';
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
  featuresByHead.set(head,{eyes,gaze,lids:head.getObjectByName('hero-lids-and-ears')});
  return head;
}
export function poseHeroHead(head,blink=0,time=0) {
  const features=featuresByHead.get(head);
  if (!features) return;
  const closed=clamp(blink,0,1);
  // Two short fixations between blinks, separated by a longer forward gaze.
  // Both eyes look in the same world direction; the UV islands are mirrored.
  const phase=time%7.6;
  const window=(start,stop)=>THREE.MathUtils.smoothstep(phase,start,start+.11)
    *(1-THREE.MathUtils.smoothstep(phase,stop,stop+.15));
  const near=window(1.8,2.72),far=window(4.65,5.35);
  features.gaze.set(.032*near-.027*far,-.021*near+.030*far);
  features.eyes.morphTargetInfluences[0]=closed;
  features.eyes.visible=closed<.96;
  features.lids.morphTargetInfluences[0]=closed;
}
