import * as THREE from 'three';
import {batchStatic} from './batch.js';

function patch(parent, material, sections, wrap = false) {
  const points = sections.flat(2), faces = [];
  const n = sections[0].length;
  for (let j = 1; j < sections.length; j++) {
    for (let i = 0; i < (wrap ? n : n-1); i++) {
      const a = (j-1)*n+i, b = (j-1)*n+(i+1)%n;
      faces.push(a,b,b+n, a,b+n,a+n);
    }
  }
  const geom = new THREE.BufferGeometry();
  geom.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  geom.setIndex(faces);
  geom.computeVertexNormals();
  const part = new THREE.Mesh(geom,material);
  part.castShadow = true;
  parent.add(part);
  return part;
}

function tube(group, material, points, radius, sides = 6) {
  const line = new THREE.CurvePath();
  for (let i=1; i<points.length; i++) {
    line.add(new THREE.LineCurve3(new THREE.Vector3(...points[i-1]),new THREE.Vector3(...points[i])));
  }
  const item = new THREE.Mesh(new THREE.TubeGeometry(line,Math.max(8,points.length*3),radius,sides,false),material);
  group.add(item);
}

export const axleOffset=.74;
const axles = [-axleOffset,axleOffset], radius=.319, hubY=.29;
function archPoints(axle) {
  const curve=Array.from({length:23},(_,i)=>{
    const a=Math.PI*i/22;
    return [axle-radius*Math.cos(a),hubY+radius*Math.sin(a),a];
  });
  return [[axle-radius-.003,.245,0],...curve,[axle+radius+.003,.245,Math.PI]];
}

// Taper the corners in plan as well as height. The metal skin actually
// stops above each tire, leaving a return edge under the widened fender.
export function rallyCoachwork(group, {coral, cream, rubber, silver, dark}, block, disk, closed) {
  const xStations=[-1.15,-1.10,-1.065,...axles.flatMap(a=>archPoints(a).map(p=>p[0])),1.065,1.105,1.163]
    .sort((a,b)=>a-b);
  const frame=x=>{
    const taper=THREE.MathUtils.smoothstep(Math.abs(x),1.065,1.17);
    const width=.578-.103*taper;
    const top=.64-.064*taper;
    const arch=axles.find(a=>Math.abs(x-a)<radius+.0001);
    const under=arch===undefined ? .245+.046*taper :
      Math.max(.245,hubY+Math.sqrt(Math.max(0,radius**2-(x-arch)**2)));
    return {width,top,under};
  };
  // Feed the strips counterclockwise as seen from the +X nose.
  for (const s of [-1,1]) {
    const sections=xStations.map(x=>{
      const {width:w,top:y,under:b}=frame(x);
      const ring=[[x,y,s*(w-.058)], [x,y-.018,s*(w-.030)],
        [x,Math.max(y-.083,b+.009),s*w], [x,b,s*(w-.006)], [x,b-.001,s*(w-.13)]];
      return s>0?ring:ring.reverse();
    });
    patch(group,coral,sections);
    for(const axle of axles) {
      const arch=archPoints(axle).map(([x,y,a])=> {
        const w=frame(x).width;
        const along=-Math.cos(a), up=Math.sin(a);
        // Narrow wheel-arch welts and a recessed graphite liner.
        const ribbon=[[x+along*.033,y+up*.033,s*(w+.004)],[x+along*.018,y+up*.018,s*(w+.022)],
          [x,y,s*(w+.023)],[x,y,s*(w-.064)]];
        return s>0?ribbon:ribbon.reverse();
      });
      patch(group,coral,arch);
      const liner=archPoints(axle).map(([x,y])=>{
        const p=[[x,y-.006,s*.57],[x,y-.006,s*.37]];return s>0?p:p.reverse();
      });
      patch(group,rubber,liner);
    }
    const sideZ=s*.581;
    // Dark, inset door reveal and a single sill rail below the race roundel.
    tube(group,dark,[[-.42,.595,sideZ],[-.384,.565,sideZ],[-.353,.366,sideZ],
      [-.305,.329,sideZ],[.298,.329,sideZ],[.345,.360,sideZ],[.364,.575,sideZ]],.006);
    block(group,rubber,-.007,.292,s*.576,.744,.052,.025);
    block(group,silver,-.007,.311,s*.591,.724,.010,.010);
    block(group,cream,.002,.549,s*.58,.738,.014,.009);
    const mirror=block(group,silver,.282,.73,s*.690,.101,.048,.006);
    mirror.rotation.y=s*.13;
  }
  function cap(x,forward) {
    const {width:w,top,under}=frame(x);
    const sides=[[x,under,-w+.05],[x,under,w-.05],[x,top-.065,w],[x,top-.018,w-.03],
      [x,top,w-.058],[x,top,-w+.058],[x,top-.018,-w+.03],[x,top-.065,-w]];
    const g=new THREE.BufferGeometry().setFromPoints(sides.map(p=>new THREE.Vector3(...p)));
    const triangles=[];
    for(let i=1;i<sides.length-1;i++) triangles.push(...(forward?[0,i+1,i]:[0,i,i+1]));
    g.setIndex(triangles);g.computeVertexNormals();group.add(new THREE.Mesh(g,coral));
  }
  cap(xStations[0],false);cap(xStations.at(-1),true);
  const roofRanges=closed?[[-1.15,1.163]]:[[-1.15,-1.081],[1.08,1.163]];
  for (const [a,b] of roofRanges) {
    const stations=[a,...xStations.filter(x=>x>a && x<b),b];
    patch(group,coral,stations.map(x=>{
      const f=frame(x);return [[x,f.top,-f.width+.058],[x,f.top,f.width-.058]];
    }));
  }
  // Two closely spaced under/over bumper bars, with rubber over-riders.
  for(const end of [-1,1]) {
    const x=end>0?1.185:-1.175;
    tube(group,silver,[[x-end*.085,.318,-.553],[x,.316,-.46],[x,.316,.46],[x-end*.085,.318,.553]],.021,8);
    for(const s of [-1,1]) block(group,rubber,x+end*.009,.319,s*.294,.046,.074,.057);
  }
  // Cooling vanes and a small grille centre bar between the four lamps.
  for(const y of [.376,.41,.444,.478,.512]) block(group,silver,1.186,y,0,.012,.009,.728);
  for(const side of [-1,1]) {
    block(group,dark,.51,.644,side*.355,.103,.008,.19);
    for(let row=0;row<4;row++) block(group,coral,.472+row*.025,.650,side*.355,.012,.008,.195);
    // A slight flange and pressed ribs give the headlamp lenses a glass edge.
    for(const [y,z,x,r] of [[.463,.393,1.221,.064],[.487,.143,1.238,.067]]) {
      for(const offset of [-.48,0,.48]) {
        const h=2*r*Math.sqrt(1-offset*offset);
        block(group,cream,x,y,side*z+offset*r,.004,h,.004);
      }
    }
    block(group,dark,-1.155,.473,side*.385,.047,.123,.257);
    for(const y of [.456,.484]) block(group,dark,-1.188,y,side*.395,.005,.004,.12);
  }
  const tip=disk(group,silver,-1.134,.249,-.355,.050,.158,'x');
  disk(group,rubber,tip.position.x-.082,.249,-.355,.036,.006,'x');
}

// Soft shoulders and an inset rim define the sidewall. The dark gaps
// between the spokes expose the brake disc while the wheel rotates.
export function rallyWheel({rubber,silver,cream,dark}, disk) {
  const wheel=new THREE.Group();
  const alloy=color=>new THREE.MeshStandardMaterial({color,roughness:.37,metalness:.32});
  const rim=alloy(silver.color), spokePaint=alloy(cream.color), rotor=alloy(dark.color);
  const rubberEdge=rubber.clone(); rubberEdge.color.setHex(0x343c3b);
  function lathe(profile,material) {
    const geom=new THREE.LatheGeometry(profile.map(([r,z])=>new THREE.Vector2(r,z)),32);
    geom.rotateX(Math.PI/2);
    const mesh=new THREE.Mesh(geom,material);
    mesh.castShadow=material===rubber || material===rubberEdge;wheel.add(mesh);
  }
  lathe([[.166,-.101],[.232,-.108],[.270,-.091],[.287,-.066],[.290,-.038],
    [.290,.052],[.284,.078],[.268,.101],[.239,.119],[.202,.127],[.166,.119]],rubber);
  lathe([[.147,.115],[.170,.116],[.181,.123],[.179,.138],[.168,.142],[.154,.131],[.147,.115]],rim);
  disk(wheel,rotor,0,0,.097,.158,.018,'z');
  disk(wheel,rim,0,0,.109,.112,.018,'z');
  disk(wheel,rotor,0,0,.122,.082,.010,'z');
  lathe([[.223,.126],[.229,.127],[.232,.126]],rubberEdge);
  for(let i=0;i<8;i++) {
    const a=i*Math.PI/4+.19;
    const x=Math.cos(a), y=Math.sin(a), tx=-y,ty=x;
    const ring=(r,half,z,shift)=>[[x*r+tx*(shift-half),y*r+ty*(shift-half),z-.008],
      [x*r+tx*(shift+half),y*r+ty*(shift+half),z-.008],
      [x*r+tx*(shift+half),y*r+ty*(shift+half),z+.008],
      [x*r+tx*(shift-half),y*r+ty*(shift-half),z+.008]];
    const spoke=patch(wheel,spokePaint,[ring(.049,.021,.144,0),ring(.105,.011,.137,.013),ring(.164,.015,.130,.021)],true);
    spoke.castShadow=false;
  }
  disk(wheel,spokePaint,0,0,.143,.058,.018,'z');
  disk(wheel,rotor,0,0,.157,.027,.012,'z');
  for(let i=0;i<4;i++) {
    const a=i*Math.PI/2+.3;
    disk(wheel,rim,.041*Math.cos(a),.041*Math.sin(a),.157,.009,.013,'z');
  }
  batchStatic(wheel);
  return wheel;
}
