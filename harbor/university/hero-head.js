import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addHeroHair } from './hero-hair.js';

// Neck socket at the origin. The facial midline looks down +X.
const skull = [
  [-.014,.043,.016,.014], [-.009,.082,-.013,.044], [.001,.111,-.035,.065],
  [.015,.132,-.066,.086], [.034,.143,-.095,.108],
  [.057,.147,-.119,.134], [.084,.145,-.134,.148],
  [.12,.150,-.145,.157], [.18,.160,-.180,.178],
  [.225,.154,-.200,.184], [.270,.157,-.205,.190],
  [.32,.151,-.198,.187], [.365,.126,-.178,.167],
  [.403,.086,-.150,.130], [.43,.040,-.108,.076],
  [.441,-.032,-.046,.016],
];
const Y_EYE = .212;
const EYE_HALF = .045;
const EYE_CENTER = .084;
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
  return .012*bump(y,a,.165,.104,.046,.043)       // cheekbone
    - .009*bump(y,a,.213,.082,.027,.042)          // socket
    + .006*bump(y,a,.248,.078,.021,.049)          // supraorbital ridge
    + .024*bump(y,z,.190,0,.064,.022)             // bridge
    + .034*bump(y,z,.155,0,.027,.027)             // tip
    + .013*bump(y,a,.144,.026,.015,.015)          // alae
    - .005*bump(y,a,.130,.026,.011,.015)
    + .0038*bump(y,a,.106,.008,.014,.006)         // philtral columns
    + .008*bump(y,z,.080,0,.036,.051)             // muzzle
    + .009*bump(y,z,.032,0,.021,.051);            // chin
}
function surface(y,z) {
  const front=section(y,1), back=section(y,2), width=section(y,3);
  const s=clamp(Math.abs(z)/width,0,1), c=Math.sqrt(1-s*s);
  return (front+back)/2 + (front-back)/2*(1-s**2.65)**(1/2.65) + relief(y,z)*c;
}
function skinColor(y,z,anterior) {
  const a=Math.abs(z), face=Math.max(0,anterior);
  return pigment(0xe5b38f).clone()
    .lerp(pigment(0xd98c78),(.36*bump(y,a,.164,.110,.031,.037) + .30*bump(y,z,.150,0,.024,.022))*face)
    .lerp(pigment(0xb78072),.21*bump(y,a,.197,.085,.011,.041)*face)
    .lerp(pigment(0xc98c78),.28*clamp((.071-y)/.085,0,1))
    .lerp(pigment(0xe1a683),.44*(1-face));
}
function makeGrid(parent, cols, rows, sample, reverse=false) {
  const positions=[], color=[], indices=[];
  for (let j=0;j<=rows;j++) for (let i=0;i<=cols;i++) {
    const [x,y,z,c]=sample(i/cols,j/rows);
    positions.push(x,y,z); color.push(c.r,c.g,c.b);
  }
  for (let j=0;j<rows;j++) for (let i=0;i<cols;i++) {
    const a=j*(cols+1)+i,b=a+1,d=a+cols+1,c=d+1;
    if (reverse) indices.push(a,b,d,b,c,d);
    else indices.push(a,d,b,b,d,c);
  }
  const geom=new THREE.BufferGeometry();
  geom.setIndex(indices);
  geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geom.setAttribute('color',new THREE.Float32BufferAttribute(color,3));
  geom.computeVertexNormals();
  const mesh=new THREE.Mesh(geom,vertexMaterial);
  mesh.castShadow=true;
  parent.add(mesh);
  return geom;
}
function sculptFace(parent) {
  const cols=96, rows=64;
  const geometry=makeGrid(parent,cols,rows,(u,v)=>{
    const angle=(u-.5)*2*Math.PI;
    const t=angle-.38*Math.sin(angle), front=Math.cos(t);
    const y=mix(skull[0][0],skull.at(-1)[0],v);
    const far=section(y,2), near=section(y,1), w=section(y,3);
    const z=w*Math.sin(t);
    const x=front>=0 ? surface(y,z) : (near+far)/2+(near-far)/2*front;
    return [x,y,z,skinColor(y,z,front)];
  });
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
  const baseline=Y_EYE + .005*(u-.45);
  const arch=Math.max(0,Math.sin(Math.PI*u));
  return {z, baseline, top:baseline+.0160*arch**.83, bottom:baseline-.0105*arch**.78, arch};
}
function eyeDepth(y,z,side) {
  const u=clamp(((side*z-EYE_CENTER)/EYE_HALF+1)/2,0,1);
  const {baseline,arch}=eyeAt(u,side);
  return surface(y,z)+.0012+.0048*arch*Math.max(.46,1-((y-baseline)/.024)**2);
}
function faceStrip(parent, side, profile, shade, cols=24, rows=3) {
  makeGrid(parent,cols,rows,(u,v)=>{
    const {z,y,offset}=profile(u,v);
    const c=typeof shade==='number' ? pigment(shade) : shade(u,v);
    return [surface(y,z)+offset,y,z,c];
  },side<0);
}
function sculptEye(fixed, eyes, side) {
  faceStrip(fixed,side,(u,v)=>{
    const {z,baseline,arch}=eyeAt(u,side);
    return {z,y:baseline-.0022*arch+(v-.5)*(.0003+.0027*arch),offset:.0008+.0011*arch};
  },0x825a4b,26,2);
  makeGrid(eyes,28,6,(u,v)=>{
    const {z,top,bottom}=eyeAt(u,side),y=mix(bottom,top,v);
    const c=pigment(0xefe5d3).clone()
      .lerp(pigment(0xd39886),.58*(1-Math.sin(Math.PI*u))**2)
      .lerp(pigment(0xbfb5aa),.40*v**3);
    return [eyeDepth(y,z,side),y,z,c];
  },side<0);
  // The iris and pupil share the curvature of the eye and are clipped by the lids.
  function iris(radius, fill, depth) {
    makeGrid(eyes,24,9,(u,v)=>{
      const offset=(2*u-1)*radius, z=side*(EYE_CENTER+offset-.0008);
      const bounds=eyeAt(((side*z-EYE_CENTER)/EYE_HALF+1)/2,side);
      const center=bounds.baseline+.0025;
      const h=Math.sqrt(Math.max(0,radius*radius-offset*offset));
      const y=mix(Math.max(bounds.bottom+.0001, center-h),Math.min(bounds.top-.0001,center+h),v);
      const r=clamp(Math.hypot(offset,y-center)/radius,0,1);
      return [eyeDepth(y,z,side)+depth,y,z,fill(r,v)];
    },side<0);
  }
  iris(.0173,(r,v)=>pigment(0x674832).clone().lerp(pigment(0x382d2b),Math.max(r**5,.54*v)),.0007);
  iris(.0086,()=>pigment(0x201e23),.00125);
  const glintZ=side*(EYE_CENTER-.0008)-.0047;
  function catchlight(cz,cy,rz,ry) {
    makeGrid(eyes,9,4,(u,v)=>{
      const z=cz+(2*u-1)*rz;
      const y=cy+(2*v-1)*ry*Math.sqrt(Math.max(0,1-(2*u-1)**2));
      return [eyeDepth(y,z,side)+.0019,y,z,pigment(0xffefd6)];
    });
  }
  catchlight(glintZ,Y_EYE+.0085,.0034,.0032);
  // The lid margin follows the eyeball. A tapered second skin fold above it
  // remains visible when the eyes are closed.
  for (const topLid of [false,true]) {
    makeGrid(eyes,27,3,(u,v)=>{
      const {z,arch,top,bottom}=eyeAt(u,side);
      const edge=topLid ? top : bottom;
      const breadth=(topLid ? .0034 : .0018)*(.14+.86*arch);
      const y=edge+(v-.37)*breadth;
      const c=topLid ? pigment(0x493431) : pigment(0xc18c77);
      return [eyeDepth(edge,z,side)+.0018+.0005*Math.sin(v*Math.PI),y,z,c];
    },side<0);
  }
  faceStrip(fixed,side,(u,v)=>{
    const {z,top,arch}=eyeAt(.08+.88*u,side);
    return {z,y:top+.0068+(v-.5)*.0013*arch,offset:.0014};
  },0xc18d76);
  // The little upper and lower lid rolls round into the orbital skin rather
  // than ending at a flat painted outline.
  for (const upper of [false,true]) {
    makeGrid(eyes,26,4,(u,v)=>{
      const {z,top,bottom,arch}=eyeAt(u,side);
      const edge=upper?top:bottom, distance=upper?v:1-v;
      const y=edge+(upper?1:-1)*(.001+.0068*arch)*distance;
      const inside=eyeDepth(edge,z,side)+.0002;
      const x=mix(inside,surface(y,z)+.0003,distance)+.0009*arch*Math.sin(Math.PI*distance);
      const c=skinColor(y,z,1).lerp(pigment(upper?0xb9856e:0xd6967f),(upper?.45:.47)*(1-distance));
      return [x,y,z,c];
    },side<0);
  }
  faceStrip(fixed,side,(u,v)=>{
    const z=side*(.037+.099*u), arch=Math.sin(Math.PI*u);
    const center=.245+.009*Math.sin(Math.PI*u*.95)-.005*u
      + (side>0?.0036:-.0018)*Math.sin(Math.PI*u*.81);
    const thick=(.002+.009*(1-u)**.7)*Math.min(1,(u+.04)*10)*Math.min(1,(1-u+.02)*10);
    return {z,y:center+(v-.48)*thick,offset:.002+.0025*Math.sin(v*Math.PI)};
  },(u,v)=>pigment(0x382c2c).clone().lerp(pigment(0x745340),.37*v+.18*u),24,4);
}
function sculptMouth(parent) {
  for (const upper of [false,true]) {
    makeGrid(parent,32,5,(u,v)=>{
      const q=2*u-1,z=q*.055;
      const width=Math.max(0,1-q*q);
      const seam=.079+.0055*q*q+.0015*q;
      const h=upper ? width*(.0066+.0035*Math.exp(-(((Math.abs(q)-.28)/.21)**2))) : width*.009;
      const y=upper ? seam+v*h : seam-(1-v)*h;
      const dome=Math.sin(Math.PI*v);
      const edge=upper?v:1-v;
      const col=pigment(upper?0xb97d69:0xcb8e79).clone()
        .lerp(skinColor(y,z,1),.22+.77*edge**2)
        .lerp(pigment(0xe4a98e),upper?0:.32*dome);
      return [surface(y,z)+.00035+width*(.0011*(1-edge)+.0016*dome),y,z,col];
    });
  }
  faceStrip(parent,1,(u,v)=>{
    const q=2*u-1,z=q*.055, w=1-q*q;
    const y=.079+.0055*q*q+.0015*q+(v-.5)*(.0003+.0015*w);
    return {z,y,offset:.0007+.0018*w};
  },0x976855,32,2);
  for (const side of [-1,1]) {
    faceStrip(parent,side,(u,v)=>{
      const z=side*(.008+.020*u), t=Math.sin(Math.PI*u);
      const y=.1353+.0015*t+.0032*u+(v-.5)*(.0003+.0025*t);
      return {z,y,offset:.0011};
    },(u)=>pigment(0x9a6956).clone().lerp(pigment(0xb7816a),1-Math.sin(Math.PI*u)),16,2);
  }
}
function sculptEar(parent,side) {
  const contour=[
    [0,.183,0xc48470],[.36,.191,0xc48874],[.59,.198,0xd99e85],
    [.78,.208,0xe5ad91],[.93,.198,0xdca186],[1,.176,0xd29980],
  ];
  // A shared shell flows from the conchal bowl over the rolled helix and
  // back into the temporal surface. The upper rim is broader than the lobe.
  makeGrid(parent,38,contour.length-1,(u,v)=>{
    const angle=u*Math.PI*2, a=Math.cos(angle), b=Math.sin(angle);
    const [r,deep,col]=contour[Math.round(v*(contour.length-1))];
    const x=-.038+r*(a*(.025+.007*b)-.008*b);
    const y=.202+r*(.048*b+.0035*a);
    const z=side*(deep+.004*r*b-.0017*r*a-.017*(r*b)**2);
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
function buildHead() {
  const root=new THREE.Group(), eyes=new THREE.Group();
  sculptFace(root);
  for (const side of [-1,1]) {
    sculptEar(root,side);
    sculptEye(root,eyes,side);
  }
  sculptMouth(root);
  addHeroHair(root);
  finishGroup(root);
  finishGroup(eyes);
  for (const mesh of eyes.children) mesh.geometry.translate(0,-Y_EYE,0);
  eyes.name='hero-eyes'; eyes.position.y=Y_EYE;
  root.add(eyes); root.name='hero-head';
  return root;
}
export function createHeroHead() {
  prototype??=buildHead();
  const head=prototype.clone(true);
  eyesByHead.set(head,head.getObjectByName('hero-eyes'));
  return head;
}
export function poseHeroHead(head, blink=0) {
  const eyes=eyesByHead.get(head);
  if (eyes) {
    eyes.scale.y=1-.976*clamp(blink,0,1);
    eyes.visible=blink<.92;
  }
}
