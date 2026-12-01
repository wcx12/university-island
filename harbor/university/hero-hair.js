import * as THREE from 'three';

// +X faces the nose, +Y points up. Sections are shared with the shape of the
// upper head; taper the cut into the temple instead of covering the ears.
const skull = [
  [.10,.145,-.135,.151], [.12,.150,-.145,.157], [.18,.160,-.180,.178],
  [.225,.154,-.200,.184], [.27,.157,-.205,.190], [.32,.151,-.198,.187],
  [.365,.126,-.178,.167], [.403,.086,-.150,.130], [.430,.040,-.108,.076],
  [.443,-.031,-.047,.016], [.445,-.040,-.040,0],
];
const edge = [
  [0,.379], [.34,.380], [.68,.350], [.99,.308], [1.16,.252],
  [1.28,.206], [1.40,.248], [1.53,.263], [1.72,.264], [1.86,.248],
  [2.05,.212], [2.23,.180], [2.52,.159], [2.84,.148], [Math.PI,.145],
];
const tau=2*Math.PI, mix=THREE.MathUtils.lerp, clamp=THREE.MathUtils.clamp;
const smooth=THREE.MathUtils.smoothstep;
const vector=(x,y,z)=>new THREE.Vector3(x,y,z);
const ink=new THREE.Color(0x171b25), chestnut=new THREE.Color(0x463c40);
const sheen=new THREE.Color(0x816e65), coolSheen=new THREE.Color(0x71717b);
const taperBrown=new THREE.Color(0x68524a), pigment=new THREE.Color();
// A small mipmapped, tileable fibre wash follows each section's growth direction.
function fibreTexture() {
  const width=256, height=128, pixels=new Uint8Array(width*height*4);
  for(let y=0;y<height;y++) {
    const t=y/(height-1), sway=Math.sin(t*8.6)*.008;
    for(let x=0;x<width;x++) {
      const u=x/width, turn=tau*(u+sway+.016*Math.sin(t*4+tau*u));
      const streak=Math.sin(12*turn+.8*Math.sin(4*turn+t))*.40+
        Math.sin(23*turn+2.1*Math.cos(3*turn-t))*.24+
        Math.sin(37*turn+.9*Math.sin(7*turn+2*t))*.15;
      const attenuation=0.90+streak*(.13+.075*Math.sin(Math.PI*t));
      const at=(y*width+x)*4;
      pixels[at]=Math.min(255,254*attenuation);
      pixels[at+1]=Math.min(255,252*attenuation);
      pixels[at+2]=Math.min(255,251*attenuation);
      pixels[at+3]=255;
    }
  }
  const map=new THREE.DataTexture(pixels,width,height);
  map.wrapS=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;
  map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}
const material=new THREE.MeshStandardMaterial({vertexColors:true, map:fibreTexture(), roughness:.67});
let sharedGeometry;

function hairline(a) {
  const angle=Math.abs(a);
  let i=1;
  while (i<edge.length-1 && edge[i][0]<angle) i++;
  const [a0,y0]=edge[i-1], [a1,y1]=edge[i];
  const line=mix(y0,y1,(angle-a0)/(a1-a0));
  const part=.010*Math.exp(-((a+.38)**2)/.054);
  // The edge carries short, irregular points behind the ears and at the nape.
  const feather=smooth(angle,.70,1.20)*(.002*Math.sin(17*a+.6)+.0015*Math.sin(27*a-.8));
  return line+part+feather;
}
function normalAt(p) {
  return vector((p.x+.026)/.040,(p.y-.265)/.044,p.z/.038).normalize();
}
function flowAngle(a,v) {
  const bend=Math.sin(v*Math.PI/2);
  return a+bend*(.22+.27*Math.sin(a+.48))+.08*Math.sin(2*a-1.8*bend);
}
function crownPoint(angle,v) {
  const a=Math.atan2(Math.sin(angle),Math.cos(angle)), height=Math.sin(v*Math.PI/2);
  const y=mix(hairline(a),.445,height);
  let i=1;
  while (i<skull.length-1 && y>skull[i][0]) i++;
  const lo=skull[i-1], hi=skull[i], f=clamp((y-lo[0])/(hi[0]-lo[0]),0,1);
  const fore=mix(lo[1],hi[1],f), back=mix(lo[2],hi[2],f), width=mix(lo[3],hi[3],f);
  const s=Math.sin(a), c=Math.cos(a);
  const cross=c>0 ? (1-Math.abs(s)**2.65)**(1/2.65) : c;
  const p=vector((back+fore)/2+(fore-back)/2*cross, y, width*s);
  // A cowlick behind the part sends the crown across the forehead and down
  // behind the ear. A rolling surface joins adjacent locks at their roots.
  const flow=flowAngle(a,v);
  const phase=18*flow+.95*Math.sin(3*flow+.8)+.38*Math.sin(7*flow);
  const wave=.5+.5*Math.cos(phase);
  const groove=Math.exp(-((wave-.06)**2)/.026);
  const glint=Math.exp(-((wave-.67)**2)/.032);
  const short=smooth(Math.abs(a),1.0,2.2)*(1-smooth(v,.08,.34));
  const crest=Math.sin(Math.PI*v);
  const sweep=Math.exp(-((p.z-.052)**2)/.013-((p.x-.032)**2)/.022);
  const lift=.001+.013*crest+.020*v+.016*crest*sweep;
  p.addScaledVector(normalAt(p),lift+(.012*wave-.004*groove)*crest*(1-.65*short)*(1-smooth(v,.70,1)));
  p.x+=.006*v*sweep;
  p.z-=.034*v*v;
  const directionSheen=smooth(wave,.15,1)*crest;
  pigment.copy(ink).lerp(chestnut,.22+.23*v+.16*wave)
    .lerp(coolSheen,.24*directionSheen+.12*glint*crest).lerp(taperBrown,.27*short);
  const nape=smooth(Math.abs(a),1.72,2.55);
  const shade=.48+.10*Math.cos(64*a)+.09*Math.sin(39*a+1);
  pigment.lerp(taperBrown,nape*(1-smooth(v,0,.09))*shade);
  return p;
}

// Two banks spring from an off-centre part. Use broad, low-relief blades
// through the lengths; a few small companion tips split from the long bank.
const fringe=[
  [.045,.011, [[.008,.459,-.071],[.068,.479,-.041],[.132,.452,.018],[.171,.398,.078],[.178,.343,.107],[.182,.299,.097],[.174,.264,.079]]],
  [.042,.010, [[-.022,.462,-.068],[.035,.489,-.006],[.101,.468,.067],[.145,.407,.128],[.149,.350,.150],[.143,.305,.153],[.114,.272,.161]]],
  [.042,.009, [[-.041,.456,-.060],[.012,.481,.029],[.067,.450,.114],[.098,.395,.157],[.085,.344,.181],[.059,.311,.191],[.032,.273,.188]]],
  [.031,.008, [[.057,.455,-.054],[.113,.443,-.014],[.158,.414,.042],[.181,.366,.076],[.187,.325,.071],[.181,.299,.048]]],
  [.018,.005, [[.115,.427,-.006],[.159,.400,.030],[.189,.357,.051],[.187,.309,.046],[.175,.268,.015]]],
  [.041,.011, [[.008,.455,-.082],[.056,.453,-.109],[.106,.421,-.121],[.149,.382,-.120],[.166,.340,-.115],[.171,.306,-.108],[.164,.276,-.087]]],
  [.039,.009, [[-.022,.453,-.084],[.018,.452,-.132],[.060,.415,-.159],[.089,.364,-.180],[.094,.320,-.180],[.078,.283,-.177]]],
  [.028,.007, [[-.046,.454,-.083],[-.010,.443,-.151],[.020,.403,-.178],[.034,.352,-.191],[.017,.308,-.201],[-.013,.282,-.191]]],
  [.021,.006, [[.069,.445,-.043],[.132,.426,-.014],[.173,.384,.024],[.185,.335,.036],[.182,.294,.020],[.175,.265,-.002],[.173,.249,-.004]]],
  [.015,.004, [[.063,.429,-.104],[.116,.402,-.117],[.142,.368,-.126],[.149,.333,-.139],[.139,.301,-.141]]],
];

function sculptHair() {
  const positions=[], colours=[], uvs=[], indices=[];
  function vertex(p,colour,u,v) {
    const index=positions.length/3;
    positions.push(p.x,p.y,p.z); colours.push(colour.r,colour.g,colour.b); uvs.push(u,v);
    return index;
  }
  function quad(a,b,c,d) { indices.push(a,b,c,a,c,d); }
  const columns=174, rows=31, ring=columns+1;
  for (let row=-1;row<rows;row++) {
    const t=Math.max(0,row/rows);
    for (let col=0;col<=columns;col++) {
      const a=col*tau/columns,p=crownPoint(a,t);
      if (row===-1) p.addScaledVector(normalAt(p),-.006);
      const k=vertex(p,pigment,18*flowAngle(a,t)/tau,t);
      if (row>=0 && col) quad(k-ring-1,k-1,k,k-ring);
    }
  }
  const peak=crownPoint(0,1), pole=vertex(peak,pigment,0,1);
  for(let i=0;i<columns;i++) indices.push(pole-ring+i,pole,pole-ring+i+1);

  function lock(width,depth,points,index) {
    const path=new THREE.CatmullRomCurve3(points);
    const front=index<fringe.length && width>=.021;
    const length=width<.019 ? 13 : 19, across=front ? 23 : width<.019 ? 7 : 12;
    const start=positions.length/3;
    const tint=index%3===0 ? coolSheen : sheen;
    for (let j=0;j<=length;j++) {
      const t=j/length, mid=path.getPoint(t), tangent=path.getTangent(t).normalize();
      const side=normalAt(mid).cross(tangent).normalize();
      const up=tangent.clone().cross(side).normalize();
      const shape=Math.max(.001,Math.sin(Math.PI*t**.75)**.9);
      // Small sections separate as the fringe falls over the brow. Their
      // centre lines bow towards one another and dissolve before the tips.
      const partA=-.52+.15*Math.sin(3.9*t+.83*index)+.09*t;
      const partB=.28+.18*Math.sin(3.2*t+1.27*index)-.07*t;
      const midLength=front ? Math.sin(Math.PI*t)**.65 : 0;
      for (let i=0;i<=across;i++) {
        const u=2*i/across-1;
        const valleys=midLength*(Math.exp(-((u-partA)**2)/.014)+.77*Math.exp(-((u-partB)**2)/.011));
        const crests=midLength*(.90*Math.exp(-((u-partA+.13)**2)/.014)+Math.exp(-((u-partB+.14)**2)/.021));
        const swell=(1-u*u)*(.88+.12*u)+.18*crests-.26*valleys;
        const d=(u+.048*(1-u*u)*Math.sin(3*t+index))*width*shape;
        const p=mid.clone().addScaledVector(side,d)
          .addScaledVector(up,depth*swell*shape-d*d/.32);
        const streak=Math.exp(-((u-.14*Math.sin(2.9*t+.6*index)+.2)**2)/.16);
        const light=streak*Math.sin(Math.PI*t)**.9;
        const halo=Math.exp(-((t-.38-.075*u-.05*Math.sin(2*index))**2)/.018);
        pigment.copy(ink).lerp(chestnut,.39+.31*swell)
          .lerp(tint,light*(.18+.46*halo+.07*Math.cos(index*2+t)))
          .lerp(tint,(.25+.19*halo)*crests).lerp(ink,.51*valleys);
        const k=vertex(p,pigment,(u/2+.5)*(.64+width*8)+.07*index,t);
        if(j && i) quad(k-across-2,k-1,k,k-across-1);
      }
    }
    for (let j=0;j<=length;j++) {
      const t=j/length, mid=path.getPoint(t);
      const bottom=vertex(mid.addScaledVector(normalAt(mid),-.004*Math.sin(t*Math.PI)),ink,.5,t);
      if (!j) continue;
      const left=start+j*(across+1), prev=left-across-1;
      quad(prev,bottom-1,bottom,left);
      quad(bottom-1,prev+across,left+across,bottom);
    }
  }
  fringe.forEach(([width,depth,path],i)=>lock(width,depth,path.map(p=>vector(...p)),i));
  // Lift a few ends out of the larger banks. The temple layers turn toward
  // the ear, while a shorter lock tips across the crown.
  const layers=[
    [.024,.005, [[1.09,.76,-.005],[1.18,.62,-.001],[1.27,.45,.003],[1.33,.29,.008],[1.44,.16,.008],[1.52,.12,.001]]],
    [.018,.004, [[-1.06,.67,-.004],[-1.16,.54,-.001],[-1.29,.35,.003],[-1.41,.23,.007],[-1.55,.16,.002]]],
    [.016,.004, [[-1.5,.86,-.004],[-1.95,.83,.001],[-2.25,.77,.004],[-2.46,.71,.006],[-2.55,.66,.001]]],
  ];
  layers.forEach(([width,depth,points],index)=>{
    const path=points.map(([a,v,lift])=>{
      const p=crownPoint(a,v);
      return p.addScaledVector(normalAt(p),lift);
    });
    lock(width,depth,path,fringe.length+index);
  });
  // Short wisps follow the growth at the two sides of the part. Their free
  // ends soften the otherwise sharp transition from forehead to dark roots.
  for(let i=0;i<7;i++){
    const a=-.59+.100*i, travel=a<-.28 ? -.13 : .15;
    const path=[0,.38,.72,1].map(t=>{
      const p=crownPoint(a+travel*t,.19*(1-t));
      p.y-=(.004+.004*Math.sin(i))*t*t;
      return p.addScaledVector(normalAt(p),.0015*Math.sin(Math.PI*t));
    });
    lock(.005,.0016,path,i+layers.length);
  }
  // Narrow overlapping ends break the perimeter behind each ear and taper
  // diagonally into the nape. Keep their roots under the continuous crown.
  for(let i=0;i<16;i++) {
    const side=i<8 ? 1 : -1, n=i%8;
    const a=side*(1.23+.243*n+.039*Math.sin(4*i));
    const crown=.42+.13*Math.cos(i*2.72), swing=.11+.06*Math.sin(i*1.98);
    const path=[0,.27,.54,.81,1].map(t=>{
      const p=crownPoint(a+side*swing*(t-1),crown*(1-t));
      p.y-=(.008+.010*(.5+.5*Math.cos(i*1.79)))*t**3;
      return p.addScaledVector(normalAt(p),-.003*(1-t)+.003*Math.sin(Math.PI*t));
    });
    lock(.010+.003*Math.cos(2.3*i),.0024,path,i+fringe.length);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uvs,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  // UVs split at the front of each ring. Join the normals across that seam.
  const normals=geometry.getAttribute('normal'), first=new THREE.Vector3(), last=new THREE.Vector3();
  for(let row=0;row<=rows;row++) {
    const a=row*ring, b=a+columns;
    first.fromBufferAttribute(normals,a).add(last.fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,first.x,first.y,first.z);
    normals.setXYZ(b,first.x,first.y,first.z);
  }
  return geometry;
}

export function addHeroHair(group) {
  sharedGeometry??=sculptHair();
  const hair=new THREE.Mesh(sharedGeometry,material);
  hair.name='Hero · parted ink-brown hair'; hair.castShadow=true;
  group.add(hair);
}
