import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addHeroHair } from './hero-hair.js';
import { getHeroFaceTexture, getHeroEyeTexture, getHeroSkinRoughness, heroFaceUV } from './hero-complexion.js';

// Neck socket at the origin. The facial midline looks down +X.
const skull = [
  [-.017,.123,.104,.012], [-.014,.141,.076,.039], [-.003,.153,.034,.062],
  [.016,.159,-.015,.089], [.039,.158,-.067,.116],
  [.065,.156,-.110,.136], [.080,.156,-.130,.144],
  [.106,.156,-.151,.153], [.145,.154,-.171,.165], [.18,.156,-.185,.176],
  [.225,.145,-.199,.183], [.270,.157,-.205,.188],
  [.32,.151,-.198,.187], [.365,.126,-.178,.167], [.403,.086,-.150,.130],
  [.43,.040,-.108,.076], [.441,-.032,-.046,.016],
];
const Y_EYE = .211;
const EYE_HALF = .044;
const EYE_CENTER = .076;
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
function lipLine(z) {
  return .081+.0038*(z/.052)**2+.0013*Math.sin(z*24);
}
function relief(y,z) {
  const a=Math.abs(z);
  // The cheek turns up and out toward the ear; the hollow turns down toward
  // the mouth. A constant-height cheek ridge reads as a stripe in profile.
  const malar=.177+.24*(a-.102);
  const mouthLine=lipLine(z);
  // The brow, cheek and mandible form three ledges around the softer orbit
  // and buccal hollow. Keep broad transitions where skin crosses the bone.
  const bone=.009*bump(y,a,malar,.098,.053,.066)
    -.0025*bump(y,a,.118+.35*(a-.119),.115,.046,.066)
    +.001*bump(y,a,.082,.126,.037,.043)
    -.012*bump(y,a,.216,.080,.025,.058)
    +.010*bump(y,a,.247+.101*(a-.080),.072,.024,.067)
    +.0028*bump(y,a,.195+.10*(a-.080),.075,.009,.037);
  // A slender nasion widens into paired domes and separate alar wings.
  // The soft steps along the ridge stay legible in side light.
  const nose=.020*bump(y,z,.213,0,.064,.032)
    +.022*bump(y,z,.175,0,.048,.026)
    +.020*bump(y,z,.152,0,.022,.023)
    +.007*bump(y,a,.150,.010,.016,.013)
    +.015*bump(y,a,.144,.028,.017,.014)
    -.001*bump(y,a,.134,.022,.007,.011)
    +.011*bump(y,z,.129,0,.021,.011);
  const mouth=.0018*bump(y,a,.110,.009,.019,.007)
    +.012*bump(y,z,.094,0,.040,.053)
    +.006*bump(y,a,mouthLine+.007,.012,.008,.022)
    -.0019*bump(y,z,mouthLine,0,.0036,.043)
    +.007*bump(y,z,mouthLine-.009,0,.008,.035)
    -.0026*bump(y,z,.055,0,.011,.037)
    +.005*bump(y,z,.024,0,.024,.045)
    -.002*bump(y,a,mouthLine,.053,.009,.011);
  return bone+nose+mouth;
}
function surface(y,z) {
  const front=section(y,1), back=section(y,2), width=section(y,3);
  const s=clamp(Math.abs(z)/width,0,1), c=Math.sqrt(1-s*s);
  // Broader jaw corners and a softer transition to the temple, independent
  // of the nose depth. A single oval made the jaw disappear in three quarters.
  const exponent=2.20+.11*bump(y,z,.079,0,.085,.29);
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
  const cols=112, rows=84, uv=[];
  const geometry=makeGrid(parent,cols,rows,(u,v)=>{
    const angle=(u-.5)*2*Math.PI;
    const t=angle-.56*Math.sin(angle), front=Math.cos(t);
    // Spend more samples on the face than the covered scalp. Precision here
    // keeps the nostrils and lid margins flush against the curved surface.
    const y=mix(skull[0][0],skull.at(-1)[0],v-.134*Math.sin(Math.PI*v));
    const far=section(y,2), near=section(y,1), w=section(y,3);
    const z=w*Math.sin(t);
    const x=front>=0 ? surface(y,z) : (near+far)/2+(near-far)/2*front;
    // Lift the mandibular ramus towards the ear, independently of the chin.
    const jaw=.022*THREE.MathUtils.smoothstep(1-front,.24,1.72)
      *THREE.MathUtils.smoothstep(.20-y,0,.17)*THREE.MathUtils.smoothstep(y,-.017,.052);
    // Relax the inner brow and lift the two mouth corners by slightly
    // different amounts. The central lip seam stays on its sculpted ridge.
    const side=clamp(z/.046,-1,1), a=Math.abs(z);
    const brow=bump(y,a,.245,.076,.031,.079), lip=bump(y,z,.081,0,.029,.081);
    const expression=(.002+side*.0025-.21*(y-.245))*brow
      -(.0003+side*.0016)*bump(y,a,.081,.047,.014,.026)
      -.24*(y-.081)*lip;
    uv.push(...heroFaceUV(y+jaw+expression,z*(1+.19*lip),front));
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
  const baseline=Y_EYE+.009*(u-.46)+.00085*side;
  const arch=Math.max(0,Math.sin(Math.PI*u));
  const top=baseline+.0112*arch**.79*(1.24-.46*u)*(1+.055*side);
  const bottom=baseline-.0098*arch**.92*(.89+.15*u);
  return {z,baseline,top,bottom,arch};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  // The cornea projects in front of the orbit. Looking across its lateral
  // edge should show a rounded eye behind the eyelid instead of a flat print.
  const cap=arch**.95*Math.max(.33,1-((y-baseline)/.017)**2);
  return surface(y,z)+.0010+.007*cap;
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
  const lidSkin=pigment(0xc69481), lidEdge=pigment(0x995b4a);
  const closedLid=[];
  const lid=makeGrid(fixed,32,6,(u,v)=>{
    const {z,top,baseline,arch}=eyeAt(u,side);
    const rim=top-.0004*arch;
    const fold=top+.0105*arch;
    const closed=baseline-.0027*arch;
    const y=mix(rim,fold,v), closedY=mix(closed,fold,v);
    const edge=eyeDepth(top,z,side)-surface(top,z)+corneaOffset;
    const offset=mix(edge,-.0008,v)+.0011*Math.sin(Math.PI*v)*arch;
    closedLid.push(surface(closedY,z)+mix(.0016,-.0008,v)+.0025*Math.sin(Math.PI*v)*arch,closedY,z);
    const tint=lidEdge.clone().lerp(lidSkin,.24+.76*Math.sin(v*Math.PI*.5));
    return [surface(y,z)+offset,y,z,tint];
  },side<0);
  // The curved rim sits over the cornea. Blend its normals into the orbit
  // so a glancing light doesn't turn the entire lid into a bright stripe.
  softenLidNormals(lid,.80);
  lid.morphAttributes.position=[new THREE.Float32BufferAttribute(closedLid,3)];
  // Two arcs describe the mobile lash line and the stationary tarsal fold.
  // Extra thickness towards the temple makes the almond shape read at a
  // distance. Both ends feather out before the canthi.
  const lashShut=[];
  const lash=makeGrid(fixed,36,2,(u,v)=>{
    const {z,top,baseline,arch}=eyeAt(u,side);
    const width=.00016+.0032*arch**.62*(.46+1.08*u);
    const y=top+(v-.45)*width;
    const shutY=baseline-.0027*arch+(v-.45)*width*.75;
    lashShut.push(surface(shutY,z)+.0022,shutY,z);
    return [eyeDepth(top,z,side)+corneaOffset+.00072,y,z,
      pigment(0x7a493b).clone().lerp(pigment(0x2c1b1b),Math.min(1,u*3.4))];
  },side<0);
  softenLidNormals(lash,.94);
  lash.morphAttributes.position=[new THREE.Float32BufferAttribute(lashShut,3)];
  faceStrip(fixed,side,(u,v)=>{
    const {z,top,arch}=eyeAt(.064+.90*u,side);
    const y=top+.0084*arch+(v-.5)*.0018*Math.sin(Math.PI*u);
    return {z,y,offset:.00065};
  },(u,v)=>pigment(0xe2a486).clone().lerp(pigment(0x875248),Math.sin(Math.PI*u)*(1-.27*v)),28,2);
  // The moist inner corner breaks the sharp point of the painted eye.
  faceStrip(fixed,side,(u,v)=>{
    const {z,top,bottom}=eyeAt(.085*u,side);
    const y=mix(bottom,top,v);
    return {z,y,offset:eyeDepth(y,z,side)-surface(y,z)+.0012-.004*u**2};
  },(u,v)=>pigment(0xc28c7c).clone().lerp(pigment(0xe4b5a0),.55*v),8,3);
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
  const skin=pigment(0xd59d84), rim=pigment(0x925444), closed=[];
  const lid=faceStrip(parent,side,(u,v)=>{
    const {z,bottom,baseline,arch}=eyeAt(u,side);
    const base=bottom-.0085*arch-.0002;
    const y=mix(base,bottom,v), shutY=mix(base,baseline-.0027*arch,v);
    const edge=eyeDepth(bottom,z,side)-surface(bottom,z)+corneaOffset;
    const offset=mix(-.0025,edge,v)+.0004*Math.sin(v*Math.PI)*arch;
    closed.push(surface(shutY,z)+mix(-.0025,.0016,v),shutY,z);
    return {y,z,offset};
  },(u,v)=>skin.clone().lerp(rim,.82*v*v*Math.sin(u*Math.PI)),32,5);
  softenLidNormals(lid,.90);
  lid.morphAttributes.position=[new THREE.Float32BufferAttribute(closed,3)];
}
function sculptNostril(parent,side) {
  // The opening follows the underside of each alar wing. The inner lip
  // descends towards the septum and the outside fades into the cheek.
  const opening=faceStrip(parent,side,(u,v)=>{
    const arch=Math.sin(Math.PI*u);
    const y=.133+.0014*u+.0035*arch+(v-.5)*.0035*Math.sqrt(arch);
    return {y,z:side*(.010+.018*u),offset:.00085};
  },(u,v)=>pigment(0xb0735e).clone().lerp(pigment(0x66332a),(.30+.69*v)*Math.sin(Math.PI*u)**.36),20,3);
  softenLidNormals(opening,.94);
}
function sculptLips(parent) {
  // The corners lift by different amounts. Use the sculpted seam again
  // for the darker inner lip, keeping the centre soft in three-quarter view.
  const mouth=faceStrip(parent,1,(u,v)=>{
    const z=(u-.5)*.112;
    const arch=Math.sin(Math.PI*u);
    const y=lipLine(z)-.0008*Math.cos(85*z)*arch+(v-.5)*.0024*arch**.34;
    return {y,z,offset:.0013};
  },(u,v)=>pigment(0x582820).clone().lerp(pigment(0x9c5543),.60*v+.35*Math.sin(Math.PI*u)),44,2);
  softenLidNormals(mouth,.82);
}
function sculptEar(parent,side) {
  const bowl=pigment(0x9f5540), skin=pigment(0xf2b594);
  // Tilt the pinna back and away from the temple. Its outer roll, forked
  // inner ridge and tragus all share one continuous surface with the lobe.
  makeGrid(parent,40,18,(u,r)=>{
    const angle=u*Math.PI*2, a=r*Math.cos(angle), b=r*Math.sin(angle);
    const helix=Math.exp(-(((r-.785)/.14)**2))*(.77+.23*b);
    const branch=bump(b,a,.09,-.34+.21*b,.46,.18)+.71*bump(b,a,.35,.02,.15,.37);
    const tragus=bump(b,a,-.10,.42,.18,.17);
    const roll=.010*helix+.006*branch+.007*tragus;
    const join=THREE.MathUtils.smoothstep(r,.81,1);
    const x=-.026+a*(.032+.006*b)-.011*b+.57*roll-.003*r*r;
    const y=.201+.053*b+.004*a;
    const depth=.188-.013*a+.007*b+roll-.008*b*b-.031*join;
    const tint=clamp(.40+.57*helix+.34*branch+.36*tragus+.66*Math.max(0,-b)-.20*a,0,1);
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
let prototype;
const featuresByHead=new WeakMap();
function artMaterial(map, fill, roughness) {
  return new THREE.MeshStandardMaterial({map,roughness,roughnessMap:getHeroSkinRoughness(),metalness:0,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:fill});
}
function eyeMaterial(gaze) {
  const map=getHeroEyeTexture();
  const material=new THREE.MeshPhysicalMaterial({map,color:0xf6efeb,roughness:.33,metalness:0,specularIntensity:.055,
    clearcoat:.013,clearcoatRoughness:.25,ior:1.30,emissive:0xffffff,
    emissiveMap:map,emissiveIntensity:.045});

  // The eyelid obscures a stationary iris. Contracting an unchanged UV island
  // instead would make the pupil visibly flatten halfway through every blink.
  material.onBeforeCompile=shader=>{
    shader.uniforms.heroGaze={value:gaze};
    const varyings='varying vec2 vLidFrame; varying vec2 vIris; varying float vClosure;';
    shader.vertexShader=shader.vertexShader.replace('#include <common>',
      '#include <common>\nattribute float lidUv; attribute float eyeSide; uniform vec2 heroGaze; '+varyings)
      .replace('#include <uv_vertex>',`#include <uv_vertex>
        vLidFrame=uv;
        vClosure=morphTargetInfluences[0];
        vMapUv.x+=.025;
        vMapUv.y=.5+.82*(mix(vMapUv.y,lidUv,vClosure)-.59);
        // Only the iris moves. Fade out the offset toward the tear duct and
        // the lid margins to keep lashes and the outer sclera stationary.
        float centre=smoothstep(0.04,0.23,min(uv.x,1.0-uv.x));
        float aperture=smoothstep(0.02,0.22,min(uv.y,1.0-uv.y));
        vMapUv+=heroGaze*vec2(eyeSide,1.0)*centre*aperture*(1.0-vClosure);
        vEmissiveMapUv=vMapUv;
        vIris=(vMapUv-.5)*vec2(eyeSide, .27);`);
    shader.fragmentShader=shader.fragmentShader.replace('#include <common>',
      '#include <common>\n'+varyings)
      .replace('#include <emissivemap_fragment>',`#include <emissivemap_fragment>
        // The two eyes reflect the same window, even on mirrored islands.
        vec2 glint=vIris-vec2(.046,.031);
        float reflection=exp(-dot(glint,glint)*3600.0);
        totalEmissiveRadiance+=vec3(.92,.88,.81)*reflection;`)
      .replace('#include <map_fragment>',`#include <map_fragment>
        float outer=smoothstep(0.015,0.15,min(vLidFrame.x,1.0-vLidFrame.x));
        float lidShade=smoothstep(0.35,1.0,vLidFrame.y)*outer;
        float edge=1.0-smoothstep(.0,.40,min(vLidFrame.x,1.0-vLidFrame.x));
        diffuseColor.rgb*=mix(vec3(.78,.72,.68),vec3(.46,.37,.33),lidShade);
        diffuseColor.rgb*=mix(vec3(1.0),vec3(.72,.46,.39),edge);
        float margin=0.12/max(0.14,1.0-vClosure);
        float lash=smoothstep(1.0-margin,1.0-margin*0.65,vLidFrame.y)*outer;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.095,0.053,0.051),lash*smoothstep(0.05,0.54,vClosure));`);
  };
  return material;
}
function buildHead() {
  const root=new THREE.Group(), details=new THREE.Group(), eyes=new THREE.Group();
  sculptFace(root,artMaterial(getHeroFaceTexture(),.061,.82));
  sculptLips(details);
  for (const side of [-1,1]) {
    sculptEar(details,side);
    sculptNostril(details,side);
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
  // Both eyes look in the same world direction; the UV islands are mirrored.
  const glance=heroLook(time);
  features.gaze.set(glance*(glance>0 ? .032 : .027),glance*(glance>0 ? -.021 : -.030));
  features.eyes.morphTargetInfluences[0]=closed;
  features.eyes.visible=closed<.96;
  features.lids.morphTargetInfluences[0]=closed;
}
