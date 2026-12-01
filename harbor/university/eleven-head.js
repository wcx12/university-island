import * as THREE from 'three';
import { batchStatic } from '../batch.js';

// Y is up, +Z faces the visitor. The lowest section rests on the neck.
const skin='#edb58d', rose='#d39478', ink='#302b30', hair='#352d33';
const face=[
  [.023,.046,.062,.025], [.040,.083,.090,.019], [.074,.127,.113,.017],
  [.115,.153,.128,.009], [.164,.174,.143,.005], [.206,.181,.150,0],
  [.250,.181,.151,-.002], [.300,.182,.152,-.006],
  [.356,.175,.145,-.005], [.393,.140,.116,-.005], [.420,.065,.057,-.006],
];
const v=(x,y,z)=>new THREE.Vector3(x,y,z);
const mix=THREE.MathUtils.lerp, clamp=THREE.MathUtils.clamp;
const power=(t,n)=>Math.sign(t)*Math.abs(t)**n;
let prototype;

function faceSection(y) {
  let i=1;
  while(i<face.length-1 && face[i][0]<y) i++;
  const a=face[i-1], b=face[i], t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  return [mix(a[1],b[1],t),mix(a[2],b[2],t),mix(a[3],b[3],t)];
}
function faceDepth(x,y) {
  const [width,depth,z]=faceSection(y);
  return z+depth*(1-Math.min(1,Math.abs(x)/width)**2.7)**(1/2.7);
}

function buildHead() {
  const parts=new THREE.Group(), materials=new Map(), geometries=new Set();
  const sphere=new THREE.SphereGeometry(1,14,10), rod=new THREE.CylinderGeometry(1,1,1,7);
  const seam=new THREE.IcosahedronGeometry(1,0);
  function add(geometry,color) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.83}));
    const mesh=new THREE.Mesh(geometry,materials.get(color));
    mesh.castShadow=mesh.receiveShadow=true;
    parts.add(mesh); geometries.add(geometry);
    return mesh;
  }
  function oval(color,x,y,z,w,h,d) {
    const obj=add(sphere,color);
    obj.position.set(x,y,z); obj.scale.set(w,h,d); return obj;
  }
  function line(color,points,radii) {
    const up=v(0,1,0);
    for(let i=1;i<points.length;i++) {
      const a=points[i-1], b=points[i], r=typeof radii==='number'?radii:radii[i-1];
      const shaft=add(rod,color), axis=b.clone().sub(a);
      shaft.position.copy(a).lerp(b,.5); shaft.scale.set(r,axis.length(),r);
      shaft.quaternion.setFromUnitVectors(up,axis.normalize());
      if(i<points.length-1) {
        const joint=add(seam,color); joint.position.copy(b); joint.scale.setScalar(r);
      }
    }
  }
  function surface(color,rows,faceted=false) {
    const n=rows[0].length, positions=[], indices=[];
    for (const row of rows) for(const p of row) positions.push(p.x,p.y,p.z);
    for(let row=1;row<rows.length;row++) for(let j=0;j<n;j++) {
      const a=(row-1)*n+j,b=(row-1)*n+(j+1)%n;
      indices.push(a,b,a+n,b,b+n,a+n);
    }
    const top=(rows.length-1)*n;
    for(let j=1;j<n-1;j++) indices.push(0,j+1,j,top,top+j,top+j+1);
    let geom=new THREE.BufferGeometry();
    geom.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
    geom.setIndex(indices);
    if(faceted) { const indexed=geom; geom=indexed.toNonIndexed(); indexed.dispose(); }
    geom.computeVertexNormals(); add(geom,color);
  }
  function rings(sections,segments,exponent=1) {
    return sections.map(([y,w,d,cz=0,cx=0])=>Array.from({length:segments},(_,i)=>{
      const a=i*2*Math.PI/segments;
      return v(cx+w*power(Math.sin(a),exponent),y,cz+d*power(Math.cos(a),exponent));
    }));
  }
  // Planar cutouts such as brows are conformed to the curved face.
  function patch(color,outline,z) {
    const contour=outline.map(([x,y])=>new THREE.Vector2(x,y));
    const tri=THREE.ShapeUtils.triangulateShape(contour,[]);
    const geo=new THREE.BufferGeometry().setFromPoints(outline.map(([x,y])=>v(x,y,z(x,y))));
    geo.setIndex(tri.flat()); geo.computeVertexNormals(); add(geo,color);
  }
  surface(skin,rings(face,28,2/2.7));
  for(const s of [-1,1]) {
    const ear=oval(skin,s*.177,.171,.005,.036,.056,.026);
    ear.rotation.z=-s*.15;
    const fold=oval(rose,s*.197,.176,.019,.013,.028,.009);
    fold.rotation.z=-s*.24;
    oval(skin,s*.192,.161,.025,.012,.011,.006);
  }
  // The nose bridge tapers into the forehead and widens softly at the wings.
  surface(skin,rings([[.142,.011,.006,.143],[.148,.025,.016,.151],
    [.157,.026,.025,.156],[.166,.019,.025,.156],[.189,.014,.017,.150],
    [.219,.009,.009,.149],[.239,.004,.004,.147]],14));
  for(const s of [-1,1]) oval('#c78e74',s*.016,.149,.170,.005,.0026,.002);
  const smile=[[-.045,.101],[-.032,.096],[-.013,.093],[.010,.0925],[.030,.096],[.046,.104]];
  line('#ae695c',smile.map(([x,y])=>v(x,y,faceDepth(x,y)+.0028)),[.0015,.0024,.0026,.0025,.0017]);
  const glassZ=x=>.1725-.020*(Math.abs(x)/.158)**2;
  for(const s of [-1,1]) {
    const eyeOutline=[[.024,.209],[.035,.217],[.055,.221],[.079,.222],[.103,.220],[.121,.214],
      [.113,.207],[.094,.200],[.072,.198],[.052,.199],[.033,.203]];
    patch('#f2ddc8',eyeOutline.map(([x,y])=>[s*x,y]),(x,y)=>faceDepth(x,y)+.0040);
    const px=s*.070;
    const iris=[[-.012,.220],[.012,.220],[.016,.216],[.015,.207],[.011,.201],
      [.003,.198],[-.006,.198],[-.013,.202],[-.016,.209],[-.016,.215]];
    patch('#49372f',iris.map(([x,y])=>[px+x,y]),(x,y)=>faceDepth(x,y)+.0064);
    oval('#27242b',px-s*.0007,.211,faceDepth(px,.211)+.008,.0083,.009,.0027);
    oval('#f5e1bd',px-.003,.216,faceDepth(px,.216)+.0118,.0024,.0024,.0014);
    line('#483533',eyeOutline.slice(0,6).map(([x,y])=>v(s*x,y,faceDepth(s*x,y)+.0075)),[.002,.0032,.0035,.003,.0018]);
    const brow=[[.026,.264],[.049,.268],[.075,.273],[.108,.274],[.133,.266],
      [.117,.281],[.091,.288],[.065,.286],[.026,.281]];
    patch(ink,brow.map(([x,y])=>[s*x,y]),(x,y)=>faceDepth(x,y)+.005);
    // The ink browbar, silver lower rims and open lenses keep the eyes legible.
    const frame=(points,offset=0)=>points.map(([x,y])=>v(s*x,y,glassZ(x)+offset));
    const top=[[.013,.224],[.017,.239],[.029,.246],[.065,.2485],[.110,.2485],[.143,.246],[.157,.240],[.154,.226]];
    const rim=[[.154,.231],[.151,.207],[.145,.182],[.133,.175],[.109,.173],[.059,.174],[.034,.176],[.023,.184],[.018,.204],[.013,.227]];
    line('#313138',frame(top),[.0052,.0061,.0063,.0065,.0064,.0059,.0054]);
    line('#b8b8b4',frame(rim),.0039);
    line('#e7ded0',frame([[.142,.182],[.133,.177],[.114,.176]],.0014),.0014);
    line('#343037',[v(s*.153,.238,glassZ(.153)),v(s*.171,.235,.109),v(s*.187,.206,.021),v(s*.187,.190,-.016)],.0050);
  }
  line('#343036',[v(-.016,.232,.173),v(-.008,.237,.176),v(.008,.237,.176),v(.016,.232,.173)],.0047);

  // A short nape and an asymmetric, high part leave the brows and ear visible.
  const fringe=[[0,.349],[.44,.344],[.82,.327],[1.08,.291],[1.30,.210],
    [1.45,.201],[1.58,.221],[1.78,.227],[2.05,.182],[2.39,.145],[Math.PI,.133]];
  function edge(theta) {
    const a=Math.abs(Math.atan2(Math.sin(theta),Math.cos(theta)));
    let i=1; while(i<fringe.length-1 && fringe[i][0]<a) i++;
    return mix(fringe[i-1][1],fringe[i][1],(a-fringe[i-1][0])/(fringe[i][0]-fringe[i-1][0]));
  }
  const scalp=[];
  for(const t of [0,.12,.25,.38,.50,.64,.78,.88,.96,.997]) {
    scalp.push(Array.from({length:28},(_,i)=>{
      const a=i*Math.PI/14, r=Math.cos(t*1.56);
      const y=edge(a)+(.478-edge(a))*Math.sin(t*1.56);
      const [w,d,cz]=faceSection(y);
      const extent=clamp((.466-y)/.046,0,1);
      // The cap follows the square temples and flattens into the nape.
      // Its outline must always clear the skull beneath the swept locks.
      const aw=Math.max(.203*r,(w+.012)*extent), ad=Math.max(.177*r,(d+.013)*extent);
      return v(-.024*t*(1-extent)+aw*power(Math.sin(a),.74),y,
        mix(-.021,cz,extent)+ad*power(Math.cos(a),.74));
    }));
  }
  surface(hair,scalp,true);
  function lock(color,path) {
    const centers=path.map(([x,y,z])=>v(x,y,z));
    const rows=centers.map((p,i)=>{
      const tangent=centers[Math.min(i+1,centers.length-1)].clone().sub(centers[Math.max(0,i-1)]).normalize();
      const outward=v(p.x*.84,p.y-.285,p.z+.016).normalize();
      const side=tangent.clone().cross(outward).normalize(), ridge=side.clone().cross(tangent).normalize();
      const [, , , w,h]=path[i];
      return [[1,0],[.43,.83],[-.20,1],[-1,.05],[-.37,-.60],[.55,-.52]].map(([u,d])=>
        p.clone().addScaledVector(side,w*u).addScaledVector(ridge,h*d));
    });
    // The section windings point from the spine outwards.
    surface(color,rows.map(row=>row.reverse()),true);
  }
  const locks=[
    ['#493c43',[[-.023,.478,-.043,.020,.012],[-.065,.484,.028,.049,.023],[-.130,.449,.082,.057,.024],[-.172,.393,.124,.048,.021],[-.181,.340,.116,.029,.015],[-.181,.311,.100,.005,.003]]],
    ['#40343a',[[-.018,.478,-.033,.019,.014],[-.043,.474,.068,.046,.018],[-.085,.438,.137,.061,.018],[-.124,.382,.163,.050,.019],[-.155,.327,.150,.026,.014],[-.162,.303,.129,.004,.003]]],
    ['#47393e',[[.011,.474,.008,.015,.012],[.012,.459,.085,.045,.020],[-.013,.419,.145,.053,.020],[-.043,.376,.177,.042,.017],[-.096,.332,.158,.014,.006],[-.110,.320,.150,.003,.002]]],
    ['#332c32',[[.029,.432,.112,.009,.004],[.028,.403,.158,.023,.009],[.013,.375,.175,.019,.008],[-.008,.348,.169,.003,.002]]],
    ['#46383e',[[.013,.477,-.035,.014,.013],[.072,.465,.047,.047,.022],[.116,.428,.114,.054,.021],[.148,.371,.150,.062,.021],[.153,.319,.139,.041,.019],[.146,.286,.129,.014,.008],[.141,.275,.125,.003,.002]]],
    ['#372e34',[[.058,.467,-.057,.017,.013],[.119,.448,.016,.046,.021],[.167,.406,.062,.054,.023],[.190,.352,.081,.047,.017],[.184,.288,.072,.030,.012],[.170,.246,.065,.004,.003]]],
    ['#493d43',[[.025,.455,-.114,.017,.012],[.108,.444,-.084,.044,.019],[.176,.405,-.050,.050,.018],[.207,.358,-.019,.046,.017],[.216,.328,.015,.014,.006],[.220,.323,.022,.003,.002]]],
    ['#41363c',[[-.067,.468,-.091,.021,.015],[-.124,.453,-.056,.045,.020],[-.181,.416,-.002,.053,.017],[-.205,.364,.049,.049,.018],[-.214,.322,.071,.015,.007],[-.216,.310,.074,.004,.003]]],
    ['#3d333a',[[.088,.449,-.099,.023,.012],[.127,.411,-.139,.038,.018],[.158,.342,-.130,.040,.014],[.163,.270,-.105,.017,.007],[.161,.245,-.096,.003,.002]]],
    ['#473a40',[[-.037,.466,-.083,.014,.009],[-.090,.439,-.143,.043,.020],[-.123,.374,-.159,.048,.020],[-.151,.305,-.134,.035,.014],[-.164,.251,-.102,.013,.005],[-.162,.238,-.098,.003,.002]]],
    ['#40343c',[[.014,.461,-.093,.026,.011],[.044,.418,-.151,.054,.017],[.062,.349,-.183,.060,.017],[.070,.273,-.184,.050,.015],[.079,.190,-.157,.018,.009],[.080,.158,-.137,.003,.002]]],
    ['#483b42',[[-.038,.461,-.071,.025,.014],[-.022,.480,-.091,.036,.021],[-.004,.506,-.105,.029,.015],[.009,.524,-.121,.011,.007],[.013,.533,-.130,.002,.001]]],
  ];
  for(const [shade,path] of locks) lock(shade,path);
  batchStatic(parts);
  for(const geometry of geometries) geometry.dispose();
  for(const material of materials.values()) material.dispose();
  parts.name='Eleven · glasses and parted hair';
  return parts;
}

export function createElevenHead() {
  prototype??=buildHead();
  return prototype.clone();
}
