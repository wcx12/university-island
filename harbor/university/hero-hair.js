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
const rootInk=new THREE.Color('#1e2026'),shortInk=new THREE.Color('#373438');
const black=new THREE.Color('#29282d'), umber=new THREE.Color('#524742');
const slate=new THREE.Color('#695b54');
const tone=new THREE.Color();
const sections=32,columns=144;

function edge(angle) {
  const m=Math.abs(angle);
  let i=1;
  while(i<perimeter.length-1 && m>perimeter[i][0]) i++;
  const [a,low]=perimeter[i-1],[b,high]=perimeter[i];
  // The high corner of the hairline is on the parted side.
  const part=.019*Math.exp(-(((angle+.52)/.36)**2));
  const dipped=.004*Math.exp(-(((angle-.59)/.32)**2));
  const broken=.0019*Math.sin(27*angle+.4)+.0012*Math.sin(57*angle);
  return mix(low,high,(m-a)/(b-a))+part-dipped+broken-.008*Math.exp(-(((angle-.09)/.17)**2));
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
  const forelock=Math.exp(-(((p.x-.106)/.121)**2)-(((p.z-.036)/.14)**2));
  const short=smooth(Math.abs(a),.95,1.72)*(1-smooth(height,.09,.38));
  // As the swept top grows out it bends sideways and lifts from the roots.
  // The short back and sides keep their volume very close to the skull.
  const partZ=-.067+.031*smooth(p.x,-.14,.13);
  const part=Math.exp(-(((p.z-partZ)/.014)**2))*smooth(p.y,.34,.416)*smooth(p.x,-.145,-.085);
  const flow=a+height*(.85+.55*Math.cos(a));
  const rib=Math.cos(14*flow+.82*Math.sin(3*flow+.3)+.35*Math.sin(7*flow));
  const groove=((1-rib)*.5)**2;
  const clump=sweepHeight(a,t);
  p.addScaledVector(normal(p),.0015+.016*roll+.022*top+.060*forelock*roll
    +roll*(.0044*rib-.0025*groove)*(1-.65*short)+.010*clump-.008*part);
  p.y+=.014*roll*forelock;
  p.z+=.014*roll*forelock-.019*top;
  p.x+=.007*roll*forelock;
  return {p,short,part,rib,clump};
}
function hairMaterial() {
  const w=128,h=128,data=new Uint8Array(w*h*4);
  // Across a lock the fibres break up a broad highlight into softer ribbons.
  // The pattern is periodic in both directions so the cropped sides can tile it.
  for(let y=0;y<h;y++) for(let x=0;x<w;x++) {
    const u=tau*x/w,v=tau*y/h;
    const flow=u+.07*Math.sin(v+.6*Math.sin(u))+.025*Math.sin(2*v+u);
    const light=.86+.085*Math.sin(5*flow+.85*Math.sin(2*flow))+
      .048*Math.cos(13*flow+.65*Math.sin(v))+.014*Math.sin(29*flow);
    const i=4*(x+w*y);
    data[i]=252*light;data[i+1]=250*light;data[i+2]=249*light;data[i+3]=255;
  }
  const map=new THREE.DataTexture(data,w,h);
  map.wrapS=THREE.RepeatWrapping;map.wrapT=THREE.RepeatWrapping;
  map.magFilter=THREE.LinearFilter;map.minFilter=THREE.LinearMipmapLinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  return new THREE.MeshStandardMaterial({vertexColors:true,map,roughness:.68});
}

// The front grows back in a lifted quiff. The longer side sweeps across the
// crown, and the shorter temple feeds into a clean diagonal part. The profile
// of each lock stays on the actual scalp as it rounds the occiput.
const swept=[
  [.029,.011,[[.16,-.012],[.12,.20],[.16,.47],[.42,.67],[.79,.80],[1.20,.85],[1.72,.83],[2.14,.74],[2.46,.61]]],
  [.029,.010,[[.40,-.01],[.35,.22],[.39,.43],[.64,.63],[.98,.73],[1.35,.77],[1.72,.73],[2.08,.63],[2.39,.48]]],
  [.031,.010,[[.66,-.02],[.60,.15],[.67,.37],[.89,.52],[1.18,.62],[1.51,.63],[1.80,.59],[2.12,.48],[2.35,.36]]],
  [.027,.008,[[.86,-.02],[.85,.15],[.93,.31],[1.13,.42],[1.37,.49],[1.64,.49],[1.92,.43],[2.22,.30]]],
  [.025,.007,[[1.05,-.015],[1.08,.12],[1.17,.25],[1.41,.33],[1.65,.35],[1.93,.30],[2.16,.20]]],
  [.026,.010,[[-.07,-.004],[-.12,.22],[-.12,.47],[-.05,.65],[.15,.80],[.52,.90],[1.24,.94],[2.20,.90],[2.59,.76],[2.77,.61]]],
  [.025,.009,[[-.30,.018],[-.37,.18],[-.43,.39],[-.41,.57],[-.37,.73],[-.19,.87],[.23,.95],[2.51,.93],[2.87,.79]]],
  [.021,.006,[[-.53,.02],[-.64,.18],[-.75,.33],[-.84,.49],[-.95,.65],[-1.12,.77],[-1.48,.87],[-2.17,.84],[-2.62,.66]]],
  [.029,.006,[[-.62,.04],[-.82,.13],[-1.01,.27],[-1.22,.38],[-1.48,.48],[-1.82,.50],[-2.08,.43]]],
  [.025,.005,[[-.81,.02],[-1.02,.095],[-1.24,.20],[-1.51,.31],[-1.77,.33],[-2.09,.29],[-2.30,.20]]],
];
const loose=[
  [.024,.006,[[148,322,95],[166,354,80],[164,395,67],[142,435,70],[103,460,72],[48,474,86],[-3,469,107],[-51,451,127]]],
  [.021,.006,[[151,323,-13],[164,345,-22],[166,380,-30],[149,418,-34],[118,451,-31],[73,474,-22],[23,485,-4],[-28,478,29]]],
  [.019,.005,[[122,314,138],[139,343,132],[138,376,133],[120,402,144],[85,421,156],[39,433,161],[-15,426,171]]],
];
// Sculpt the main locks into one continuous scalp rather than layering
// intersecting shells. Only the short wisps need separate silhouette edges.
function combSweep() {
  const field=new Float32Array(columns*(sections+1));
  for(const [width,rise,coords] of swept) {
    const path=new THREE.CatmullRomCurve3(coords.map(([a,h])=>v3(a,h,0)));
    const points=path.getPoints(72);
    for(const [i,point] of points.entries()) {
      const t=i/(points.length-1), taper=Math.sin(t*Math.PI)**.65;
      const u=columns*point.x/tau, v=sections*point.y;
      const radius=width*(.22+.78*taper);
      const ru=radius*columns/(tau*Math.max(.045,.185*Math.cos(point.y*Math.PI/2)));
      const rv=radius*sections/.24;
      for(let y=Math.max(0,Math.ceil(v-rv));y<=Math.min(sections,Math.floor(v+rv));y++) {
        for(let x=Math.ceil(u-ru);x<=Math.floor(u+ru);x++) {
          const d=((x-u)/ru)**2+((y-v)/rv)**2;
          if(d>=1) continue;
          const index=y*columns+(x%columns+columns)%columns;
          field[index]=Math.max(field[index],(1-d)**2*taper*rise/.011);
        }
      }
    }
  }
  return field;
}
let sweepField;
function sweepHeight(a,t) {
  sweepField??=combSweep();
  const u=(a/tau+1)%1*columns, v=THREE.MathUtils.clamp(t,0,1)*sections;
  const x=Math.floor(u), x2=(x+1)%columns, y=Math.floor(v)*columns, y2=Math.ceil(v)*columns;
  return mix(mix(sweepField[y+x],sweepField[y+x2],u-x),
    mix(sweepField[y2+x],sweepField[y2+x2],u-x),v%1);
}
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
    const {p,short,part,rib,clump}=cutPoint(a,t);
    if(j<0)p.addScaledVector(normal(p),-.005);
    tone.copy(black).lerp(umber,.25+.16*rib+.38*clump).lerp(shortInk,.85*short).lerp(rootInk,part*.66);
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
    const clearance=.002+.004*Math.sin(t*Math.PI)+.021*fringe+.003*smooth(t,.65,1);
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
      const shine=.13+.26*Math.exp(-(((t-.42)/.24)**2));
      for(let i=0;i<=ribs;i++){
        const u=2*i/ribs-1;
        const ridge=.5+.5*Math.cos((u+.055*Math.sin(3.5*t+n))*Math.PI);
        const fine=.5+.5*Math.cos(4.4*u*Math.PI+1.1*Math.sin(t*4+.7*n));
        const blade=Math.max(0,1-Math.abs(u+.22-.13*Math.sin(t*4+n)));
        const spread=u*widthAt;
        const lift=rise*.72*crest*(.12+.88*blade)+.00055*fine*crest*ridge
          -spread*spread/.32-.0007-.0014*Math.abs(u)**3;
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
  loose.forEach(([width,rise,path],i)=>lock(width*.43,rise*.50,path,i,true));
  // Tapered strands soften the edge of the lifted fringe. Each group follows
  // the direction of its local part and stops well above the exposed eyebrow.
  for(let i=0;i<20;i++) {
    const a=-1.19+.117*i+.024*Math.sin(3.4*i);
    const sweep=a<-.55 ? -.12 : .14;
    const tip=-.014-.016*(.5+.5*Math.sin(2.7*i));
    lock(.0042+.0012*Math.cos(1.9*i),.0023,
      [[a-sweep,.16],[a-.60*sweep,.085],[a-.20*sweep,.025],[a,tip]],52+i);
  }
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
    lock(.0055+.0018*Math.cos(2.3*i),.0022,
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
  material??=hairMaterial();
  const hair=new THREE.Mesh(geometry,material);
  hair.name='Hero \u00b7 brushed-back dark hair';hair.castShadow=true;parent.add(hair);
}
