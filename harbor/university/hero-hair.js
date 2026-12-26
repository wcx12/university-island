import * as THREE from 'three';

// All coordinates are measured on the portrait sculpt, +X forward, +Z
// towards the sitter’s right. Design points use thousandths of a head unit.
const skull=[
  [.050,.157,-.099,.124],[.080,.156,-.130,.144],[.106,.156,-.151,.153],
  [.145,.154,-.171,.165],[.18,.156,-.185,.176],[.225,.145,-.199,.183],
  [.270,.157,-.205,.188],[.32,.151,-.198,.187],[.365,.126,-.178,.167],
  [.403,.086,-.150,.130],[.43,.040,-.108,.076],[.441,-.032,-.046,.016],
  [.445,-.040,-.040,0],
];
const cut=[
  [0,.339],[.28,.341],[.58,.329],[.84,.292],[1.02,.251],[1.19,.206],
  [1.31,.179],[1.4,.235],[1.56,.257],[1.77,.253],[1.86,.225],
  [1.98,.179],[2.22,.126],[2.68,.080],[Math.PI,.064],
];
const {lerp,smoothstep,clamp}=THREE.MathUtils;
const tau=2*Math.PI;
const V=(...args)=>new THREE.Vector3(...args);
function interp(rows,y) {
  let i=1;
  while(i<rows.length-1 && y>rows[i][0]) i++;
  const a=rows[i-1],b=rows[i],t=clamp((y-a[0])/(b[0]-a[0]),0,1);
  return a.map((value,n)=>lerp(value,b[n],t));
}
function normal({x,y,z}) {
  return V(x+.025,(y-.266)*.87,z*1.08).normalize();
}
function cap(angle,t) {
  const a=Math.atan2(Math.sin(angle),Math.cos(angle));
  const low=interp(cut,Math.abs(a))[1]-.005*Math.exp(-(((a+.215)/.158)**2))
    +.002*Math.sin(39*angle)+.002*Math.sin(17*angle);
  const h=t<0 ? low+t*.17 : lerp(low,.445,Math.sin(t*Math.PI*.5));
  const [,x,back,z]=interp(skull,h);
  const s=Math.sin(a),c=Math.cos(a),front=c<0 ? c : (1-Math.abs(s)**2.34)**(1/2.34);
  const p=V((back+x+(x-back)*front)/2,h,z*s);
  const volume=Math.sin(Math.PI*Math.sqrt(t<0?0:t));
  const rib=Math.cos(15*angle+.82*Math.sin(6*angle+4*t));
  const lift=lerp(.025,.036,smoothstep(c,-.85,.96));
  return p.addScaledVector(normal(p),.004+volume*(lift+.003*rib)+.023*t*t);
}

// The deep part sweeps towards the far eye, with much shorter
// layers brushed back on the opposite side and behind the ear.
const forelock=[
  [28,11,[[145,336,-44],[172,364,-46],[191,376,-15],[192,326,45],[171,274,104],[135,205,142],[95,133,142]]],
  [17,7.1,[[146,336,-45],[174,370,-35],[185,371,10],[197,319,44],[192,265,50],[179,225,36],[171,201,6]]],
  [9.2,4.1,[[148,336,-44],[175,373,-41],[194,388,-16],[209,358,10],[202,295,25],[192,255,6],[181,235,-21]]],
  [3.9,1.7,[[155,336,-49],[179,372,-43],[196,381,-23],[207,346,3],[199,308,10],[194,281,-1],[184,259,-24]]],
  [2.8,1.1,[[186,379,-24],[201,348,13],[209,298,26],[202,251,27],[186,223,11],[172,202,-11]]],
  [2.1,1.1,[[192,358,36],[187,265,52],[177,222,47],[168,202,25]]],
  [12.6,4.4,[[178,365,17],[201,327,45],[192,290,89],[156,233,129],[149,190,128],[147,166,101]]],
  [3.8,1.5,[[175,358,42],[184,279,99],[177,230,103],[155,184,97]]],
  [6.7,2.7,[[148,335,-50],[170,361,-98],[182,364,-139],[178,335,-155],[169,298,-141],[168,266,-121],[163,253,-87]]],
  [5,1.9,[[148,342,-54],[173,370,-113],[182,358,-149],[175,320,-160],[168,269,-141],[165,239,-104],[158,223,-66]]],
  [2.1,1.1,[[167,323,-151],[166,289,-149],[153,235,-133],[143,210,-127]]],
  [8.2,3.6,[[151,354,-87],[167,353,-141],[163,316,-160],[144,263,-166],[125,213,-151],[118,185,-128],[128,173,-119]]],
  [2.3,1.2,[[169,348,-153],[160,280,-163],[148,242,-163],[132,200,-152],[124,179,-129]]],
];
const sweep=[
  [45.5,18,[[135,341,-41],[157,405,-50],[147,436,18],[115,418,109],[95,372,184],[66,337,250],[38,316,286]]],
  [34.3,16,[[137,342,-45],[184,402,-37],[184,409,26],[155,368,121],[125,316,191],[97,294,252],[69,320,292]]],
  [31,15,[[157,337,-49],[178,397,-35],[181,392,17],[167,334,93],[138,289,205],[119,251,258],[90,232,239]]],
  [28,16,[[146,336,-43],[188,390,-24],[205,374,21],[178,302,106],[157,236,143],[122,180,145],[101,159,137]]],
  [29.8,14,[[152,336,-45],[165,373,-25],[183,376,14],[191,323,84],[157,262,148],[116,199,178],[72,150,185]]],
  [24.5,11,[[168,369,27],[193,334,83],[167,297,140],[124,244,198],[87,191,221],[69,166,216]]],
  [24.5,12,[[165,359,53],[164,340,123],[114,311,208],[80,267,241],[59,225,235]]],
  [21,9,[[150,368,100],[150,314,157],[94,271,223],[66,221,251],[40,185,249]]],
  [14,6,[[142,338,-32],[184,377,-62],[193,413,-37],[200,405,21],[160,345,137],[116,343,216],[73,359,249]]],
  [7.9,4,[[163,397,-31],[201,387,8],[205,324,73],[196,289,133],[150,288,193],[113,300,224]]],
  [13.1,6,[[157,384,-48],[170,418,-31],[155,423,74],[104,402,187],[89,387,242],[54,398,276],[30,414,277]]],
  [14,7,[[158,423,-34],[166,437,38],[157,417,110],[139,394,172],[97,425,227]]],
  [10.5,6,[[155,409,-27],[183,439,12],[178,419,100],[123,377,225],[86,340,264],[50,316,275]]],
  [6.1,3,[[157,413,-33],[174,443,-2],[169,462,59],[141,451,144],[101,408,194]]],
  [4.4,2,[[173,412,16],[179,410,97],[147,387,178],[99,336,236],[67,282,252]]],
  [4.4,2,[[134,377,142],[131,289,222],[115,254,260],[103,235,258],[97,234,236]]],
  [6.1,3,[[146,374,127],[137,286,186],[113,239,217],[108,191,220],[91,168,212]]],
];
const wing=[
  [35,10.5,[[141,335,-47],[160,387,-129],[109,392,-210],[68,344,-245],[13,305,-274],[-27,332,-292]]],
  [36,9,[[149,335,-51],[164,371,-125],[152,355,-202],[91,312,-250],[10,280,-266],[-31,208,-226]]],
  [26.9,10.5,[[147,336,-47],[169,365,-106],[156,349,-180],[110,284,-225],[58,262,-268],[14,282,-282]]],
  [25,9,[[146,337,-40],[171,356,-117],[167,323,-169],[110,266,-200],[56,230,-225],[30,238,-237]]],
  [13.3,6.8,[[145,341,-98],[146,317,-166],[117,264,-179],[78,215,-210],[32,195,-210]]],
  [14,7.5,[[141,318,-125],[126,268,-155],[95,211,-170],[70,166,-156],[55,134,-142]]],
  [11.4,5.3,[[131,314,-151],[114,263,-197],[86,208,-204],[51,185,-212]]],
  [4.7,2.3,[[111,306,-164],[91,207,-167],[71,163,-161],[63,130,-139]]],
  [7.1,3,[[154,357,-82],[177,370,-132],[170,342,-198],[132,299,-235],[61,282,-259],[19,305,-268]]],
  [9.5,3,[[158,357,-83],[176,362,-121],[181,342,-179],[136,285,-208],[92,252,-251],[54,269,-275]]],
  [10.3,3.8,[[141,392,-104],[145,404,-188],[114,380,-253],[51,330,-277],[5,306,-282],[-34,334,-288]]],
  [4,1.5,[[136,402,-156],[132,409,-240],[85,375,-268],[56,329,-276]]],
  [9,3,[[135,346,-169],[111,313,-222],[58,279,-256],[14,240,-257],[-3,201,-237]]],
  [7,3,[[170,364,-114],[188,351,-170],[158,325,-210],[98,292,-231],[63,291,-274],[41,306,-289]]],
  [6,2.5,[[175,340,-198],[124,306,-241],[94,265,-289],[67,256,-307],[44,259,-317],[12,279,-323]]],
  [5,2,[[148,367,-191],[135,331,-258],[101,318,-286],[69,280,-302],[46,249,-302],[20,221,-276]]],
];
const crest=[
  [45,19,[[142,343,-41],[154,405,-74],[117,468,-21],[71,478,76],[46,429,180],[10,371,231],[-47,355,265]]],
  [40,17,[[143,337,-38],[151,399,-91],[111,459,-71],[58,487,26],[25,468,139],[-33,421,205]]],
  [32,13,[[145,336,-43],[157,389,-104],[110,445,-131],[60,481,-106],[26,497,-66],[-4,494,12]]],
  [32,12,[[135,336,-41],[157,402,-115],[136,422,-173],[71,385,-208],[3,329,-223],[-69,265,-207]]],
  [19,7,[[153,341,-56],[187,403,-112],[163,458,-91],[140,501,-2],[90,500,83],[50,463,153]]],
  [8,3,[[152,358,-55],[194,416,-87],[188,449,-54],[184,465,-3],[181,454,51],[172,416,92],[166,383,80]]],
  [5,2,[[155,365,-55],[184,417,-105],[153,482,-73],[118,522,-6],[92,523,65],[62,473,138]]],
  [9,3,[[147,362,-72],[154,425,-140],[139,459,-156],[123,488,-149],[93,505,-118],[78,509,-78],[50,500,-30]]],
  [4,2,[[141,391,-114],[128,452,-163],[110,456,-201],[78,418,-224],[45,361,-219]]],
  [24,8,[[148,361,-58],[156,416,-138],[120,447,-166],[96,438,-202],[60,410,-221],[35,361,-213]]],
  [20,7,[[146,356,-55],[157,446,-93],[121,486,-55],[89,502,27],[59,474,100]]],
  [3,2,[[163,366,-77],[187,421,-122],[164,468,-115],[144,499,-64],[105,508,22],[77,485,105]]],
  [4,2,[[156,442,-68],[147,483,-138],[125,483,-156],[88,456,-158],[62,415,-124]]],
];

const temples=[
  [31,9,[[125,376,-159],[104,314,-212],[56,272,-263],[8,249,-256],[-20,231,-237],[-56,218,-204]]],
  [18,6,[[104,300,-212],[54,274,-252],[24,245,-255],[5,231,-248],[8,210,-229]]],
  [6,3,[[172,382,-156],[144,363,-221],[93,343,-256],[44,314,-280],[12,313,-307],[-13,331,-320]]],
  [7,3,[[151,303,-144],[134,247,-165],[107,215,-172],[75,175,-165],[54,146,-161]]],
  [26,11,[[125,396,123],[116,377,187],[85,332,220],[25,319,242],[-55,341,238],[-103,339,225],[-136,292,211]]],
  [32,12,[[86,418,111],[68,406,182],[22,374,220],[-46,383,235],[-109,398,224],[-158,366,196]]],
  [23,10,[[64,391,181],[25,332,209],[-8,307,229],[-57,292,224],[-106,248,210],[-106,199,191]]],
  [10,4,[[78,389,181],[13,363,228],[-36,363,237],[-115,375,217],[-176,338,186]]],
  [14,6,[[-13,362,213],[-81,372,232],[-126,357,217],[-155,309,199],[-153,265,206]]],
  [8,3,[[54,341,220],[5,329,249],[-59,350,252],[-92,352,236],[-139,331,216]]],
  [7,4,[[28,385,201],[-27,386,229],[-93,422,213],[-146,387,188],[-185,359,167]]],
  [8,3,[[-39,302,192],[-87,268,220],[-97,209,200],[-95,165,177]]],
  [26,10,[[132,353,-101],[106,324,-170],[66,283,-201],[13,273,-217],[-62,295,-219],[-133,292,-183]]],
  [32,10,[[102,411,-117],[89,389,-180],[52,349,-217],[-24,352,-236],[-77,385,-215],[-143,367,-188]]],
  [14,6,[[43,411,-157],[-37,379,-222],[-110,390,-216],[-147,355,-192],[-177,326,-179]]],
  [8,3,[[61,355,-175],[-8,307,-238],[-78,325,-232],[-134,298,-203],[-163,253,-193]]],
  [29,9,[[88,339,-155],[41,339,-210],[-2,301,-231],[-60,281,-220],[-106,239,-205]]],
];

// Locks visible in the follow view. Stagger their ends both laterally
// and vertically so that no single seam bisects the nape.
const occiput=[
  [31,9,[[-42,446,31],[-143,440,23],[-196,423,-19],[-211,359,-78],[-222,307,-135],[-197,247,-163]]],
  [38,11,[[-92,429,16],[-170,427,31],[-212,386,60],[-232,329,68],[-252,288,53],[-250,252,39]]],
  [35,10,[[-94,429,-21],[-191,427,-46],[-226,374,-38],[-253,317,-48],[-251,261,-76],[-209,204,-103]]],
  [42,9,[[-164,406,-10],[-214,374,-10],[-244,325,12],[-256,291,24],[-259,253,16],[-249,218,-21],[-224,178,-49]]],
  [37,8,[[-153,399,105],[-208,369,99],[-230,326,112],[-241,272,116],[-233,218,106],[-201,183,82]]],
  [29,9,[[-167,386,-116],[-215,363,-133],[-254,290,-120],[-252,250,-87],[-247,204,-36],[-219,166,-22]]],
  [14,4,[[-121,434,18],[-190,416,-23],[-213,376,-73],[-208,340,-145],[-199,305,-179]]],
  [10,5,[[-188,374,46],[-227,362,81],[-244,309,75],[-254,261,42],[-262,235,11]]],
  [10,3,[[-225,322,49],[-251,293,82],[-258,257,82],[-251,230,58]]],
];

// A narrow value gradient across each blade separates overlapping locks.
// The hair colour has a controlled indigo sheen at the turn of the wave.
const ink = new THREE.Color('#181417'), velvet = new THREE.Color('#2c2426');
const body = new THREE.Color('#51403e'), glint = new THREE.Color('#838cc0');
function grain() {
  const w=256,h=64,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const a=tau*i/w,b=tau*j/h;
    const value=.86+.085*Math.sin(7*a+.6*Math.cos(b))
      +.105*Math.sin(17*a+Math.sin(a*5+b))
      +.029*Math.cos(39*a+Math.sin(8*a-b))
      +.016*Math.sin(73*a+1.5*Math.cos(2*a+b));
    const k=4*(i+w*j);
    data[k]=data[k+1]=data[k+2]=Math.min(255,Math.floor(value*255));
    data[k+3]=255;
  }
  const texture=new THREE.DataTexture(data,w,h);
  texture.generateMipmaps=true; texture.needsUpdate=true;
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.magFilter=THREE.LinearFilter;texture.minFilter=THREE.LinearMipmapLinearFilter;
  return texture;
}

function sculpt() {
  const vertices=[],colors=[],uv=[],indices=[];
  const tone=new THREE.Color();
  function vertex(p,color,u,v) {
    const n=vertices.length/3;
    vertices.push(p.x,p.y,p.z);
    colors.push(color.r,color.g,color.b);uv.push(u,v);
    return n;
  }
  function quad(a,b,c,d) {indices.push(a,b,c,a,c,d);}
  const sections=18,columns=108,stride=columns+1;
  for(let j=-1;j<sections;j++) for(let i=0;i<=columns;i++){
    const a=tau*i/columns,t=Math.max(0,j)/sections,p=cap(a,t);
    if(j<0)p.addScaledVector(normal(p),-.007);
    tone.copy(ink).lerp(velvet,.37+.18*Math.sin(17*a+4*t));
    const id=vertex(p,tone,7*i/columns,t);
    if (j>=0 && i) quad(id-stride-1,id-1,id,id-stride);
  }
  const pole=vertex(cap(0,1),ink,0,1);
  for(let i=0;i<columns;i++) indices.push(pole-stride+i,pole,pole-stride+i+1);

  // A flattened, folded blade rather than a cylindrical tube. All the
  // curls share a material, buffer and draw call, including the fine tips.
  let index=0;
  function lock(width,rise,points) {
    const path=new THREE.CatmullRomCurve3(points);
    const n=++index, fine=width<=4.5, thin=width<=13;
    const steps=points.length<=4 ? 8 : thin ? 16 : Math.ceil(points.length*3.15);
    const ribs=fine ? 4 : thin ? 6 : 10;
    for(let j=0;j<=steps;j++) {
      const t=j/steps,p=path.getPoint(t),tangent=path.getTangent(t);
      const side=normal(p).cross(tangent).normalize(),up=tangent.clone().cross(side);
      const taper=.001*Math.max(.001,Math.sin(Math.PI*t**.70)**1.52);
      const twist=.12*Math.sin(6*t+n)+.035*Math.sin(9*t+.5*n);
      const peak=.41+.041*Math.sin(n*2.9);
      const fade=smoothstep(p.y,.16,.44);
      for (let i=0;i<ribs;i++) {
        const alpha=tau*i/ribs,u=Math.sin(alpha),top=Math.cos(alpha);
        const spread=width*taper*u;
        const lift=rise*taper*(top>0 ? 1-.91*Math.abs(u)**1.28:top*1.28)
          +twist*spread-spread*spread/.39;
        const pos=p.clone().addScaledVector(side,spread).addScaledVector(up,lift);
        const shine=Math.exp(-(((t-peak+.054*u)/.132)**2));
        const ridge=Math.max(0,top)**3*(1-.41*Math.sin(4*u+n));
        tone.copy(ink).lerp(velvet,.4+.2*fade).lerp(body,.63*ridge)
          .lerp(glint,Math.min(.94,(.68+.22*Math.sin(n*5.2))*fade*shine*ridge));
        const id=vertex(pos,tone,.117*n+u*width*.011,t);
        if(j) {
          const next=i===ribs-1?id+1-ribs:id+1;
          quad(id-ribs,id,next,next-ribs);
        }
      }
    }
  }

  // A spiral from the crown follows the occiput, breaking up into shorter
  // staggered curls below the ears. The tips overlap the neck.
  for(let i=0;i<=17;i++) {
    const end=1.7+.17*i, side=i<8?-1:1;
    const swing=.32*Math.sin(.82*i+.7)+.28*side;
    const low=-.042-.063*Math.sin(i*1.7)**2;
    const points=[.83,.58,.39,.22,.078,low].map((t,k)=>{
      const a=end+swing*[1.9,1.7,1.34,.75,.23,0][k];
      const p=cap(a,t);
      const offset=[-.006,.009,.014,.006,.002,.001][k];
      return p.addScaledVector(normal(p),offset);
    });
    lock(35+7*Math.sin(i),8,points);
  }
  for(let i=0;i<=14;i++) {
    const end=1.44+.24*i,side=i<7?-1:1;
    const swing=.36*Math.sin(i+.2)+.37*side;
    const low=.17+.108*Math.cos(i*1.9)**2;
    const points=[.89,.72,.53,.32,low+.04,low].map((t,k)=>{
      const a=end+swing*[1.46,1.36,1.15,.62,.12,0][k];
      const p=cap(a,t);
      return p.addScaledVector(normal(p),[-.011,.007,.017,.019,.01,-.002][k]);
    });
    lock(38+6*Math.sin(i),10,points);
  }
  for(const [width,rise,coords] of [...crest,...sweep,...forelock,...wing,...occiput,...temples]){
    const points=coords.map(xyz=>V(...xyz).multiplyScalar(.001));
    lock(width,rise,points);
    if(width<14)continue;
    const phase=index*.86;
    // Slender wisps echo one edge, then turn away from the main curl.
    const wisp=points.map((p,i)=>{
      const t=i/(points.length-1),h=Math.sin(t*Math.PI);
      const d=points[Math.min(i+1,points.length-1)].clone()
        .sub(points[Math.max(0,i-1)]).normalize();
      const across=normal(p).cross(d).normalize();
      return p.clone().addScaledVector(normal(p),.016*h+.003*t)
        .addScaledVector(across,.023*h*Math.sin(4*t+phase)-.009*t);
    });
    lock(2.4,1.3,wisp);
  }

  // Layer below the swept temple, visible from directly in front.
  lock(32,11,[V(.141,.347,-.152),V(.104,.315,-.215),V(.064,.281,-.247),
    V(.016,.245,-.239),V(-.027,.228,-.223),V(-.054,.214,-.197)]);

  // Let fine flyaways cross a brow, then fall back towards the temple.
  for (const [width,coords] of [
    [3.7,[[189,357,42],[200,303,58],[192,262,64],[182,232,58],[164,209,44]]],
    [2.1,[[184,346,46],[201,301,53],[194,266,61],[180,228,73],[163,196,72]]],
    [2.6,[[195,355,18],[212,291,37],[205,252,23],[186,217,-4]]],
    [2.8,[[177,355,-138],[176,315,-144],[174,275,-141],[167,246,-122],[159,231,-96],[151,219,-82]]],
    [2.4,[[166,325,-155],[159,266,-153],[148,226,-144],[130,201,-139]]],
    [1.7,[[174,301,-135],[168,258,-123],[160,235,-117],[152,214,-109]]],
  ]) lock(width,1.4,coords.map(xyz=>V(...xyz).multiplyScalar(.001)));

  // The overlapping crop wraps the nape even when the head tilts down.
  for(let i=0;i<14;i++) {
    const a=-1.12+i*.172, z=Math.sin(a), x=Math.cos(a);
    const end=.067+.047*z*z-.012*Math.cos(9*a+.75);
    const points=[
      V(-.20*x,.257,.197*z),V(-.224*x,.183,.185*z),
      V(-.19*x,.145,.159*z),V(-.164*x,.109,.147*z),
      V(-.108*x,end+.006,.12*z+.009*Math.sin(i)),
    ];
    lock(25,6,points);
  }

  // Short tapered roots lift towards the part. Their darker intervals
  // feather the join to the forehead and stop the cap reading as one edge.
  for(let i=-12;i<=12;i++) {
    const start=.033*i-.215;
    const delta=.14*Math.sign(i)*(.91+.22*Math.sin(4*i));
    const points=[-.024-.018*Math.cos(i*1.3),.015,.092,.18].map((t,k)=>{
      const p=cap(start+delta*.3*k,t);
      return p.addScaledVector(normal(p),[.002,.004,.003,-.003][k]);
    });
    lock(3.2,1.8,points.reverse());
  }

  // Fit the silhouette to the temple and the nape in side view.
  for(let i=0;i<vertices.length;i+=3) {
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
    // The short nape tapers tightly into the neck rather than floating
    // beyond the skin, even on a side-on bicycle shot.
    vertices[i]+=Math.max(0,-x-.15)*.52*(1-smoothstep(y,.13,.265));
    vertices[i]+=Math.max(0,-x-.097)*.6*(1-smoothstep(y,.052,.127));
    const wing=Math.max(0,Math.abs(z)-.214);
    vertices[i+2]-=Math.sign(z)*wing*.094;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  const normals=geometry.attributes.normal,p=V(),n=V();
  for(let i=pole+1;i<normals.count;i++) {
    p.fromBufferAttribute(geometry.attributes.position,i);
    const radial=normal(p);
    n.fromBufferAttribute(normals,i);
    if(n.dot(radial)>-.33) {
      n.lerp(radial,.74).normalize();
      normals.setXYZ(i,n.x,n.y,n.z);
    }
  }
  return geometry;
}

let geometry,material;
export function addHeroHair(parent) {
  geometry??=sculpt();
  material??=new THREE.MeshLambertMaterial({vertexColors:true,map:grain(),emissive:0x110f11});
  material.onBeforeCompile=shader=>{
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      #if NUM_DIR_LIGHTS > 0
        float facing=abs(dot(normal,isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition)));
        outgoingLight+=.19*directionalLights[0].color*max(0.,dot(normal,directionalLights[0].direction))*(1.-smoothstep(.05,.46,facing));
      #endif
      #include <opaque_fragment>`);
  };
  const hair=new THREE.Mesh(geometry,material);
  hair.name='Hero · windswept ink hair';
  hair.castShadow=true;
  parent.add(hair);
}
