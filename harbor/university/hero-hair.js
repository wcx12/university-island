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
  [0,.326],[.28,.340],[.58,.328],[.84,.291],[1.02,.257],[1.19,.213],
  [1.31,.194],[1.4,.235],[1.56,.259],[1.77,.253],[1.86,.225],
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
  const low=interp(cut,Math.abs(a))[1]-.007*Math.exp(-(((a+.088)/.121)**2))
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

// A centre ridge, falling over both temples. Each entry gives the half
// width, relief and spline. Several locks bend back into the mass of hair,
// so a turn of the head reveals the next plane instead of an empty shell.
const crown=[
  [42,15,[[128,321,-19],[159,382,-21],[142,454,8],[86,489,82],[24,459,145],[-37,415,187],[-80,391,202],[-112,389,215]]],
  [41,13,[[114,338,-15],[133,418,-25],[92,468,-17],[41,482,8],[-58,467,71],[-133,421,116],[-168,362,128]]],
  [39,13,[[142,328,-13],[170,397,19],[152,444,95],[117,411,162],[62,357,203],[-9,350,218],[-54,366,236]]],
  [42,14,[[157,342,12],[166,436,43],[124,458,124],[91,423,167],[43,405,199],[-10,408,203],[-58,421,193]]],
  [36,12,[[97,397,35],[102,451,67],[57,468,125],[9,444,168],[-73,396,192],[-128,366,185]]],
  [42,14,[[118,333,-27],[154,384,-44],[136,437,-91],[81,451,-132],[12,411,-180],[-40,398,-189],[-86,416,-190]]],
  [36,11,[[137,313,-13],[178,368,-57],[154,409,-131],[108,377,-178],[53,345,-198],[8,343,-220],[-17,358,-242]]],
  [40,16,[[138,352,-26],[155,410,-68],[131,445,-110],[91,428,-163],[41,395,-193],[-31,394,-211],[-66,403,-205]]],
  [44,13,[[86,388,-22],[107,455,-49],[48,492,-71],[-23,464,-100],[-71,413,-147],[-134,363,-172],[-164,337,-177]]],
  [32,12,[[143,397,-66],[106,452,-91],[40,441,-156],[-33,397,-192],[-80,365,-201],[-134,348,-182]]],
  [40,12,[[68,410,-32],[60,469,-32],[17,487,9],[-67,473,29],[-139,437,31],[-200,381,36]]],
];
// The apron opens above the glabella. Leave a narrow highlight of
// forehead under the falling wisps, then curve their tips back inward.
const curtains=[
  [35,15,[[138,341,-17],[184,398,-3],[203,391,60],[185,351,116],[138,286,168],[96,254,196],[56,221,191]]],
  [34,14,[[150,333,-18],[177,402,20],[186,426,85],[167,384,151],[108,327,193],[52,314,222],[21,327,250]]],
  [34,11,[[140,360,46],[145,394,126],[111,358,179],[67,302,212],[59,262,213],[46,228,195]]],
  [29,11,[[131,365,96],[132,357,159],[119,319,184],[89,271,192],[80,229,178],[62,188,164]]],
  [26,10,[[155,361,87],[185,343,114],[184,302,115],[159,254,129],[123,205,161]]],
  [15,8,[[126,383,0],[175,423,38],[199,389,86],[209,342,83],[195,303,64],[180,277,37],[165,254,4]]],
  [12,5,[[168,373,18],[188,373,60],[197,333,84],[191,287,79],[166,234,51]]],
  [31,12,[[134,345,-17],[164,389,-65],[152,356,-129],[106,316,-179],[77,281,-198],[38,247,-202]]],
  [30,10,[[149,348,-20],[177,393,-65],[174,357,-125],[123,293,-145],[101,247,-159],[102,222,-151]]],
  [24,9,[[137,373,-81],[130,348,-142],[114,305,-175],[83,267,-187],[65,230,-183],[53,193,-171]]],
  [19,7,[[134,369,-18],[167,404,-42],[190,402,-91],[200,361,-116],[189,313,-106],[166,272,-79]]],
  [28,10,[[92,378,-135],[83,382,-189],[54,342,-217],[16,319,-221],[-21,318,-230],[-54,343,-245]]],
];
// Tapered breaks in the silhouette. A full lock is a cluster of a few
// blades, with contour hairs emerging just above the ridgeline.
const flourishes=[
  [7,2,[[113,355,139],[129,337,166],[114,301,189],[82,259,198],[74,222,185],[74,187,175]]],
  [4,2,[[147,376,111],[160,354,145],[169,302,149],[143,255,154],[108,215,170]]],
  [4,2,[[151,391,-129],[167,358,-149],[140,322,-164],[129,289,-173],[122,249,-176]]],
  [4,2,[[89,370,-171],[59,334,-209],[8,311,-228],[-35,322,-229],[-77,346,-232]]],
  [4,2,[[169,365,-85],[166,406,-118],[134,428,-157],[91,397,-194],[56,392,-222],[21,406,-236]]],
  [5,3,[[80,414,145],[65,427,186],[55,401,219],[34,362,241],[5,347,259],[-32,366,269]]],
  [4,2,[[98,372,144],[83,354,204],[64,325,221],[46,270,229],[27,248,221]]],
  [4,2,[[162,397,45],[160,414,99],[135,404,156],[107,389,185],[69,389,221],[52,395,236]]],
  [8,4,[[91,393,-135],[62,381,-188],[39,357,-222],[-24,354,-243],[-75,364,-231]]],
  [7,3,[[109,390,108],[105,448,118],[87,465,167],[58,438,223],[42,410,246],[21,394,264]]],
  [10,4,[[41,398,175],[26,378,218],[3,355,248],[-19,359,263],[-39,383,273]]],
  [12,4,[[41,337,185],[24,309,221],[6,279,236],[-22,259,217],[-37,242,202]]],
  [6,3,[[136,337,145],[128,291,192],[97,254,210],[92,230,208],[102,211,190]]],
  [12,5,[[145,400,-91],[110,397,-159],[58,353,-220],[36,355,-252],[24,372,-268]]],
  [8,3,[[67,392,-170],[19,394,-208],[-16,384,-241],[-47,363,-237],[-63,331,-229]]],
  [7,3,[[123,336,-151],[91,281,-178],[56,237,-194],[47,186,-181]]],
  [5,2,[[136,416,-72],[126,456,-103],[118,458,-157],[86,422,-200],[74,406,-248]]],
  [15,5,[[120,397,-31],[125,463,12],[74,506,65],[37,501,119],[4,464,162],[-43,435,182]]],
  [11,4,[[108,439,-6],[86,485,-17],[54,511,-60],[37,506,-103],[22,478,-126]]],
  [3,2,[[64,453,52],[68,484,93],[65,493,137],[47,472,165],[8,442,175]]],
  [9,4,[[142,375,-47],[164,370,-13],[178,347,19],[174,313,25],[165,291,12]]],
  [6,2,[[144,358,32],[173,359,4],[178,331,-7],[170,305,-29],[158,290,-54]]],
  [4,2,[[162,358,-51],[173,350,-36],[176,333,-31],[167,311,-35],[163,299,-48]]],
  [4,2,[[156,365,24],[174,348,42],[181,326,48],[178,305,38],[170,285,17]]],
  [5,3,[[172,351,62],[191,339,38],[189,312,24],[178,292,-3],[176,272,-10]]],
  [3,2,[[190,349,-74],[191,327,-96],[179,301,-90],[166,285,-70],[160,259,-48]]],
  [4,2,[[109,406,-13],[114,471,26],[85,505,94],[58,485,157],[33,443,190],[20,419,221]]],
  [4,2,[[115,394,32],[138,470,99],[119,469,147],[88,425,192],[42,402,222]]],
  [4,2,[[129,405,27],[87,472,-8],[39,495,-42],[-7,521,-79],[-38,515,-110],[-54,501,-129]]],
  [4,2,[[73,439,-63],[75,506,-67],[47,523,-39],[41,526,21],[33,498,63]]],
  [4,2,[[52,434,101],[14,493,73],[-26,493,36],[-73,473,12]]],
  [9,3,[[88,426,-109],[23,457,-153],[-46,430,-186],[-72,414,-201],[-111,428,-204]]],
  [13,5,[[121,396,-24],[140,458,12],[97,497,93],[44,477,158],[3,455,187],[-55,457,216]]],
  [8,3,[[113,411,34],[129,469,26],[76,504,3],[4,496,-28],[-37,485,-59]]],
  [10,4,[[60,463,-4],[26,502,-45],[-18,510,-63],[-44,507,-76],[-68,488,-99]]],
  [9,4,[[117,380,-27],[141,453,-83],[112,466,-135],[72,434,-185],[19,412,-210],[-37,419,-229]]],
  [13,5,[[98,404,150],[81,401,184],[63,367,218],[46,318,235],[29,275,234],[23,240,209]]],
  [8,3,[[75,344,192],[31,314,224],[8,298,233],[-12,302,229],[-48,330,238]]],
  [7,3,[[159,337,146],[139,301,181],[124,259,198],[123,209,180],[116,184,173]]],
  [6,3,[[157,372,46],[209,369,92],[211,335,101],[197,300,89],[177,265,54],[168,227,33]]],
  [3,2,[[182,390,60],[216,345,65],[201,301,42],[192,281,-6],[175,262,-22]]],
  [4,2,[[186,347,89],[200,325,98],[189,279,105],[155,228,132],[132,196,120]]],
  [4,2,[[173,373,-101],[196,341,-113],[184,293,-118],[164,259,-100]]],
  [5,2,[[196,380,78],[214,344,73],[201,299,48],[184,268,14],[170,256,-10]]],
  [8,3,[[169,345,122],[178,315,152],[168,269,155],[147,242,151],[130,218,134]]],
  [8,3,[[160,349,-105],[186,328,-113],[180,307,-127],[162,282,-140],[140,223,-130]]],
  [8,4,[[137,354,-153],[136,332,-179],[111,280,-204],[66,255,-215],[27,263,-225]]],
  [8,3,[[141,383,-128],[112,371,-178],[86,337,-216],[42,308,-226],[12,287,-214]]],
  [9,4,[[110,404,-102],[111,451,-142],[83,431,-179],[66,387,-198],[38,379,-231],[18,392,-245]]],
];

const temples=[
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
const ink = new THREE.Color('#07080b'), velvet = new THREE.Color('#17151c');
const body = new THREE.Color('#211e27'), glint = new THREE.Color('#77799a');
function grain() {
  const w=256,h=64,data=new Uint8Array(w*h*4);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const a=tau*i/w,b=tau*j/h;
    const value=.79+.055*Math.sin(7*a+.6*Math.cos(b))
      +.16*Math.sin(17*a+Math.sin(a*5+b))
      +.067*Math.cos(39*a+Math.sin(8*a-b))
      +.09*Math.sin(73*a+1.5*Math.cos(2*a+b));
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
    const steps=points.length<=4?7:thin?14:Math.ceil(points.length*2.36),ribs=fine?4:thin?6:8;
    for(let j=0;j<=steps;j++) {
      const t=j/steps,p=path.getPoint(t),tangent=path.getTangent(t);
      const side=normal(p).cross(tangent).normalize(),up=tangent.clone().cross(side);
      const taper=.001*Math.max(.001,Math.sin(Math.PI*t**.73)**1.17);
      const twist=.3*Math.sin(6*t+n)+.075*Math.sin(9*t+.5*n);
      const peak=.42+.093*Math.sin(n*2.9);
      const fade=smoothstep(p.y,.16,.44);
      for (let i=0;i<ribs;i++) {
        const alpha=tau*i/ribs,u=Math.sin(alpha),top=Math.cos(alpha);
        const spread=width*taper*u;
        const lift=rise*taper*(top>0 ? 1-.91*Math.abs(u)**1.28:top*1.28)
          +twist*spread-spread*spread/.39;
        const pos=p.clone().addScaledVector(side,spread).addScaledVector(up,lift);
        const shine=Math.exp(-(((t-peak+.082*u)/.098)**2));
        const ridge=Math.max(0,top)*(1-.36*Math.sin(4*u+n));
        tone.copy(ink).lerp(velvet,.4+.2*fade).lerp(body,.58*ridge)
          .lerp(glint,.55*fade*shine*ridge);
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
  for(const [width,rise,coords] of [...crown,...curtains,...occiput,...temples,...flourishes]){
    const points=coords.map(xyz=>V(...xyz).multiplyScalar(.001));
    lock(width,rise,points);
    if(width<18 || points.at(-1).x<0 || Math.abs(points.at(-1).z)>.16)continue;
    const phase=index*.86;
    // Slender wisps echo one edge, then turn away from the main curl.
    const wisp=points.map((p,i)=>{
      const t=i/(points.length-1),h=Math.sin(t*Math.PI);
      const d=points[Math.min(i+1,points.length-1)].clone()
        .sub(points[Math.max(0,i-1)]).normalize();
      const across=normal(p).cross(d).normalize();
      return p.clone().addScaledVector(normal(p),.007*h+.003*t)
        .addScaledVector(across,.026*h*Math.sin(4*t+phase)-.012*t);
    });
    lock(2.4,1.5,wisp);
  }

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
    const start=.046*i-.068;
    const delta=.14*Math.sign(i)*(.91+.22*Math.sin(4*i));
    const points=[-.048-.031*Math.cos(i*1.3),.015,.092,.18].map((t,k)=>{
      const p=cap(start+delta*.3*k,t);
      return p.addScaledVector(normal(p),[0,.001,.003,-.003][k]);
    });
    lock(5.5,2.4,points.reverse());
  }

  // Break the temple silhouette above each ear. The sweep stays
  // clear of both brow arches when the sitter turns toward the lens.
  for(let i=0;i<vertices.length;i+=3) {
    const x=vertices[i],y=vertices[i+1],z=vertices[i+2];
    const lip=smoothstep(x,.06,.149)*(1-smoothstep(y,.33,.422))*smoothstep(y,.215,.279);
    vertices[i+1]+=.011*lip;
    // The short nape tapers tightly into the neck rather than floating
    // beyond the skin, even on a side-on bicycle shot.
    vertices[i]+=Math.max(0,-x-.15)*.52*(1-smoothstep(y,.13,.265));
    vertices[i]+=Math.max(0,-x-.097)*.6*(1-smoothstep(y,.052,.127));
    const wing=Math.max(0,Math.abs(z)-.214);
    vertices[i+2]-=Math.sign(z)*wing*.22;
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
  material??=new THREE.MeshStandardMaterial({vertexColors:true,map:grain(),roughness:.94,metalness:.24});
  const hair=new THREE.Mesh(geometry,material);
  hair.name='Hero · windswept ink hair';
  hair.castShadow=true;
  parent.add(hair);
}
