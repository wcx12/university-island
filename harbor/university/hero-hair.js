import * as THREE from 'three';

// Local +X faces forward. The perimeter follows the jaw-side temple, the
// clearance over the ear and the cropped nape of the actual portrait sculpt.
const skull=[
  [.10,.146,-.135,.151],[.14,.155,-.159,.165],[.18,.160,-.182,.178],
  [.225,.154,-.200,.184],[.27,.157,-.205,.190],[.32,.151,-.198,.187],
  [.365,.126,-.178,.167],[.403,.086,-.150,.130],[.430,.040,-.108,.076],
  [.443,-.031,-.047,.016],[.445,-.040,-.040,0],
];
const perimeter=[
  [0,.325],[.34,.326],[.66,.324],[.90,.312],[1.04,.294],[1.17,.266],
  [1.28,.228],[1.36,.249],[1.50,.266],[1.74,.263],[1.92,.235],
  [2.16,.205],[2.46,.171],[2.75,.157],[Math.PI,.147],
];
const mix=THREE.MathUtils.lerp, smooth=THREE.MathUtils.smoothstep;
const tau=Math.PI*2;
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
const rootInk=new THREE.Color('#111115'),shortInk=new THREE.Color('#292427');
const black=new THREE.Color('#201c1e'), umber=new THREE.Color('#4a413e');
const slate=new THREE.Color('#89776a');
const tone=new THREE.Color();
const sections=25,columns=104;

function edge(angle) {
  const m=Math.abs(angle);
  let i=1;
  while(i<perimeter.length-1 && m>perimeter[i][0]) i++;
  const [a,low]=perimeter[i-1],[b,high]=perimeter[i];
  const part=.012*Math.exp(-(((angle+.54)/.30)**2));
  const peak=.009*Math.exp(-(((angle+.17)/.11)**2));
  const broken=.0019*Math.sin(27*angle+.4)+.0012*Math.sin(43*angle);
  return mix(low,high,(m-a)/(b-a))+part-peak+broken;
}
function skullAt(y) {
  let i=1;
  while(i<skull.length-1 && y>skull[i][0]) i++;
  const a=skull[i-1],b=skull[i],f=THREE.MathUtils.clamp((y-a[0])/(b[0]-a[0]),0,1);
  return [mix(a[1],b[1],f),mix(a[2],b[2],f),mix(a[3],b[3],f)];
}
function normal(p) {
  return v3((p.x+.026)/.041,(p.y-.265)/.046,p.z/.038).normalize();
}
function cutPoint(angle,t) {
  const a=Math.atan2(Math.sin(angle),Math.cos(angle));
  const low=edge(a), h=t<0 ? low+t*.20 : mix(low,.445,Math.sin(t*Math.PI/2));
  const [fore,back,width]=skullAt(h);
  const s=Math.sin(a),c=Math.cos(a);
  const cross=c<0 ? c : Math.pow(Math.max(0,1-Math.abs(s)**2.32),1/2.32);
  const p=v3((back+fore)/2+(fore-back)*cross/2,h,width*s);
  const roll=Math.sin(Math.PI*t);
  const front=smooth(p.x,-.118,.13);
  const lift=front*(.43+.57*smooth(p.z,-.072,.054));
  const part=Math.exp(-(((p.z+.041-.008*front)/.022)**2))*front;
  const flow=angle-.60*roll*front*Math.tanh(8*a);
  const rib=Math.cos(13*flow+.9*Math.sin(4*flow+.3));
  p.addScaledVector(normal(p),.002+.014*roll+.019*t*t+(.045*lift+.002*rib-.007*part)*roll);
  p.z+=.010*roll*lift;
  return {p,part,rib,flow};
}
function fibreMap() {
  // Pigment varies across a lock. The UVs track its bend and taper so the
  // fine grain flows all the way to a tip, even in a tight profile view.
  const w=256,h=128,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x/w,v=y/h;
    const phase=tau*(u+.014*Math.sin(tau*v)+.008*Math.sin(tau*(v+u)));
    const light=.73+.18*Math.sin(5*phase)+.15*Math.sin(11*phase+Math.sin(3*phase+.7))
      +.175*Math.cos(29*phase+Math.sin(2*phase-v*tau))
      +.18*Math.sin(67*phase+Math.cos(7*phase+v*tau));
    const i=4*(x+w*y);
    data[i]=data[i+1]=data[i+2]=Math.min(255,255*light);data[i+3]=255;
  }
  const map=new THREE.DataTexture(data,w,h);
  map.wrapS=THREE.RepeatWrapping;map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Half-width, depth and spline control points, all in thousandths of a
// model unit. A lifted C at the part splits into a long wave over +Z and a
// shorter one above the other temple. The roots are buried in the base.
const waves=[
  [38,13,[[142,322,-29],[161,370,-38],[147,428,-27],[97,477,27],[42,481,72],[-30,456,116],[-98,419,127],[-141,390,142]]],
  [32,11,[[139,345,-24],[158,382,-31],[148,431,-5],[112,467,56],[53,455,115],[-2,429,162],[-54,423,158],[-108,404,161]]],
  [33,12,[[141,328,-32],[160,373,-30],[158,420,-4],[150,435,59],[119,413,142],[64,393,192],[10,392,201],[-38,404,186],[-87,387,176],[-129,340,176]]],
  [30,11,[[145,324,-30],[165,370,-18],[165,397,18],[153,404,82],[112,372,156],[58,346,209],[5,351,211],[-50,382,203],[-79,394,182]]],
  [34,13,[[144,320,-30],[159,358,6],[156,373,61],[127,355,136],[79,317,194],[21,318,213],[-50,354,202],[-114,371,179]]],
  [25,7,[[141,326,22],[143,347,81],[114,334,144],[75,299,187],[15,287,204],[-64,333,204],[-118,354,182]]],
  [40,11,[[114,420,-31],[69,458,-21],[4,474,0],[-67,462,41],[-109,441,80],[-135,408,120],[-156,377,132]]],
  [34,9,[[39,452,-54],[-31,468,-42],[-90,452,9],[-125,441,58],[-171,397,90],[-184,352,108]]],
  [35,10,[[143,337,-45],[147,380,-52],[117,421,-73],[57,449,-113],[-10,442,-124],[-69,410,-154],[-122,387,-168]]],
  [35,11,[[140,325,-42],[151,372,-52],[137,407,-88],[98,409,-134],[45,390,-177],[-9,358,-196],[-59,354,-197],[-113,367,-168]]],
  [26,8,[[142,324,-42],[146,366,-68],[124,389,-118],[91,371,-160],[51,339,-198],[-2,322,-207],[-41,330,-206]]],
  [26,8,[[136,332,-59],[135,357,-104],[105,342,-150],[69,309,-182],[18,292,-202],[-24,291,-201]]],
  [37,11,[[106,404,-108],[76,435,-117],[32,436,-149],[-38,410,-171],[-110,373,-168],[-140,324,-165]]],
  [41,12,[[134,370,-49],[113,427,-56],[62,460,-68],[-4,471,-73],[-67,450,-95],[-125,417,-107],[-165,377,-121]]],
  [35,10,[[132,385,-54],[105,434,-67],[63,459,-77],[-4,462,-60],[-71,443,-21],[-131,421,27]]],
];
// Tuck the ends over the brow, leaving a small window between strands.
const fringe=[
  [12,6,[[146,420,-6],[162,395,45],[174,354,63],[172,308,60],[168,282,54],[162,249,39]]],
  [10,5,[[147,424,7],[168,384,63],[162,345,89],[153,306,99],[147,264,97],[146,247,90]]],
  [11,5,[[146,409,54],[158,367,96],[143,330,122],[128,284,135],[117,229,139]]],
  [3,2,[[158,393,23],[174,361,50],[178,313,48],[163,269,31]]],
  [3,2,[[164,388,53],[171,347,75],[166,311,78],[151,267,88]]],
  [3,2,[[154,361,113],[141,318,135],[131,267,138],[126,249,132]]],
  [13,6,[[139,371,-70],[128,376,-132],[98,354,-168],[79,307,-185],[74,256,-183]]],
  [6,3,[[120,364,-140],[101,343,-172],[89,303,-180],[84,278,-168]]],
];

// These lighter, irregular ribbons trace the outside arcs. Only a few
// tips separate from the larger wave so the silhouette stays quiet at LOD.
const wisps=[
  [7,4,[[159,366,-39],[149,432,-39],[100,482,19],[45,493,61],[-24,465,122],[-65,435,154]]],
  [4,2,[[146,414,-28],[128,458,-3],[76,489,36],[34,486,74],[-2,470,115]]],
  [9,5,[[153,429,14],[136,438,106],[71,413,188],[29,395,204],[-14,399,204],[-61,405,186]]],
  [5,3,[[145,432,58],[111,423,138],[48,389,202],[22,388,213],[-21,396,213]]],
  [7,5,[[160,420,20],[149,405,99],[99,361,179],[42,343,212],[3,353,215],[-43,385,208]]],
  [7,4,[[152,387,82],[128,362,144],[82,323,201],[17,315,221],[-39,338,221]]],
  [5,3,[[149,387,67],[137,349,134],[90,298,187],[62,287,203],[24,300,216]]],
  [6,4,[[140,379,-77],[124,404,-125],[75,402,-174],[25,375,-199],[-34,359,-204]]],
  [7,4,[[136,377,-106],[117,376,-155],[85,346,-184],[46,319,-199],[5,318,-208]]],
  [5,3,[[147,338,-46],[148,378,-66],[131,413,-98],[98,410,-144],[78,398,-162]]],
  [4,3,[[81,456,-81],[35,466,-108],[-33,440,-145],[-75,409,-167],[-111,399,-175]]],
  [5,3,[[66,455,-37],[29,467,-46],[-42,472,-26],[-103,456,26],[-147,416,73]]],
];

const strays=[
  [3,2,[[154,384,-36],[156,434,-20],[117,474,20],[61,494,67],[21,482,103],[-21,475,137]]],
  [2,1,[[125,454,-8],[98,477,21],[39,499,58],[-20,485,100],[-69,440,149]]],
  [2,1,[[130,454,22],[118,469,57],[79,474,104],[19,468,142],[-17,445,163]]],
  [3,2,[[151,421,19],[142,451,74],[113,439,129],[47,422,173],[11,399,206]]],
  [3,2,[[144,415,19],[151,435,59],[138,421,112],[95,390,168],[44,387,206],[-22,411,211]]],
  [3,2,[[161,387,55],[148,378,122],[100,364,166],[71,364,202],[14,382,219],[-23,407,208]]],
  [3,2,[[139,409,90],[120,379,148],[72,349,208],[12,343,218],[-52,368,216]]],
  [3,2,[[146,369,98],[126,343,153],[89,307,193],[36,297,212],[15,302,220]]],
  [3,2,[[142,389,102],[113,340,154],[84,304,181],[49,277,198]]],
  [3,2,[[147,374,-67],[130,405,-110],[92,407,-155],[58,382,-186]]],
  [3,2,[[119,416,-88],[89,424,-139],[46,404,-184],[-9,365,-201],[-41,372,-205]]],
  [3,2,[[135,369,-107],[113,364,-152],[86,339,-188],[66,303,-195],[41,278,-186]]],
  [3,2,[[130,385,-97],[86,367,-173],[40,357,-203],[-13,347,-212]]],
  [2,1,[[96,435,-87],[60,457,-116],[10,462,-133],[-26,454,-149]]],
  [2,1,[[158,389,53],[173,354,77],[162,310,89],[148,263,102]]],
  [2,1,[[142,367,110],[143,316,122],[133,277,124],[127,244,119]]],
];

let geometry,material;
function sculpt() {
  const vertices=[],colors=[],uv=[],indices=[];
  function vertex(p,color,u,v) {
    const n=vertices.length/3;
    vertices.push(p.x,p.y,p.z);colors.push(color.r,color.g,color.b);uv.push(u,v);
    return n;
  }
  function quad(a,b,c,d) {indices.push(a,b,c,a,c,d);}
  const stride=columns+1;
  for(let j=-1;j<sections;j++) for(let i=0;i<=columns;i++) {
    const a=tau*i/columns,t=Math.max(j,0)/sections;
    const {p,part,rib,flow}=cutPoint(a,t);
    if(j<0)p.addScaledVector(normal(p),-.006);
    tone.copy(black).lerp(umber,.16+.10*rib).lerp(shortInk,.65*(1-t)).lerp(rootInk,part*.73);
    const id=vertex(p,tone,7*flow/tau,t);
    if(j>=0 && i) quad(id-stride-1,id-1,id,id-stride);
  }
  const pole=vertex(cutPoint(0,1).p,black,0,1);
  for(let i=0;i<columns;i++)indices.push(pole-stride+i,pole,pole-stride+i+1);

  // Draw the locks as closed, flattened ovals. Reuse each section's
  // boundary vertex for both faces to avoid a hard line along a tapered end.
  let seed=0;
  function lock(width,rise,points) {
    const n=++seed;
    const path=new THREE.CatmullRomCurve3(points);
    const small=width<10,fine=width<=3;
    const steps=small?11:Math.ceil(points.length*2.65),ribs=fine?4:small?6:10;
    for(let j=0;j<=steps;j++) {
      const t=j/steps,p=path.getPoint(t),tangent=path.getTangent(t);
      const side=normal(p).cross(tangent).normalize(),up=tangent.clone().cross(side);
      const taper=.001*Math.max(.004,Math.sin(Math.PI*t**.76)**.83);
      const shine=.39*Math.exp(-(((t-.39+.14*Math.sin(n))/.095)**2));
      const twist=.25*Math.sin(t*6+n)+.075*Math.sin(t*12+.92*n);
      const bend=.22*Math.sin(8*t+.8*n)+.08*Math.sin(12*t+n);
      const widthAt=width*taper;
      for(let i=0;i<ribs;i++){
        const angle=tau*i/ribs,u=Math.sin(angle),top=Math.cos(angle);
        const grain=.5+.5*Math.cos(2.75*u*Math.PI+Math.sin(t*7+.7*n));
        const spread=widthAt*(u*(.92+.14*Math.sin(10*t+n))+bend);
        const lift=rise*taper*top*(.6+.28*grain)+twist*spread-spread*spread/.35;
        const at=p.clone().addScaledVector(side,spread).addScaledVector(up,lift);
        const blade=Math.max(0,top)**1.2*(.22+.78*grain);
        tone.copy(rootInk).lerp(umber,.06+.48*blade).lerp(slate,shine*blade);
        const id=vertex(at,tone,.127*n+u*width*.010,t);
        if(j) {
          const next=i===ribs-1?id+1-ribs:id+1;
          quad(id-ribs,id,next,next-ribs);
        }
      }
    }
  }
  for(const [width,rise,controls] of [...waves,...fringe,...wisps,...strays]) {
    const points=controls.map(xyz=>v3(...xyz).multiplyScalar(.001));
    lock(width,rise,points);
  }
  // Follow the curve of the skull down to the nape. Offsetting the ends
  // breaks the hard outline of the cut without lifting it off the neck.
  for(let i=0;i<12;i++) {
    const end=1.74+.254*i, swing=.48*Math.cos(.49*i+.4);
    const low=-.006-.018*Math.sin(i*1.7)**2;
    const points=[[end-swing*1.37,.74],[end-swing*1.29,.55],[end-swing,.42],
      [end-.65*swing,.29],[end-.16*swing,.15],[end,low]].map(([a,h],k)=>{
      const p=cutPoint(a,h).p;
      return p.addScaledVector(normal(p),[0,.003,.003,.004,.004,.001][k]);
    });
    lock(35+6*Math.sin(i+.6),6,points);
  }
  // Compress only the outermost curls, keeping the undercut on the skull.
  for(let i=2;i<vertices.length;i+=3) {
    const z=vertices[i];
    vertices[i-1]-=.010*smooth(-z,0,.11)*smooth(vertices[i-1],.34,.46);
    vertices[i]=z-Math.sign(z)*Math.max(0,Math.abs(z)-.193)*.38;
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  result.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));result.setIndex(indices);
  result.computeVertexNormals();
  const normals=result.attributes.normal,first=v3(0,0,0),last=v3(0,0,0);
  const pos=result.attributes.position;
  for(let i=pole+1;i<normals.count;i++) {
    first.fromBufferAttribute(pos,i);
    const scalp=normal(first);
    last.fromBufferAttribute(normals,i);
    if(last.dot(scalp)>-.36) {
      last.lerp(scalp,.54).normalize();normals.setXYZ(i,last.x,last.y,last.z);
    }
  }
  for(let j=0;j<=sections;j++){
    const a=j*stride,b=a+columns;
    first.fromBufferAttribute(normals,a).add(last.fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,first.x,first.y,first.z);normals.setXYZ(b,first.x,first.y,first.z);
  }
  return result;
}

export function addHeroHair(parent) {
  geometry??=sculpt();
  material??=new THREE.MeshStandardMaterial({vertexColors:true,map:fibreMap(),roughness:.84});
  const hair=new THREE.Mesh(geometry,material);
  hair.name='Hero \u00b7 brushed-back dark hair';hair.castShadow=true;parent.add(hair);
}
