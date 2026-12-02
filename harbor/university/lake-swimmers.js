import * as THREE from 'three';
import { batchStatic } from '../batch.js';

const sphere=new THREE.SphereGeometry(1,12,7);
const bead=new THREE.SphereGeometry(1,7,4);
const plumage=new THREE.MeshStandardMaterial({color:0xffffff,vertexColors:true,roughness:.88});
const finishes=new Map();
function paint(hex) {
  if (!finishes.has(hex)) finishes.set(hex,new THREE.MeshStandardMaterial({color:hex,roughness:.88}));
  return finishes.get(hex);
}
function part(parent,geometry,material) {
  const mesh=new THREE.Mesh(geometry,material);
  mesh.castShadow=mesh.receiveShadow=true;
  parent.add(mesh); return mesh;
}
function oval(parent,color,x,y,z,length,height,width,tilt=0) {
  const mesh=part(parent,Math.max(length,height,width)<.18 ? bead : sphere,paint(color));
  mesh.position.set(x,y,z); mesh.scale.set(length,height,width); mesh.rotation.z=tilt;
  return mesh;
}

// Successive cross-sections give the waterline, breast and rump a continuous silhouette.
function hull(parent,rows,sides,shade) {
  const vertices=[], colors=[], indices=[];
  for (let j=0;j<rows.length;j++) {
    const [x,y,ry,rz]=rows[j];
    for (let i=0;i<sides;i++) {
      const a=i*2*Math.PI/sides, up=Math.cos(a), flank=Math.sin(a);
      vertices.push(x,y+ry*up,rz*flank);
      const c=shade(x,up,flank);
      colors.push(c.r,c.g,c.b);
      if (j===0) continue;
      const left=(j-1)*sides+i, next=(j-1)*sides+(i+1)%sides;
      indices.push(left,next,left+sides,next,next+sides,left+sides);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  g.setIndex(indices); g.computeVertexNormals();
  part(parent,g,plumage);
}

function duckHead(group,chick,drake) {
  const geometry=sphere.clone(), pos=geometry.attributes.position, colors=[];
  const throat=new THREE.Color(chick?'#f4cc77':drake?'#376f65':'#f2dfbc');
  const crown=new THREE.Color(chick?'#b3874f':drake?'#184e48':'#b99b75');
  for(let i=0;i<pos.count;i++) {
    const amount=smooth(pos.getY(i)*.9-pos.getX(i)*.56,-.13,.77);
    const c=throat.clone().lerp(crown,amount);
    colors.push(c.r,c.g,c.b);
  }
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  const head=part(group,geometry,plumage);
  head.position.set(.435,.814,0); head.scale.set(chick?.286:.272,chick?.266:.247,.23);
}

function featherPatch(group,side,x,y,z,length,height,depth,color,angle=0) {
  const geometry=new THREE.BufferGeometry();
  const contour=[[-.64,.04],[-.27,.68],[.35,.84],[.62,.36],[.50,-.30],[.06,-.55],[-.30,-.33]];
  const points=contour.map(([a,b])=>{
    const px=a*length, py=b*height;
    return [x+Math.cos(angle)*px-Math.sin(angle)*py,y+Math.sin(angle)*px+Math.cos(angle)*py,side*z];
  });
  points.push([x,y+.07*height,side*(z+depth)]);
  const indices=[];
  for (let i=0;i<contour.length;i++) {
    const next=(i+1)%contour.length;
    indices.push(...(side>0?[next,i,7]:[i,next,7]));
  }
  geometry.setIndex(indices); geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  geometry.computeVertexNormals(); part(group,geometry,paint(color));
}

const smooth=THREE.MathUtils.smoothstep;
export function createDuck(kind) {
  const drake=kind==='drake', chick=kind==='duckling', group=new THREE.Group();
  group.name='North Lake '+kind;
  const back=new THREE.Color(chick?'#b38649':drake?'#73746a':'#c6a880');
  const belly=new THREE.Color(chick?'#ffdd85':drake?'#d4cbad':'#ede1bf');
  const breast=new THREE.Color(chick?'#f2c96d':drake?'#8f4736':'#e5d3ae');
  const length=chick?.82:1;
  const rows=[[-.81,.48,.005,.006],[-.66,.38,.09,.15],[-.51,.33,.20,.25],[-.30,.31,.245,.315],
    [-.05,.31,.29,.345],[.20,.325,.31,.34],[.39,.35,.285,.30],[.53,.39,.215,.222],[.60,.41,.065,.09],[.60,.41,.001,.001]];
  hull(group,rows.map(([x,...rest])=>[x*length,...rest]),18,(x,up)=>belly.clone().lerp(back,smooth(up,-.15,.75)).lerp(breast,smooth(x,.10,.42)));
  const neck=chick?'#eac06b':drake?'#246354':'#dec79f';
  oval(group,neck,.344,.60,0,.215,.27,.198,-.19);
  if(drake) oval(group,'#f4edce',.36,.625,0,.207,.037,.20,-.13);
  duckHead(group,chick,drake);
  for(const side of [-1,1]) {
    const wing=chick?'#bc9451':drake?'#8a8877':'#bba07b';
    featherPatch(group,side,-.16,.42,.278,.84,.255,.090,wing,.11);
    if (chick) featherPatch(group,side,-.055,.446,.322,.39,.118,.043,'#bc9451',.13);
    if (!chick) {
      for(let j=0;j<5;j++) {
        featherPatch(group,side,-.41+j*.087,.367+j*.007,.294+.032*Math.sin(j*.65),
          .28-j*.016,.068,.010,drake?(j%2?'#999381':'#b1a691'):(j%2?'#ae9271':'#c9af89'),.19);
      }
      featherPatch(group,side,-.31,.425,.32,.46,.091,.023,drake?'#ddd3ae':'#d8c4a0',.12);
      featherPatch(group,side,-.32,.426,.34,.37,.060,.010,drake?'#435775':'#705d54',.12);
      featherPatch(group,side,-.085,.455,.33,.34,.108,.020,drake?'#a09884':'#d4bc96',.16);
    }
    oval(group,chick?'#f4ce72':drake?'#2a6b5b':'#f2dfbc',.493,.783,side*.17,.157,.101,.070);
    if(chick) oval(group,'#876842',.416,.843,side*.214,.131,.027,.015,-.06);
    oval(group,'#392e25',.539,.845,side*.212,.035,.039,.021);
    oval(group,'#fff1d4',.552,.858,side*.229,.009,.009,.004);
  }
  const billLength=chick?.22:.34;
  const billRoot=.605, beak=new THREE.Color(chick?'#bf8b57':drake?'#deb755':'#dd9860'), tip=new THREE.Color('#795940');
  hull(group,[[0,.763,.027,.097],[.25,.754,.048,.096],[.58,.740,.033,.115],[.84,.735,.025,.090],[1,.738,.012,.03],[1.01,.739,.001,.001]].map(([x,...r])=>[billRoot+x*billLength,...r]),14,(x,up)=>beak.clone().lerp(tip,smooth(x,billRoot+.83*billLength,billRoot+billLength)*.78+.14*smooth(-up,.4,.9)));
  for(const side of [-1,1]) oval(group,'#795f42',billRoot+.12,.775,side*.064,.018,.006,.009);
  batchStatic(group);
  // Fold the head toward the breast during a dabble. All feathers, eye and
  // bill share the displacement, keeping each bird in a single draw call.
  const mesh=group.children[0], geo=mesh.geometry, pos=geo.attributes.position, dip=[];
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i), y=pos.getY(i), w=smooth(x,.11,.33)*smooth(y,.46,.71), a=-w*.32;
    dip.push(.29+Math.cos(a)*(x-.29)-Math.sin(a)*(y-.54),.54+Math.sin(a)*(x-.29)+Math.cos(a)*(y-.54),pos.getZ(i));
  }
  geo.morphAttributes.position=[new THREE.Float32BufferAttribute(dip,3)];
  geo.computeBoundingSphere(); mesh.updateMorphTargets();
  return group;
}

function fin(group,root,edges,color) {
  // A fan of rays meets the body at one point, with finer light tips along the trailing edge.
  const positions=[],colors=[];
  const shade=new THREE.Color(color), light=new THREE.Color('#dbc59b');
  for (let i=1;i<edges.length;i++) {
    for (const triangle of [[root,edges[i-1],edges[i]],[root,edges[i],edges[i-1]]]) {
      for (const [n,v] of triangle.entries()) {
        positions.push(...v);
        const c=shade.clone().lerp(light,n===0?.08:(i%2?.50:.27));
        colors.push(c.r,c.g,c.b);
      }
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3)); g.computeVertexNormals();
  part(group,g,plumage);
}

export function createKoi(lightBack) {
  const group=new THREE.Group(); group.name=lightBack?'Ivory and vermilion koi':'Amber koi';
  const chalk=new THREE.Color(lightBack?'#e5d9ba':'#e2ae62');
  const orange=new THREE.Color(lightBack?'#b9573c':'#bd703b'), graphite=new THREE.Color('#7c7261'), belly=new THREE.Color('#a7ad91');
  const profile=[[-.68,.04,.027,.025],[-.51,.028,.062,.045],[-.38,.03,.087,.094],[-.19,.033,.121,.157],
    [.05,.033,.14,.198],[.23,.039,.133,.19],[.4,.032,.106,.155],[.54,.020,.065,.096],[.62,.008,.035,.055],[.64,.014,.008,.017]];
  const rows=[];
  for(let j=0;j<profile.length-1;j++) {
    for(let t=0;t<1;t+=1/3) rows.push(profile[j].map((v,i)=>THREE.MathUtils.lerp(v,profile[j+1][i],t)));
  }
  rows.push(profile.at(-1));
  hull(group,rows,24,(x,up,flank)=>{
    const pattern=Math.sin(15*x+3.4*flank)+.56*Math.sin(24*x-4.1*flank)+.35*Math.sin(7*x-6.3*flank);
    const c=chalk.clone().lerp(orange,smooth(pattern,lightBack?.05:-.5,lightBack?.5:.18)*smooth(up,-.60,-.05));
    if(!lightBack) c.lerp(graphite,smooth(Math.sin(23*x+8*flank),.82,1)*.34*smooth(up,-.2,.3));
    const scaleEdge=smooth(Math.cos(x*48+flank*6)*Math.cos(up*12+x*5),.20,.80);
    return c.lerp(belly,.32*smooth(-up,.0,.90)).multiplyScalar(.95+.11*scaleEdge);
  });
  const amber=lightBack?'#cb9767':'#be8b50';
  for(const side of [-1,1]) {
    fin(group,[.19,.011,side*.128],[[.20,.006,side*.237],[.15,.004,side*.299],[.07,.0,side*.326],[-.035,-.007,side*.30],[-.104,-.012,side*.260],[-.02,.006,side*.172]],amber);
    oval(group,'#d6bd78',.449,.076,side*.129,.049,.033,.025);
    oval(group,'#423f36',.462,.078,side*.143,.025,.025,.015);
  }
  fin(group,[-.55,.016,0],[[-.71,.16,-.025],[-.87,.25,-.073],[-.92,.24,-.084],[-.81,.09,-.084],[-.765,.025,-.062],[-.85,-.08,-.075],[-.92,-.16,-.099],[-.83,-.14,-.07],[-.68,-.07,-.018]],amber);
  fin(group,[-.40,.079,0],[[.18,.156,0],[.107,.23,-.010],[.066,.221,-.013],[-.10,.192,-.025],[-.21,.172,-.018],[-.33,.117,.0]],amber);
  batchStatic(group);
  const mesh=group.children[0],geo=mesh.geometry,pos=geo.attributes.position, bend=[];
  for(let i=0;i<pos.count;i++) {
    const x=pos.getX(i);
    bend.push(0,0,.258*smooth(-x,.04,.93)**1.4);
  }
  geo.morphTargetsRelative=true;
  geo.morphAttributes.position=[new THREE.Float32BufferAttribute(bend,3)];
  geo.computeBoundingSphere(); mesh.updateMorphTargets(); mesh.castShadow=false;
  return group;
}

export function createWake() {
  const points=[], idx=[];
  for(const side of [-1,1]) for(let band=0;band<2;band++) {
    const offset=points.length/3;
    for(let i=0;i<=10;i++){
      const t=i/10, w=.020*Math.sin(t*Math.PI)*(band?.68:1);
      const x=.12-(1.42+band*.13)*t;
      const z=side*(.285+.41*t+.037*Math.sin(t*Math.PI)+band*.085);
      points.push(x,0,z-w,x,0,z+w);
      if(i>0) {const a=offset+(i-1)*2; idx.push(a,a+1,a+2,a+1,a+3,a+2);}
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));
  g.setIndex(idx);
  return new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:'#96c3ae',side:THREE.DoubleSide}));
}
