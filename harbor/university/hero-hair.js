import * as THREE from 'three';

// +X is the face. The close-cropped base follows the head under the longer,
// parted top. Around the ear the cut rises, leaving the helix visible.
const skull = [
  [.10,.145,-.135,.151], [.12,.150,-.145,.157], [.18,.160,-.180,.178],
  [.225,.154,-.200,.184], [.27,.157,-.205,.190], [.32,.151,-.198,.187],
  [.365,.126,-.178,.167], [.403,.086,-.150,.130], [.430,.040,-.108,.076],
  [.443,-.031,-.047,.016], [.445,-.040,-.040,0],
];
const edge = [
  [0,.387], [.33,.373], [.64,.344], [.99,.287], [1.15,.249],
  [1.26,.202], [1.35,.231], [1.49,.252], [1.67,.259], [1.84,.246],
  [2.02,.203], [2.21,.177], [2.52,.156], [2.86,.145], [Math.PI,.140],
];
const tau = 2*Math.PI, clamp = THREE.MathUtils.clamp, mix=THREE.MathUtils.lerp;
const vector = (x,y,z)=>new THREE.Vector3(x,y,z);
function hairline(angle) {
  const a = Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle)));
  const i = edge.findIndex(row => row[0]>=a);
  if (i<=0) return edge[0][1];
  const [a0,y0]=edge[i-1],[a1,y1]=edge[i];
  const t=(a-a0)/(a1-a0);
  return mix(y0,y1,t*t*(3-2*t))+
    .018*Math.exp(-((Math.atan2(Math.sin(angle),Math.cos(angle))+.23)**2)/.037);
}
function outward(p) {
  return vector((p.x+.026)/.040,(p.y-.267)/.046,p.z/.038).normalize();
}
function scalp(angle, v, lift=0) {
  const top=clamp(v,0,1), theta=Math.atan2(Math.sin(angle),Math.cos(angle));
  const y = mix(hairline(theta),.445,Math.sin(v*Math.PI/2));
  let i=1;
  while (i<skull.length-1 && y>skull[i][0]) i++;
  const a=skull[i-1],b=skull[i];
  const t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  const front=mix(a[1],b[1],t),back=mix(a[2],b[2],t),width=mix(a[3],b[3],t);
  const s=Math.sin(theta),c=Math.cos(theta);
  const oval = c>0 ? (1-Math.abs(s)**2.65)**(1/2.65) : c;
  const pad=.0055+.007*Math.sin(Math.PI*top);
  const p=vector((back+front)/2+(front-back)/2*oval+pad*c*(1-top),
    y+.028*top**1.65, (width+pad*(1-top))*s);
  return p.addScaledVector(outward(p),lift);
}

// Independent forelocks follow a side part. The tips are free from the skull:
// one curls back into a comma, the other side turns away from the eyebrow.
// Each row carries a half-width, relief and a curve from root to tip.
const fringe = [
  [.045,.012, [[.046,.451,-.055],[.115,.449,-.026],[.164,.413,.035],[.185,.351,.076],[.183,.285,.066],[.169,.234,.015]]],
  [.040,.010, [[.024,.457,-.056],[.084,.453,.011],[.134,.419,.072],[.155,.370,.111],[.156,.302,.111],[.151,.261,.077]]],
  [.037,.010, [[.004,.459,-.052],[.047,.451,.031],[.086,.424,.109],[.114,.379,.145],[.119,.322,.154],[.114,.256,.142]]],
  [.030,.010, [[-.024,.462,-.054],[.025,.467,.048],[.061,.424,.133],[.076,.366,.172],[.086,.297,.177],[.089,.249,.167]]],
  [.015,.005, [[.112,.412,.084],[.150,.369,.109],[.170,.322,.104],[.167,.281,.087],[.161,.243,.052]]],
  [.016,.005, [[.119,.428,-.018],[.164,.397,.023],[.185,.354,.047],[.182,.321,.044],[.168,.293,.007]]],
  [.035,.010, [[.030,.451,-.059],[.090,.431,-.093],[.135,.391,-.113],[.155,.347,-.120],[.158,.307,-.125],[.145,.259,-.109]]],
  [.031,.010, [[.011,.455,-.063],[.051,.443,-.126],[.086,.405,-.151],[.105,.348,-.166],[.094,.303,-.173],[.076,.260,-.176]]],
  [.022,.006, [[.075,.427,-.089],[.128,.393,-.087],[.160,.354,-.084],[.167,.323,-.083],[.163,.287,-.090]]],
  [.020,.008, [[-.031,.458,-.066],[.005,.440,-.141],[.040,.399,-.175],[.063,.329,-.190],[.068,.283,-.182],[.061,.247,-.180]]],
  // A loose comma sweeps over the open part and falls between the eyebrows.
  // Its root overlaps the broad left bank, so the part stays visibly off-centre.
  [.026,.006, [[.099,.430,-.037],[.145,.410,-.021],[.173,.378,.012],[.186,.345,.029],[.184,.308,.024],[.179,.274,.001],[.178,.242,-.016],[.180,.219,-.008]]],
  [.014,.004, [[.114,.423,-.044],[.153,.399,-.029],[.171,.374,-.009],[.179,.351,-.010],[.178,.330,-.019],[.171,.316,-.033]]],
];

// S-shaped overhangs leave small points of daylight at the silhouette. At
// their roots these wisps sit among broader locks, above the cropped temples.
const sweeps = [
  [.023,.007, [[.061,.438,.077],[.061,.405,.139],[.041,.366,.174],[.008,.330,.193],[-.031,.308,.201],[-.074,.302,.202]]],
  [.016,.005, [[.076,.371,.147],[.076,.348,.164],[.058,.308,.178],[.036,.281,.187],[.006,.261,.193],[-.021,.259,.194]]],
  [.027,.007, [[.047,.433,-.099],[.046,.408,-.144],[.019,.366,-.177],[-.020,.330,-.195],[-.062,.312,-.198],[-.107,.315,-.191]]],
  [.013,.004, [[.066,.366,-.155],[.059,.338,-.175],[.041,.306,-.185],[.007,.278,-.192],[-.023,.266,-.192]]],
  [.019,.006, [[.024,.448,.002],[-.013,.455,.055],[-.045,.452,.096],[-.079,.439,.123],[-.114,.439,.143],[-.137,.449,.142]]],
  [.015,.004, [[.038,.428,.076],[.009,.425,.129],[-.024,.399,.165],[-.056,.381,.182],[-.089,.377,.185]]],
];

// The crown changes direction around a low whorl. These overlapping sections
// sweep outward behind the ear and return inward at the nape.
const layers = [
  [.052,.016,[[-1.08,.77],[-.80,.94,.014],[.59,.87,.019],[1.05,.66,.022],[1.30,.39,.016],[1.51,.18,.006]]],
  [.038,.014,[[-1.89,.91],[-2.95,.95,.021],[2.10,.83,.025],[1.56,.58,.027],[1.54,.31,.016],[1.72,.13,.012]]],
  [.041,.013,[[-2.29,.84],[3.08,.88,.020],[2.37,.75,.021],[1.91,.52,.014],[1.83,.31,.017],[1.94,.16,.016]]],
  [.028,.011,[[.95,.67],[1.12,.55,.022],[1.29,.36,.027],[1.47,.24,.017],[1.65,.16,.021]]],
  [.038,.011,[[1.50,.67],[1.82,.60,.016],[2.07,.46,.017],[2.16,.29,.012],[2.30,.15,.016]]],
  [.036,.012,[[2.13,.75],[2.42,.67,.017],[2.51,.49,.023],[2.50,.32,.016],[2.66,.16,.011]]],
  [.028,.010,[[2.50,.66],[2.76,.59,.015],[2.82,.40,.019],[2.78,.23,.013],[2.86,.13,.011]]],
  [.040,.011,[[-2.35,.80],[-2.79,.73,.011],[-3.04,.56,.020],[3.05,.37,.017],[3.01,.19,.014],[3.05,.11,.009]]],
  [.031,.010,[[-2.04,.77],[-2.43,.66,.013],[-2.71,.51,.021],[-2.83,.34,.014],[-2.80,.12,.010]]],
  [.035,.012,[[-1.60,.77],[-1.97,.72,.016],[-2.26,.58,.022],[-2.48,.36,.020],[-2.50,.13,.015]]],
  [.037,.012,[[-1.31,.73],[-1.62,.64,.014],[-1.89,.47,.019],[-2.08,.32,.021],[-2.21,.18,.015]]],
  [.028,.010,[[-1.43,.59],[-1.57,.48,.020],[-1.70,.34,.021],[-1.84,.23,.015],[-1.96,.15,.017]]],
  [.036,.012,[[-1.11,.68],[-1.28,.59,.013],[-1.40,.44,.019],[-1.52,.30,.014],[-1.70,.19,.017]]],
  // The two tips that lift above the crown give the top a slight broken silhouette.
  [.026,.009,[[-1.40,.81],[-2.28,.90,.006],[2.76,.84,.017],[2.43,.72,.021],[2.56,.65,.021]]],
  [.015,.006,[[-1.15,.83],[-1.94,.91,.006],[-2.80,.89,.017],[2.73,.82,.021],[2.52,.78,.023]]],
  [.016,.007,[[.78,.63],[.99,.54,.020],[1.16,.40,.031],[1.34,.30,.033],[1.47,.24,.034]]],
  [.019,.008,[[-1.81,.64],[-2.01,.57,.023],[-2.12,.43,.029],[-2.25,.34,.030],[-2.36,.32,.035]]],
];

const ink=new THREE.Color(0x201b20), umber=new THREE.Color(0x403336);
const warm=new THREE.Color(0x74594d), slate=new THREE.Color(0x55505c);
const glint=new THREE.Color(0x82695a);
const fade=new THREE.Color(0x51413e), pigment=new THREE.Color();
const sharedMaterial=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.77});
let sharedGeometry;

function sculptHair() {
  const positions=[], colors=[], indices=[];
  function vertex(p, shade) {
    const k=positions.length/3;
    positions.push(p.x,p.y,p.z); colors.push(shade.r,shade.g,shade.b);
    return k;
  }
  function face(a,b,c,d) {indices.push(a,b,c,a,c,d);}
  const columns=80,rows=18;
  for (let row=-1;row<rows;row++) {
    const t=Math.max(0,row/rows);
    for (let col=0;col<columns;col++) {
      const angle=col*tau/columns, p=scalp(angle,t,row===-1?-.009:0);
      const side=(1-Math.cos(angle))*.5;
      // Short hair grows in vertically behind the temples; variable warm roots
      // make the taper read at map scale without rendering individual hairs.
      const grain=.5+.5*Math.sin(79*angle+3.6*Math.sin(angle*3)+4*t);
      pigment.copy(ink).lerp(umber,.27+.44*t+.11*grain)
        .lerp(fade,(.30+.50*side)*Math.exp(-7.1*t)*(.6+.4*grain));
      const v=vertex(p,pigment), n=col+1===columns?v-columns+1:v+1;
      if(row>=0)face(v-columns,v,n,n-columns);
    }
  }
  const crown=vertex(scalp(0,1),umber);
  for(let i=0;i<columns;i++)indices.push(crown-columns+i,crown,crown-columns+(i+1)%columns);

  function tuck(width, depth, points, index) {
    const line=new THREE.CatmullRomCurve3(points);
    const segments=width<.019 ? 14 : 21, across=width<.019 ? 7 : 14;
    const base=positions.length/3;
    const highlight=index%3===0?slate:warm;
    for(let j=0;j<=segments;j++) {
      const t=j/segments, mid=line.getPoint(t), tangent=line.getTangent(t).normalize();
      const right=outward(mid).cross(tangent).normalize();
      const normal=tangent.clone().cross(right).normalize();
      const full=Math.max(.001,Math.sin(Math.PI*t**.72)**1.15);
      const half=width*full;
      for (let i=0;i<=across;i++) {
        const u=2*i/across-1;
        const offset=(u+.11*(1-u*u)*Math.sin(t*3.2+index)) * half;
        const crown=.07+.16*Math.sin(2.4*index+.7);
        const silhouette=1-Math.abs(u*(1-Math.abs(crown))-crown);
        const ridge=Math.max(0,silhouette)**.91;
        const groove=Math.exp(-105*(u-.32-.15*Math.sin(t*3.8+index))**2);
        const height=depth*(ridge-.20*groove)*full-offset*offset/.32;
        const p=mid.clone().addScaledVector(right,offset).addScaledVector(normal,height);
        const band=(.50+.50*Math.cos((u+.23+.14*t+.16*Math.sin(index*2.6+3.2*t))*Math.PI))**5;
        const secondary=Math.exp(-110*(u-.58+.14*t)**2)*.41;
        const shoulder=.30+.11*Math.sin(index*1.8);
        const sheen=(.16+.68*Math.exp(-((t-shoulder)**2)/.089))*(.82+.18*Math.cos(4.1*index));
        const fibre=.5+.5*Math.cos((u+.10*Math.sin(3.8*t+index))*20);
        pigment.copy(ink).lerp(umber,.24+.57*ridge)
          .lerp(highlight,(.12+sheen)*(band+secondary)*full*(.48+.52*fibre)).lerp(ink,.21*groove);
        const k=vertex(p,pigment);
        if(j&&i)face(k-across-2,k-1,k,k-across-1);
      }
    }
    // A shallow underside gives free-hanging fringe a dark, finished edge in
    // profile; a single material also permits batching with the face.
    for(let j=0;j<=segments;j++) {
      const t=j/segments, mid=line.getPoint(t);
      const underside=vertex(mid.addScaledVector(outward(mid),-.004*Math.sin(t*Math.PI)),ink);
      if(j===0)continue;
      const left=base+j*(across+1), prev=left-across-1;
      face(prev,underside-1,underside,left);
      face(underside-1,prev+across,left+across,underside);
    }
    // Small painted glints travel with the actual curved surface. The light
    // marks gather on the broad ridge, then taper away before either tip.
    if(width>=.028) {
      for (let mark=0;mark<2;mark++) {
        const start=2+(index+mark)%5, end=segments-4-(index*3+2*mark)%6;
        for(let j=start;j<=end;j++) {
          const t=(j-start)/(end-start), taper=Math.sin(Math.PI*t);
          const u=(mark===0?.36:.65)+.037*Math.sin(2.9*t+index+mark);
          const p=vector(0,0,0), q=vector(0,0,0), tone=new THREE.Color();
          for(let side=0;side<=2;side++) {
            const column=(u+(side-1)*.023*taper)*across;
            const left=base+j*(across+1)+Math.floor(column), fraction=column%1;
            p.fromArray(positions,left*3);
            p.lerp(q.fromArray(positions,(left+1)*3),fraction);
            p.addScaledVector(outward(p),.00055);
            pigment.fromArray(colors,left*3).lerp(tone.fromArray(colors,(left+1)*3),fraction);
            if(side===1)pigment.lerp(mark===0?glint:highlight,.45*taper);
            const k=vertex(p,pigment);
            if(j>start && side)face(k-4,k-1,k,k-3);
          }
        }
      }
    }
  }
  fringe.forEach(([w,d,path],i)=>tuck(w,d,path.map(p=>vector(...p)),i));
  layers.forEach(([w,d,path],i)=>tuck(w,d,path.map(([a,v,lift=0])=>scalp(a,v,lift*.59)),i+fringe.length));
  sweeps.forEach(([w,d,path],i)=>tuck(w,d,path.map(p=>vector(...p)),i+fringe.length+layers.length));
  for (let i=0;i<19;i++) {
    const a=1.19+i*(tau-2.38)/18;
    const curl=.10*Math.sin(i*2.4), end=-.020-.051*(.5+.5*Math.cos(i*2.3));
    tuck(.010+.005*(.5+.5*Math.sin(i*3.1)),.0038,[
      scalp(a-.04,.33),scalp(a-.07,.23,.003),scalp(a+curl*.24,.12,.005),
      scalp(a+curl*.70,.045,.003),scalp(a+curl,end,-.001),
    ],i+fringe.length+layers.length+sweeps.length);
  }
  for (let i=0;i<8;i++) {
    const a=-.51+i*.079, sweep=a<-.22?-.065:.085;
    tuck(.0045,.0018,[scalp(a,.19),scalp(a+sweep*.3,.09,.002),
      scalp(a+sweep*.68,.012,.002),scalp(a+sweep,-.066,-.001)],i);
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  return geometry;
}

export function addHeroHair(group) {
  sharedGeometry??=sculptHair();
  const hair=new THREE.Mesh(sharedGeometry,sharedMaterial);
  hair.name='Hero · parted ink-brown hair'; hair.castShadow=true;
  group.add(hair);
}
