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
  [0,.341],[.34,.337],[.66,.325],[.90,.307],[1.04,.287],[1.17,.259],
  [1.28,.228],[1.36,.249],[1.50,.266],[1.74,.263],[1.92,.235],
  [2.16,.205],[2.46,.171],[2.75,.157],[Math.PI,.147],
];
const mix=THREE.MathUtils.lerp, smooth=THREE.MathUtils.smoothstep;
const tau=Math.PI*2;
const v3=(x,y,z)=>new THREE.Vector3(x,y,z);
const rootInk=new THREE.Color('#14171e'),shortInk=new THREE.Color('#252831');
const black=new THREE.Color('#25242a'), umber=new THREE.Color('#4c3f3b');
const slate=new THREE.Color('#7b6961');
const tone=new THREE.Color();
const sections=24,columns=128;

function edge(angle) {
  const m=Math.abs(angle);
  let i=1;
  while(i<perimeter.length-1 && m>perimeter[i][0]) i++;
  const [a,low]=perimeter[i-1],[b,high]=perimeter[i];
  // The high corner of the hairline is on the parted side.
  const part=.024*Math.exp(-(((angle+.52)/.36)**2));
  const dipped=.012*Math.exp(-(((angle-.59)/.32)**2));
  const broken=.0019*Math.sin(27*angle+.4)+.0012*Math.sin(57*angle);
  return mix(low,high,(m-a)/(b-a))+part-dipped+broken;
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
  const height=Math.max(0,t), roll=Math.sin(Math.PI*height);
  const top=height*height;
  const forelock=Math.exp(-(((p.x-.089)/.145)**2)-(((p.z-.049)/.15)**2));
  const short=smooth(Math.abs(a),.95,1.72)*(1-smooth(height,.09,.38));
  // As the swept top grows out it bends sideways and lifts from the roots.
  // The short back and sides keep their volume very close to the skull.
  const partZ=-.067+.031*smooth(p.x,-.14,.13);
  const part=Math.exp(-(((p.z-partZ)/.014)**2))*smooth(p.y,.34,.416)*smooth(p.x,-.145,-.085);
  const flow=a+height*(.85+.55*Math.cos(a));
  const rib=Math.cos(17*flow+.68*Math.sin(4*flow+.3));
  p.addScaledVector(normal(p),.0015+.016*roll+.022*top+.039*forelock*roll
    +.0028*rib*roll-.0065*part);
  p.x+=.013*roll*forelock;
  p.z+=.020*roll*forelock-.028*top;
  p.x+=.007*roll*forelock;
  return {p,short,part,rib};
}
function fibreMap() {
  const w=192,h=128,data=new Uint8Array(w*h*4);
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=x/w,v=y/h;
    const phase=tau*(u+.008*Math.sin(tau*v)+.005*Math.sin(tau*(v+u)));
    const light=.91+.037*Math.sin(19*phase+Math.sin(3*phase+.7))+
      .030*Math.cos(43*phase+Math.sin(2*phase-v))+
      .020*Math.sin(71*phase+Math.cos(7*phase+v));
    const i=4*(x+w*y);
    data[i]=252*light;data[i+1]=250*light;data[i+2]=249*light;data[i+3]=255;
  }
  const map=new THREE.DataTexture(data,w,h);
  map.wrapS=THREE.RepeatWrapping;map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return map;
}

// Centre lines on the scalp from part to ends. The broad overlapping ribbons
// curl *across* the forehead; a small broken edge falls by just one temple.
const swept=[
  [.045,.009,[[-.78,.49],[-.57,.61],[-.15,.63],[.29,.53],[.70,.32],[1.02,.20],[1.35,.11],[1.63,.08]]],
  [.055,.010,[[-1.09,.65],[-.63,.79],[-.04,.81],[.60,.70],[1.04,.51],[1.48,.32],[1.92,.19]]],
  [.038,.006,[[-.53,.27],[-.70,.32],[-.93,.26],[-1.13,.12],[-1.29,.015]]],
  [.047,.008,[[-.77,.52],[-.97,.54],[-1.23,.45],[-1.54,.34],[-1.80,.19],[-1.99,.11]]],
  [.050,.009,[[-1.30,.71],[-1.58,.68],[-1.86,.51],[-2.12,.37],[-2.42,.24]]],
];
// Local control points in millimetres. The upper layers rise off the soft
// centre part and turn over the ears. Two loose lengths return across the
// forehead while shorter sections split away toward the back of the head.
const loose=[
  [.032,.009,[[-65,456,-105],[-33,486,-82],[31,493,-33],[97,469,15],[152,412,51],[179,353,58],[182,307,50],[179,273,28],[184,246,11],[180,225,20]]],
  [.044,.010,[[-91,458,-87],[-46,484,-7],[19,483,59],[100,436,92],[153,371,88],[172,310,78],[173,280,61],[168,258,39]]],
  [.023,.006,[[42,471,-59],[105,451,-9],[148,411,35],[173,357,55],[186,318,48],[186,292,26],[177,274,18]]],
  [.042,.010,[[-105,456,-55],[-51,481,20],[36,464,111],[116,410,134],[138,356,123],[125,309,143],[80,276,176],[35,258,188]]],
  [.039,.009,[[-9,458,-57],[53,468,5],[101,427,107],[105,391,152],[83,369,184],[33,353,203],[-17,347,220],[-42,355,228]]],
  [.046,.009,[[-105,458,-44],[-55,479,37],[8,450,118],[38,411,161],[15,390,191],[-42,375,208],[-102,377,210],[-129,394,208]]],
  [.041,.008,[[-126,442,-50],[-97,469,40],[-40,458,111],[-24,428,158],[-57,405,184],[-103,401,188],[-152,418,173]]],
  [.031,.007,[[-86,424,41],[-57,427,135],[-23,387,182],[-9,348,198],[-40,320,201],[-87,308,205],[-112,318,210]]],
  [.035,.007,[[17,402,134],[54,366,180],[70,324,188],[44,294,192],[3,276,201],[-31,284,212]]],
  [.025,.006,[[57,365,156],[101,344,168],[101,308,176],[80,271,180],[45,245,180],[36,218,172]]],
  [.023,.006,[[-80,337,157],[-34,320,193],[-24,280,196],[-45,252,187],[-80,230,175],[-99,224,179]]],
  [.027,.008,[[-53,450,-92],[16,458,-112],[81,429,-124],[126,395,-119],[158,352,-109],[164,310,-92],[161,272,-74],[168,248,-84]]],
  [.035,.009,[[-83,448,-96],[-41,461,-131],[14,436,-159],[58,401,-168],[80,367,-176],[71,342,-192],[41,333,-209],[19,341,-221]]],
  [.041,.009,[[-125,422,-91],[-88,445,-142],[-30,417,-169],[2,389,-188],[-9,369,-205],[-55,356,-210],[-103,371,-216]]],
  [.028,.007,[[37,391,-164],[70,354,-185],[59,315,-191],[29,293,-197],[-15,279,-205],[-40,290,-208]]],
  [.022,.006,[[95,342,-156],[109,308,-163],[95,277,-169],[67,248,-174],[55,218,-174]]],
  [.033,.009,[[-40,443,-98],[-61,481,-77],[-94,500,-44],[-130,504,2],[-153,471,39],[-167,456,52]]],
  [.026,.008,[[20,462,-87],[4,482,-46],[-38,498,18],[-85,501,58],[-111,497,66],[-124,492,74]]],
  [.026,.006,[[-86,437,51],[-118,464,71],[-151,466,103],[-180,449,121],[-192,435,128],[-202,429,124]]],
  [.027,.006,[[-100,385,120],[-141,390,149],[-167,368,150],[-185,348,149],[-207,346,152]]],
  [.024,.006,[[-114,338,-130],[-157,334,-150],[-184,305,-147],[-193,290,-140],[-215,291,-128]]],
  [.019,.005,[[-134,282,111],[-167,257,123],[-165,223,116],[-160,188,117],[-170,163,122],[-180,159,127]]],
  [.016,.0045,[[-148,254,-109],[-161,234,-117],[-151,217,-118],[-143,185,-119],[-147,156,-119],[-156,144,-111]]],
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
    const {p,short,part,rib}=cutPoint(a,t);
    if(j<0)p.addScaledVector(normal(p),-.005);
    tone.copy(black).lerp(umber,.25+.07*rib).lerp(shortInk,short).lerp(rootInk,part*.73);
    const id=vertex(p,tone,6*(a+t*(.85+.55*Math.cos(a)))/tau,t);
    if(j>=0 && i) quad(id-stride-1,id-1,id,id-stride);
  }
  const pole=vertex(cutPoint(0,1).p,black,0,1);
  for(let i=0;i<columns;i++)indices.push(pole-stride+i,pole,pole-stride+i+1);

  // Place each long section against the underlying haircut. In particular, the
  // curving over the occiput has to follow the skull in both the side and back
  // views, or an attractive front outline can conceal a detached lock.
  const surface=[];
  for(let a=0;a<92;a++) for(let h=0;h<=18;h++) {
    const p=cutPoint(tau*a/92,h/18).p;
    surface.push({p,n:normal(p)});
  }
  function fitted(point,t) {
    const p=v3(...point).multiplyScalar(.001);
    let best=surface[0],distance=Infinity;
    for(const sample of surface) {
      const d=p.distanceToSquared(sample.p);
      if(d<distance){best=sample;distance=d;}
    }
    const space=p.clone().sub(best.p).dot(best.n);
    const fringe=smooth(p.x,.055,.135)*(1-smooth(Math.abs(p.z),.11,.17));
    const clearance=.003+.006*Math.sin(t*Math.PI)+.046*fringe+.005*smooth(t,.65,1);
    return p.addScaledVector(best.n,-Math.max(0,space-clearance));
  }
  function lock(width,rise,coords,n,free=false) {
    const path=new THREE.CatmullRomCurve3(free ? coords.map((p,i)=>fitted(p,i/(coords.length-1))) : coords.map(([a,t,puff=0])=>{
      const point=cutPoint(a,t).p;
      return point.addScaledVector(normal(point),puff);
    }));
    const small=width<.013,steps=small?9:21,ribs=small?4:10;
    const start=vertices.length/3;
    for(let j=0;j<=steps;j++) {
      const t=j/steps,p=path.getPoint(t),tangent=path.getTangent(t).normalize();
      const side=normal(p).cross(tangent).normalize(),up=tangent.clone().cross(side).normalize();
      const widthAt=width*Math.max(.006,Math.sin(Math.PI*t**.77)**.87);
      const crest=Math.sin(Math.PI*t)**.75;
      const shine=.15+.29*Math.exp(-(((t-.42)/.24)**2));
      for(let i=0;i<=ribs;i++){
        const u=2*i/ribs-1;
        const ridge=.5+.5*Math.cos((u+.055*Math.sin(3.5*t+n))*Math.PI);
        const fine=.5+.5*Math.cos(4.4*u*Math.PI+1.1*Math.sin(t*4+.7*n));
        const blade=Math.max(0,1-Math.abs(u+.22-.13*Math.sin(t*4+n)));
        const spread=u*widthAt;
        const lift=rise*crest*(.08+.92*blade)+.00055*fine*crest*ridge
          -spread*spread/.32-.0007;
        const at=p.clone().addScaledVector(side,spread).addScaledVector(up,lift);
        tone.copy(black).lerp(umber,.18+.51*blade).lerp(slate,shine*crest*blade*(.60+.40*fine));
        const id=vertex(at,tone,(u+1)*.52+n*.127,t);
        if(j && i)quad(id-ribs-2,id-1,id,id-ribs-1);
      }
    }
    // The underside meets the scalp. It is visible only at the loose ends.
    for(let j=0;j<=steps;j++){
      const t=j/steps,p=path.getPoint(t);
      const bottom=vertex(p.clone().addScaledVector(normal(p),-.002),black,.5,t);
      if(!j)continue;
      const left=start+j*(ribs+1), previous=left-ribs-1;
      quad(previous,bottom-1,bottom,left);quad(bottom-1,previous+ribs,left+ribs,bottom);
    }
  }
  swept.forEach(([width,rise,path],i)=>lock(width,rise,path,i));
  loose.forEach(([width,rise,path],i)=>lock(width,rise,path,swept.length+i,true));
  // Shorter, softly overlapping sections follow the occipital whorl down
  // toward the neck. Their ridges stay flatter than those on the crown.
  for(let i=0;i<7;i++) {
    const end=2.32+.265*i, swing=.25+.14*Math.cos(.9*i);
    const low=.035+.033*Math.sin(1.87*i)**2;
    lock(.024+.004*Math.sin(i+.6),.0033,
      [[end-swing-.24,.65],[end-swing-.20,.54],[end-swing,.41],
       [end-.10,.27],[end+.025,.16],[end,low]],44+i);
  }
  for(let i=0;i<22;i++){
    const sign=i%2===0?1:-1,j=Math.floor(i/2),a=sign*(1.27+.166*j);
    const length=.10+.08*Math.sin(3.7*i)**2;
    lock(.0075+.0018*Math.cos(2.3*i),.0022,
      [[a-sign*.16,length],[a-sign*.10,length*.64],[a-sign*.05,.035],[a,-.012-.015*Math.sin(1.7*i)**2]],24+i);
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  result.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));result.setIndex(indices);
  result.computeVertexNormals();
  const normals=result.attributes.normal,first=v3(0,0,0),last=v3(0,0,0);
  for(let j=0;j<=sections;j++){
    const a=j*stride,b=a+columns;
    first.fromBufferAttribute(normals,a).add(last.fromBufferAttribute(normals,b)).normalize();
    normals.setXYZ(a,first.x,first.y,first.z);normals.setXYZ(b,first.x,first.y,first.z);
  }
  return result;
}

export function addHeroHair(parent) {
  geometry??=sculpt();
  material??=new THREE.MeshStandardMaterial({vertexColors:true,map:fibreMap(),roughness:.71});
  const hair=new THREE.Mesh(geometry,material);
  hair.name='Hero \u00b7 parted ink-brown hair';hair.castShadow=true;parent.add(hair);
}
