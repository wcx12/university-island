import * as THREE from 'three';
import {cladOakBoard} from './hillside-timber.js';

// Island-side approach to the architect's existing entrance and open tree court.
// The street, gate threshold and upstairs suites stay at their surveyed axes.
export const arrivalCourt={x:1.22,z:-3.39,target:[4.4,-7.35]};
export const galleryOpening=[[-3.0,-.91],[2.0,-.91],[2.0,-3.18],[-3.0,-3.18]];
const piers=[
  {x:-9.24,z:2.21,w:1.14,d:.34},
  {x:1.26,z:1.65,w:.34,d:.68},
];
const gardenEdge={x:-8.78,z:1.74,w:4.96,d:.68};
const courtColumns=[[2.86,-4.67],[6.84,-5.12]];
const bronze='#75604a',lightStone='#e0d5c5',shadow='#463e36';

function shapeSurface(kit,root,outline,top,color,ground=false) {
  const shape=new THREE.Shape();
  outline.forEach(([x,z],i)=>i?shape.lineTo(x,-z):shape.moveTo(x,-z));
  shape.closePath();
  const surface=kit.solid(root,new THREE.ShapeGeometry(shape),color,0,top,0);
  surface.rotation.x=-Math.PI/2;
  if(ground) kit.groundSurface(surface);
  return surface;
}

function band(kit,root,start,end,width,y,thickness,color) {
  const [ax,az]=start,[bx,bz]=end;
  const rail=kit.box(root,(ax+bx)/2,y,(az+bz)/2,Math.hypot(bx-ax,bz-az),thickness,width,color);
  rail.rotation.y=-Math.atan2(bz-az,bx-ax);
  return rail;
}

function paving(kit,root) {
  // A dark, flush turnout peels off the campus lane. The curved ends are left
  // entirely open so a car can drive through it in either direction.
  const forecourt=[[-14.2,4.24],[-12.2,3.82],[-10.6,2.75],[-9.04,1.19],
    [3.03,1.19],[4.45,2.42],[6.18,3.56],[7.96,4.28],
    [6.1,4.80],[4.05,5.08],[-10.5,5.13],[-12.2,4.93]];
  shapeSurface(kit,root,forecourt,.143,'#766e62',true);
  for(let x=-8.8;x<3.4;x+=1.34) {
    band(kit,root,[x,1.48],[x,5.03],.014,.146,.006,'#635c53');
  }
  for(const z of [2.72,3.89]) {
    band(kit,root,[-10.5,z],[4.15,z],.016,.146,.006,'#645e55');
  }
  // The pale pedestrian landing is set just three centimetres above the bay.
  // Its edge tapers into the drive, with a continuous slot drain at the foot.
  const walk=[[-5.76,1.11],[.62,1.11],[.62,2.35],[-3.82,3.81],[-5.62,3.81],[-5.76,3.54]];
  shapeSurface(kit,root,walk,.177,lightStone,true);
  for(const [from,to] of [[walk[2],walk[3]],[walk[3],walk[4]]]) {
    band(kit,root,from,to,.047,.163,.020,shadow);
  }
  for(const [x,z] of [[-4.4,3.76],[-3.30,3.61],[-2.20,3.23],[-1.10,2.87],[0,2.51]]) {
    band(kit,root,[x,1.16],[x,z],.012,.179,.003,'#b9af9e');
  }
}

function porteCochere(kit,street,led) {
  const x=-3.98,z=3.79,width=12.0,depth=5.35, underside=3.71;
  kit.box(street,x,4.00,z,width,.34,depth,'#c8bba7');
  kit.box(street,x,3.803,z,width-.13,.084,depth-.13,shadow);
  kit.box(street,x,underside+.018,z,width-.29,.070,depth-.27,'#725842');
  // A cantilever clear of the doors and the drop-off lane. Slats terminate
  // in a single fine bronze fascia, with lighting recessed into the soffit.
  const bays=56,pitch=(width-.45)/bays;
  for(let i=0;i<bays;i++) {
    const cx=x-width/2+.225+(i+.5)*pitch;
    cladOakBoard(kit.box(street,cx,underside-.023,z,pitch-.022,.045,depth-.39,'#aa7e60'),i,true);
  }
  for(const zEdge of [z-depth/2,z+depth/2]) {
    kit.box(street,x,3.894,zEdge,width-.02,.08,.038,bronze);
    kit.box(street,x,4.151,zEdge,width,.025,.047,'#bba995');
  }
  for(const xEdge of [x-width/2,x+width/2]) {
    kit.box(street,xEdge,3.894,z,.038,.08,depth,bronze);
  }
  for(const row of [2.46,5.32]) {
    const trough=kit.box(street,x,underside-.055,row,10.63,.066,.14,shadow);
    trough.castShadow=false;
    const light=kit.box(street,x,underside-.093,row,10.24,.012,.034,'#ffc98e');
    light.material=led;light.castShadow=false;
  }
  for(const cx of [-8.44,-3.98,.47]) {
    const bezel=kit.cyl(street,cx,underside-.051,3.86,.083,.083,.037,shadow,16);
    const lens=kit.cyl(street,cx,underside-.073,3.86,.055,.055,.012,'#ffe0af',16);
    bezel.castShadow=lens.castShadow=false;lens.material=led;
  }
}

function arrivalGarden(kit,fixed,led) {
  for(const pier of piers) {
    const {x,z,w,d}=pier;
    kit.box(fixed,x,1.96,z,w,3.59,d,'#806e5c');
    for(let i=0;i<12;i++) {
      const dx=w*((i+.5)/12-.5);
      kit.box(fixed,x+dx,1.956,z+d/2+.018,w/12-.016,3.54,.037,
        ['#9c8874','#aa957f','#907d69'][i%3]);
    }
    kit.box(fixed,x,3.668,z,w+.035,.078,d+.043,bronze);
  }
  const {x,z,w,d}=gardenEdge;
  kit.box(fixed,x,.386,z,w,.446,d,'#817869');
  kit.box(fixed,x,.604,z,w+.024,.072,d+.02,'#b4a18a');
  kit.box(fixed,x,.648,z,w-.15,.035,d-.16,'#544d3a');
  const leafShape=new THREE.Shape();
  leafShape.moveTo(0,0);leafShape.quadraticCurveTo(-.115,.46,-.034,.86);
  leafShape.quadraticCurveTo(.086,.50,0,0);
  const leaf=new THREE.ShapeGeometry(leafShape,3);
  const greens=['#6a7556','#798466','#899174','#575f49'];
  for(let i=0;i<37;i++) {
    const dx=w*((i+.5)/37-.5)*.93,ph=i*2.39996;
    const blade=kit.solid(fixed,leaf,greens[i%4],x+dx,.65,z+.115*Math.sin(ph));
    blade.rotation.set(.22+.22*Math.sin(ph),ph,.16*Math.cos(ph));
    blade.scale.setScalar(.44+.36*(.5+.5*Math.sin(2.3*ph)));
  }
  const slit=kit.box(fixed,x,.50,z+d/2+.01,w-.35,.017,.016,'#ffdb9b');
  slit.material=led;slit.castShadow=false;
}

function atrium(kit,fixed,street,led) {
  // The central slot in both roof slabs is already open. The two jambs span
  // from the entry level to the roof edge without filling this vertical void.
  for(const [x,z] of courtColumns) {
    kit.box(fixed,x,3.97,z,.16,7.58,.21,'#74614d');
    kit.box(fixed,x-.086,3.97,z,.018,7.56,.12,'#ad9575');
  }
  const [a,b]=courtColumns;
  band(kit,street,a,b,.19,7.68,.22,bronze);
  const bar=band(kit,street,a,b,.088,7.557,.016,'#ffdc9c');
  bar.material=led;bar.castShadow=false;
  // Fine pendant drops hang at the right jamb. The trunk, its crown and the
  // sky in the middle of the court remain visible from the open front door.
  const shade=new THREE.SphereGeometry(1,14,10);
  const enamel=new THREE.MeshStandardMaterial({color:'#f9e9cf',emissive:'#e3b77b',emissiveIntensity:.20,roughness:.28});
  for(const [t,h,r] of [[.72,4.46,.14],[.82,5.12,.18],[.91,3.94,.12]]) {
    const x=a[0]+t*(b[0]-a[0]),z=a[1]+t*(b[1]-a[1]);
    kit.cyl(street,x,(h+7.59)/2,z,.008,.008,7.59-h,bronze,6);
    kit.cyl(street,x,h,z,.038,.040,.12,bronze,10);
    const orb=kit.solid(street,shade,'#e5d3b6',x,h-.23,z);
    orb.material=enamel;orb.scale.set(r,r*1.82,r);orb.castShadow=false;
  }
  // Brass movement joints in the honed floor align the door with the tree.
  // The two quiet lines continue through the hall without becoming a barrier.
  const start=[-2.42,.96],end=[2.63,-5.12],dx=end[0]-start[0],dz=end[1]-start[1],len=Math.hypot(dx,dz);
  for(const offset of [-.53,.53]) {
    const nx=-dz/len*offset,nz=dx/len*offset;
    band(kit,fixed,[start[0]+nx,start[1]+nz],[end[0]+nx,end[1]+nz],.018,.184,.004,'#9d886c');
  }
}

export function addArrivalArchitecture(kit,fixed,street,surfaces) {
  paving(kit,fixed);
  porteCochere(kit,street,surfaces.led);
  arrivalGarden(kit,fixed,surfaces.led);
  atrium(kit,fixed,street,surfaces.led);
}

// This upper gallery is an island adaptation within the circulation strip,
// clear of the dressing room wall, lift landing and the suite footprints.
export function addGalleryBalustrade(kit,deck,glass,base) {
  for(let i=0;i<4;i++) {
    const start=galleryOpening[i],end=galleryOpening[(i+1)%4];
    const rim=band(kit,deck,start,end,.11,base-.21,.38,'#ad9780');
    rim.receiveShadow=true;
    band(kit,deck,start,end,.092,base+.032,.064,bronze);
    const pane=band(kit,deck,start,end,.024,base+.542,.95,'#c6d5d2');
    pane.material=glass;pane.castShadow=false;
    band(kit,deck,start,end,.050,base+1.03,.042,bronze);
    const length=Math.hypot(end[0]-start[0],end[1]-start[1]);
    const panels=Math.ceil(length/1.55);
    for(let j=0;j<panels;j++) {
      const t=j/panels;
      kit.box(deck,start[0]+t*(end[0]-start[0]),base+.56,start[1]+t*(end[1]-start[1]),.035,.96,.035,bronze);
    }
  }
}

export function addArrivalSolids(rect) {
  for(const {x,z,w,d} of [...piers,gardenEdge]) rect('main',x-w/2,x+w/2,z-d/2,z+d/2);
  const [[west,front],,[east,back]]=galleryOpening;
  rect('upper',west-.055,east+.055,back-.055,front+.055);
  for(const [x,z] of courtColumns) {
    for(const level of ['main','upper']) rect(level,x-.09,x+.09,z-.11,z+.11);
  }
}
