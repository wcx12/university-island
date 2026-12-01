import * as THREE from 'three';
import { batchStatic } from '../batch.js';

const v = (x,y,z) => new THREE.Vector3(x,y,z);
const tau = 2*Math.PI;
const ringSegments = 32;

// Cross sections run from the jaw to the crown. The side of the face tapers
// behind the cheek and follows through into the temples under the glasses.
export function makeWolfHead() {
  const head = new THREE.Group();
  const materials = new Map(), sources = new Set();
  function part(geometry,color) {
    if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.80}));
    const mesh = new THREE.Mesh(geometry,materials.get(color));
    mesh.castShadow=mesh.receiveShadow=true;
    sources.add(geometry); head.add(mesh);
    return mesh;
  }
  function surface(rows,color,colors) {
    const n=rows[0].length, indices=[];
    for (let r=0;r<rows.length-1;r++) for(let i=0;i<n;i++) {
      const a=r*n+i, b=r*n+(i+1)%n;
      indices.push(a,a+n,b+n,a,b+n,b);
    }
    const geo=new THREE.BufferGeometry().setFromPoints(rows.flat());
    geo.setIndex(indices);
    if (colors) geo.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geo.computeVertexNormals();
    return part(geo,color);
  }
  const orb=new THREE.SphereGeometry(1,16,12);
  function oval(x,y,z,w,h,d,color) {
    const m=part(orb,color); m.position.set(x,y,z); m.scale.set(w,h,d); return m;
  }
  function line(coords,r,color,closed=false) {
    const path=new THREE.CatmullRomCurve3(coords.map(p=>v(...p)),closed,'centripetal');
    return part(new THREE.TubeGeometry(path,Math.max(8,coords.length*3),r,6,closed),color);
  }
  const sections=[
    [-.030,.022,.026,.095],[-.024,.123,.109,.073],[.012,.195,.157,.061],
    [.071,.276,.203,.045],[.149,.345,.234,.027],[.252,.399,.257,.020],
    [.393,.431,.271,.009],[.538,.436,.274,.001],[.655,.428,.26,-.008],
    [.779,.362,.221,-.023],[.86,.16,.14,-.033],
  ];
  const skin=new THREE.Color('#efb99e'), rosy=new THREE.Color('#d99582'), skinColors=[];
  const face=sections.map(([y,w,d,cz])=>Array.from({length:ringSegments},(_,i)=>{
    const a=i*tau/ringSegments, x=Math.cos(a), z=Math.sin(a);
    const cheek=Math.exp(-((y-.260)**2/.008+(Math.abs(x)-.58)**2/.08))*Math.max(z,0);
    const tint=skin.clone().lerp(rosy,clamp(.21*cheek+.18*Math.max(0,.16-y),0,1));
    skinColors.push(tint.r,tint.g,tint.b);
    const front=z<0?z:Math.pow(z,.64);
    return v(w*x,y,cz+d*front+.016*cheek);
  }));
  surface(face,'#ffffff',skinColors);
  for(const s of [-1,1]) {
    oval(s*.409,.302,.004,.085,.115,.066,'#dba28b').rotation.z=-s*.14;
    oval(s*.445,.316,.045,.046,.075,.029,'#eebe9f').rotation.z=-s*.19;
    oval(s*.453,.318,.067,.021,.043,.014,'#c38a7c').rotation.z=-s*.20;
    oval(s*.45,.286,.074,.014,.028,.011,'#efb89b');
  }
  // A connected bridge with a softly rounded tip and a short, quiet mouth.
  oval(0,.292,.276,.036,.089,.037,'#edb497');
  oval(0,.249,.295,.049,.036,.045,'#e6a689');
  for(const s of [-1,1]) oval(s*.036,.244,.282,.021,.019,.026,'#e8aa8f');
  line([[-.073,.145,.258],[-.038,.142,.265],[.007,.142,.267],[.044,.146,.265],[.066,.152,.261]],.0065,'#a36b63');
  oval(-.003,.132,.260,.042,.012,.009,'#e5ab95');

  function scalp(a,t) {
    const front=Math.max(0,Math.sin(a));
    const lower=.253+.317*front**2+.031*Math.cos(2*a-.6);
    const latitude=1.94*(1-t), rad=Math.sin(latitude);
    return v(-.068*t*t+.482*rad*Math.cos(a), lower+(1.011-lower)*(Math.cos(latitude)-Math.cos(1.94))/(1-Math.cos(1.94)),
      -.047-.048*t*t+.356*rad*Math.sin(a));
  }
  const cap=[];
  for(let r=0;r<=15;r++) cap.push(Array.from({length:48},(_,i)=>scalp(i*tau/48,r/15)));
  surface(cap,'#262635');

  const shade = new THREE.Color();
  // Each lock turns around the crown as a convex ribbon. Its narrower ridge
  // and off-centre highlight keep the part legible from above and behind.
  function lock(coords,outward,widths,depth,color) {
    const curve=new THREE.CatmullRomCurve3(coords.map(p=>v(...p)),false,'centripetal');
    const rows=[], tones=[], normal=v(...outward).normalize();
    const tint=new THREE.Color(color);
    for(let i=0;i<=14;i++) {
      const t=i/14, u=t*(widths.length-1), j=Math.min(widths.length-2,Math.floor(u));
      const width=THREE.MathUtils.lerp(widths[j],widths[j+1],u-j);
      const p=curve.getPoint(t), tangent=curve.getTangent(t);
      const side=new THREE.Vector3().crossVectors(tangent,normal).normalize();
      const ridge=new THREE.Vector3().crossVectors(side,tangent).normalize();
      const row=[];
      for(const [su,sr,light] of [[1,0,.74],[.70,.55,.96],[.23,.99,1.10],[-.06,.93,1.06],[-.44,.66,.90],[-.78,.30,.78],[-1,0,.70],[0,-.28,.65]]) {
        row.push(p.clone().addScaledVector(side,width*su).addScaledVector(ridge,Math.min(width,depth)*sr));
        shade.copy(tint).multiplyScalar(light); tones.push(shade.r,shade.g,shade.b);
      }
      rows.push(row);
    }
    surface(rows,'#ffffff',tones);
  }
  const colours=['#323345','#363548','#2e2e3f','#3c3b4d'];
  // The lower row follows the head rather than ending in a flat hair plate.
  for(let i=0;i<13;i++){
    const a=.13+i*tau/13, front=Math.sin(a);
    if(front>.52) continue;
    const spin=(Math.cos(a)>0?1:-1)*.34, coords=[];
    for(const [t,twist,off] of [[.91,spin,.008],[.71,.75*spin,.024],[.44,.48*spin,.037],[.19,.23*spin,.043],[.015,0,.026]]) {
      const angle=a+twist,p=scalp(angle,t);
      p.x+=Math.cos(angle)*off;p.z+=Math.sin(angle)*off;
      if(t===.015) p.y-=.04+.048*(i%3);
      coords.push(p.toArray());
    }
    lock(coords,[Math.cos(a),.38,Math.sin(a)],[.015,.101,.140,.100,.003],.068,colours[i%4]);
  }
  // Split front, sweeping bangs, and the single upward lick of the portrait.
  lock([[-.08,.954,-.097],[-.22,.963,.076],[-.373,.834,.197],[-.462,.682,.211],[-.524,.510,.180]],[-.53,.66,.63],[.024,.135,.138,.106,.003],.069,'#363647');
  lock([[-.080,.949,-.036],[-.143,.920,.140],[-.277,.756,.282],[-.329,.620,.307],[-.389,.469,.239]],[-.38,.56,.78],[.018,.108,.138,.083,.003],.068,'#393849');
  lock([[-.088,.938,.033],[-.090,.857,.214],[-.173,.729,.300],[-.164,.594,.314],[-.215,.484,.287]],[-.12,.56,.82],[.019,.102,.106,.072,.004],.053,'#313142');
  lock([[-.079,.943,.045],[.004,.862,.234],[.064,.731,.309],[.117,.605,.323],[.096,.491,.293]], [.18,.53,.83],[.018,.092,.111,.064,.003],.056,'#353545');
  lock([[-.06,.959,-.082],[.086,.975,.067],[.235,.839,.215],[.333,.711,.253],[.420,.628,.256]], [.43,.65,.72],[.020,.126,.154,.096,.003],.069,'#3b394d');
  lock([[-.042,.973,-.127],[.145,.952,-.016],[.325,.827,.097],[.451,.683,.146],[.512,.534,.158]], [.73,.55,.44],[.018,.112,.133,.084,.004],.068,'#323243');
  lock([[.035,.951,-.142],[.236,.897,-.099],[.392,.721,.003],[.457,.576,.059],[.433,.379,.069]], [.90,.32,.32],[.015,.09,.115,.075,.004],.062,'#2b2c3c');
  // A few wisps escape the main silhouette at the temples; their asymmetry
  // and the upward cowlick distinguish him from the centre-parted residents.
  lock([[-.184,.858,.187],[-.289,.797,.271],[-.373,.716,.283],[-.465,.685,.253],[-.548,.610,.204]],
    [-.53,.44,.77],[.013,.067,.084,.038,.002],.039,'#383749');
  lock([[.182,.910,.130],[.294,.822,.218],[.407,.775,.245],[.490,.716,.203],[.561,.706,.149]],
    [.56,.47,.69],[.014,.064,.077,.039,.002],.038,'#38384a');
  lock([[-.007,.834,.227],[-.064,.755,.310],[-.081,.687,.335],[-.060,.608,.339],[-.106,.533,.323]],
    [-.12,.38,.92],[.009,.052,.066,.032,.002],.031,'#3b3b4c');
  lock([[-.101,.888,-.118],[-.061,1.003,-.099],[.022,1.082,-.080],[.148,1.117,-.050],[.239,1.095,-.024]], [0,.65,.76],[.027,.056,.053,.029,.002],.041,'#39394d');

  // Continuous convex tinted lenses sit inside a thick acetate lip. A
  // broad, cool sky band is baked into the tint and stays opaque at distance.
  const profile=[[-.165,.079],[-.153,.102],[-.094,.112],[.115,.109],[.157,.102],[.169,.077],
    [.16,-.055],[.148,-.086],[.121,-.107],[.070,-.115],[-.091,-.116],[-.13,-.105],[-.154,-.077],[-.164,-.035]];
  const zAt=(x,y)=>.366-.076*(x/.398)**2+.078*(y-.357);
  for(const s of [-1,1]) {
    const cx=s*.198,cy=.357;
    const lensTint=new THREE.Color('#202738'), sky=new THREE.Color('#536378');
    // Profile is clockwise in XY. The front-most triangles face +Z.
    const shape=new THREE.Shape(profile.map(([u,w])=>new THREE.Vector2(s*u,w)));
    const rim=part(new THREE.ExtrudeGeometry(shape,{depth:.014,bevelEnabled:true,bevelSize:.009,bevelThickness:.007,bevelSegments:2}), '#191b27');
    const attr=rim.geometry.attributes.position;
    for(let i=0;i<attr.count;i++){
      const x=cx+attr.getX(i), y=cy+attr.getY(i);
      attr.setXYZ(i,x,y,zAt(x,y)+attr.getZ(i)-.009);
    }
    rim.geometry.computeVertexNormals();
    const pts=[v(cx,cy,zAt(cx,cy)+.023)], inds=[], tints=[];
    function tint(y){ shade.copy(lensTint).lerp(sky,.20+.57*clamp((y+.112)/.222,0,1));tints.push(shade.r,shade.g,shade.b); }
    tint(0);
    for(const [u,w] of profile){const x=cx+s*u*.914,y=cy+w*.87; pts.push(v(x,y,zAt(x,y)+.013));tint(w);}
    for(let i=0;i<profile.length;i++){const j=1+(i+1)%profile.length,k=1+i;inds.push(0,s>0?j:k,s>0?k:j);}
    const lens=new THREE.BufferGeometry().setFromPoints(pts);lens.setIndex(inds);lens.computeVertexNormals();
    lens.setAttribute('color',new THREE.Float32BufferAttribute(tints,3));part(lens,'#ffffff');
    line([[s*.352,.412,zAt(.352,.412)+.021],[s*.380,.412,.292],[s*.425,.383,.159],[s*.454,.353,.043],[s*.462,.305,.001]],.0165,'#252634');
    oval(s*.352,.414,zAt(.352,.414)+.014,.014,.008,.009,'#a2a9ab');
    const gleam = [[-.098,.068],[-.078,.083],[-.041,.083],[-.063,.068]].map(([u,w])=>{
      const x=cx+u, y=cy+w;return v(x,y,zAt(x,y)+.020);
    });
    const glint=new THREE.BufferGeometry().setFromPoints(gleam);glint.setIndex([2,1,0,3,2,0]);glint.computeVertexNormals();part(glint,'#8696a7');
  }
  line([[-.041,.390,.360],[-.025,.410,.371],[0,.416,.377],[.025,.410,.371],[.041,.390,.360]],.015,'#20222f');
  batchStatic(head);
  for (const g of sources) g.dispose();
  for (const mat of materials.values()) mat.dispose();
  return head;
}

const clamp=THREE.MathUtils.clamp;
