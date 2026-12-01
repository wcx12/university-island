import * as THREE from 'three';
import {addPoolGarden} from './hillside-pool-garden.js';
import {honedLimestone} from './hillside-limestone.js';
import {poolReflectionShader} from './hillside-pool-reflection.js';
import {innerCourtWater, poolOutline, residencePlatformOutline, terracePlanPoint as plan, wetEdge, withinPlanPolygon} from './hillside-terrace-plan.js';

const deckY=.18;
const limestone='#d8d6c9', stoneEdge='#93978d', basalt='#333b3a', teak='#886449';
const bronze='#544a40', linen='#e8e1d2', piping='#c5beb0';
const pier=plan(402.5,479), firepit=plan(706.5,584.5), palm=plan(567.5,565);
const fireSofa=plan(706.5,583.5), dining=plan(731,419);

function terraceStop(id,x,z,target,zh,en,detailZh,detailEn,arrivalTarget=target) {
  return {id,x,z,target,zh,en,detailZh,detailEn,arrivalTarget};
}
export const terraceStops=[
  terraceStop('hillside-sundeck',pier[0],pier[1]+.08,[pier[0],pier[1]-2.4],
    '池畔日光台','Poolside sun deck','从两张日床中间看出去，蓝色的溢水池沿着山坡转弯。','Between the two daybeds, the blue overflow edge follows the bend in the hillside.',dining),
  terraceStop('hillside-firepit',firepit[0]+1.34,firepit[1]+.67,firepit,
    '水上火炉客厅','Poolside fire lounge','坐垫沿着柚木台的三边摆开。矮桌中央是一线燃气火。','Upholstered benches wrap three sides of the teak platform around a linear gas fire.'),
];

function shapeOf(points,asHole=false) {
  const path=asHole ? new THREE.Path() : new THREE.Shape();
  points.forEach(([x,z],i)=>{if(i) path.lineTo(x,-z); else path.moveTo(x,-z);});
  path.closePath(); return path;
}

function waterMaterial(site) {
  const uniforms=THREE.UniformsUtils.merge([THREE.UniformsLib.fog,{
    clock:{value:0},deep:{value:new THREE.Color('#124d84')},pale:{value:new THREE.Color('#288db6')},
    sky:{value:new THREE.Color('#9bcaca')},estateOrigin:{value:new THREE.Vector2(site.x,site.z)},
    poolPanorama:{value:null},poolElevation:{value:null},panoramaReady:{value:0},elevationReady:{value:0},
    sunset:{value:0},blueHour:{value:0},estateNight:{value:0},estateDawn:{value:0},
  }]);
  return new THREE.ShaderMaterial({name:'Hillside · reflective water',uniforms,fog:true,
    vertexShader:`
      varying vec2 worldXZ;
      varying vec3 surfacePosition;
      #include <fog_pars_vertex>
      void main() {
        vec4 world=modelMatrix*vec4(position,1.);
        surfacePosition=world.xyz;
        worldXZ=world.xz;
        vec4 mvPosition=viewMatrix*world;
        gl_Position=projectionMatrix*mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader:`
      uniform float clock;
      uniform vec3 deep,pale,sky;
      varying vec2 worldXZ;
      varying vec3 surfacePosition;
      #include <fog_pars_fragment>
      ${poolReflectionShader}
      void main() {
        vec2 p=worldXZ;
        float a=sin(dot(p,vec2(1.41,.88))+.7*clock);
        float b=sin(dot(p,vec2(-1.04,2.42))-.47*clock);
        vec2 distorted=p+.06*vec2(a,b);
        vec2 grid=abs(fract(distorted*6.5)-.5);
        float fade=1.-smoothstep(.12,.5,length(fwidth(distorted*6.5)));
        float grout=smoothstep(.40,.49,max(grid.x,grid.y))*fade;
        float facets=sin(distorted.x*5.9+2.*sin(distorted.y*3.4+clock*.3));
        facets+=sin(distorted.y*5.2+1.75*sin(distorted.x*2.8-clock*.21));
        float caustic=pow(max(0.,1.-abs(facets)*1.3),5.)*
          (1.-smoothstep(.25,1.1,length(fwidth(distorted*6.5))));
        vec3 viewDir=normalize(cameraPosition-surfacePosition);
        vec3 n=normalize(vec3(.011*a+.006*sin(dot(p,vec2(5.9,2.2))+clock*.94),1.,
                              .012*b+.007*sin(dot(p,vec2(-3.1,7.3))+clock*1.2)));
        float glance=1.-max(dot(n,viewDir),0.);
        float fresnel=.038+.85*pow(glance,3.9);
        float ripple=.49+.09*a+.07*b;
        float glint=pow(max(0.,sin(dot(distorted,vec2(13.2,8.6))+2.*b+clock*.44)),15.)
          *(.5+.5*a)*(1.-smoothstep(.5,1.7,length(fwidth(distorted*8.))));
        vec3 water=mix(deep,pale,ripple)+vec3(.039,.120,.125)*caustic+vec3(.10,.13,.13)*glint;
        water*=mix(vec3(1.),vec3(.09,.16,.26),blueHour)*(1.-.085*grout);
        water*=mix(vec3(1.),vec3(.24,.29,.42),estateNight)*mix(vec3(1.),vec3(.72,.65,.67),estateDawn);
        vec3 local=vec3(worldXZ.x-estateOrigin.x,surfacePosition.y,worldXZ.y-estateOrigin.y);
        vec3 reflection=reflectedEstate(local,reflect(-viewDir,n),sky);
        gl_FragColor=vec4(mix(water,reflection,fresnel),1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`});
}

function waterSheet(root,outline,mat) {
  const sheet=new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(outline)),mat);
  sheet.rotation.x=-Math.PI/2;sheet.position.y=.159;
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  sheet.onBeforeRender=()=>{mat.uniforms.clock.value=motion?.matches?0:performance.now()*.001;};
  root.add(sheet);
}

function inBounds(polygon,x,z,radius) {
  if(withinPlanPolygon(x,z,polygon)) return true;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [x0,z0]=polygon[j],[x1,z1]=polygon[i];
    const dx=x1-x0,dz=z1-z0;
    const pos=Math.max(0,Math.min(1,((x-x0)*dx+(z-z0)*dz)/(dx*dx+dz*dz||1)));
    if((x-x0-pos*dx)**2+(z-z0-pos*dz)**2<radius**2) return true;
  }
  return false;
}

// Each footprint also builds the visible furnishing, so the walkable strips
// between the dining table, paving and deck chairs retain their actual width.
const beds=[plan(363,478),plan(434,478)];
const daybedLength=2.34;
export const poolDaybed={
  center:beds[1], seatOffset:[0,-.02], approachOffset:[-1.18,0],
  yaw:Math.PI/2, height:.442,
};
const secondPier=plan(609,524);
const terraceSeats=[
  {p:plan(703,487),w:.80,d:3.94,yaw:0},
  {p:plan(721,463),w:.80,d:1.62,yaw:Math.PI/2},
  {p:plan(768,530),w:.86,d:2.49,yaw:Math.PI},
  {p:plan(749,542),w:.86,d:1.81,yaw:-Math.PI/2},
];
const pitBenches=[
  {x:fireSofa[0]-2.28,z:fireSofa[1],w:.82,d:3.25,back:-1},
  {x:fireSofa[0]+2.28,z:fireSofa[1]-.52,w:.82,d:2.21,back:1},
  {x:fireSofa[0],z:fireSofa[1]-1.45,w:3.83,d:.85,back:0},
];
export function addHillsideTerraceObstacles(kit,plot) {
  const solids=[];
  const box=(x,z,w,d,name)=>{
    const solid=kit.block(plot,x,z,w/2,d/2);
    solid.name=name;solids.push(solid);return solid;
  };
  for(const poly of [poolOutline,innerCourtWater]){
    const xs=poly.map(p=>p[0]), zs=poly.map(p=>p[1]);
    const minX=Math.min(...xs),maxX=Math.max(...xs),minZ=Math.min(...zs),maxZ=Math.max(...zs);
    const water=box((minX+maxX)/2,(minZ+maxZ)/2,maxX-minX,maxZ-minZ,'Hillside · pool basin');
    water.blocksCircle=(worldX,worldZ,r)=>inBounds(poly,worldX-plot.position.x,worldZ-plot.position.z,r);
  }
  for(const [x,z] of beds) box(x,z,1.50,daybedLength+.04,'Hillside · daybed');
  box(dining[0],dining[1],2.92,2.12,'Hillside · outdoor dining');
  box(...plan(811,469),1.14,4.22,'Hillside · outdoor kitchen');
  const [barX,barZ]=plan(780,407);
  box(barX-.28,barZ,1.44,4.09,'Hillside · terrace bar and stools');
  box(...plan(722,647),120/15.45,.09,'Hillside · glass pool guard');
  for(const s of terraceSeats) box(...s.p,s.yaw?s.d:s.w,s.yaw?s.w:s.d,'Hillside · outdoor sofa');
  for(const s of pitBenches) box(s.x,s.z,s.w,s.d,'Hillside · fireside seat');
  box(...firepit,1.66,.70,'Hillside · fireplace');
  box(...secondPier,1.20,1.72,'Hillside · pool pier seat');
  for(const p of beds)box(p[0]+1.17,p[1]-.39,.49,.49,'Hillside · side table');
  box(firepit[0]-1.15,firepit[1]+.58,.41,.41,'Hillside · side table');
  box(...plan(744,515),.78,.78,'Hillside · coffee table');
  return solids;
}

function patioFloor(root,outline,holes,y,material) {
  const shape=shapeOf(outline);
  for(const hole of holes) shape.holes.push(shapeOf(hole,true));
  const floor=new THREE.Mesh(new THREE.ShapeGeometry(shape),material);
  floor.rotation.x=-Math.PI/2;floor.position.y=y;floor.receiveShadow=true;root.add(floor);
  return floor;
}

function fascia(kit,g,path,bottom,top,color) {
  const pos=[],idx=[];
  for(const [x,z] of path) pos.push(x,bottom,z,x,top,z);
  for(let i=1;i<path.length;i++) { const a=2*(i-1); idx.push(a,a+1,a+3,a,a+3,a+2); }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
  geometry.setIndex(idx); geometry.computeVertexNormals();
  const finish=new THREE.MeshStandardMaterial({color,roughness:.43,side:THREE.DoubleSide});
  const mesh=new THREE.Mesh(geometry,finish);
  mesh.receiveShadow=true;g.add(mesh);
}

function strip(kit,group,a,b,y,width,height,color) {
  const x=b[0]-a[0],z=b[1]-a[1],length=Math.hypot(x,z);
  if(length<.01) return;
  const plank=kit.box(group,(a[0]+b[0])/2,y,(a[1]+b[1])/2,width,height,length+.006,color);
  plank.rotation.y=Math.atan2(x,z);
}

function timberPier(kit,root,x0,x1,y0,y1) {
  const [x,z]=plan((x0+x1)/2,(y0+y1)/2);
  const w=(x1-x0)/15.45,d=(y1-y0)/15.45;
  kit.box(root,x,.104,z,w,.15,d,'#594b3f');
  const boards=Math.ceil(d/.19), boardDepth=d/boards;
  for(let i=0;i<boards;i++){
    const tone=['#a07c59','#ac865f','#957450','#a27b54'][i%4];
    kit.box(root,x,deckY-.004,z-d/2+(i+.5)*boardDepth,w,.024,boardDepth-.012,tone);
  }
}

function place(parent,name,x,y,z,yaw=0) {
  const group=new THREE.Group();group.name=name;group.position.set(x,y,z);group.rotation.y=yaw;
  parent.add(group);return group;
}

function cushionGeometry(w,h,d,r) {
  const shape=new THREE.Shape();
  shape.moveTo(-w/2+r,-d/2);shape.lineTo(w/2-r,-d/2);
  shape.quadraticCurveTo(w/2,-d/2,w/2,-d/2+r);shape.lineTo(w/2,d/2-r);
  shape.quadraticCurveTo(w/2,d/2,w/2-r,d/2);shape.lineTo(-w/2+r,d/2);
  shape.quadraticCurveTo(-w/2,d/2,-w/2,d/2-r);shape.lineTo(-w/2,-d/2+r);
  shape.quadraticCurveTo(-w/2,-d/2,-w/2+r,-d/2);
  const shape3=new THREE.ExtrudeGeometry(shape,{depth:h-.034,curveSegments:3,bevelEnabled:true,bevelThickness:.017,bevelSize:.017,bevelSegments:2});
  shape3.rotateX(-Math.PI/2);shape3.translate(0,-h/2+.017,0);return shape3;
}

function sunBed(kit,root,x,z,slim=false) {
  const bed=place(root,'Teak recliner',x,deckY,z);
  const w=slim?1.1:1.40,d=slim?1.65:daybedLength;
  for(const side of [-1,1]) {
    kit.box(bed,side*(w*.5-.11),.15,0,.10,.30,d-.23,teak);
    kit.box(bed,side*(w*.5-.04),.285,0,.07,.15,d,teak);
  }
  for(let i=0;i<13;i++) kit.box(bed,0,.285,-d/2+(i+.5)*d/13,w-.09,.075,d/13-.022,teak);
  kit.solid(bed,cushionGeometry(w-.11,.12,d*.57,.075),linen,0,.382,-d*.184);
  const back=kit.solid(bed,cushionGeometry(w-.11,.14,d*.44,.075),linen,0,.490,d*.263);
  back.rotation.x=-.22;
  const roll=kit.cyl(bed,0,.615,d*.396,.095,.095,w*.63,'#c9b79c',14);roll.rotation.z=Math.PI/2;
}

function sideTable(kit,root,x,z,r=.305) {
  kit.cyl(root,x,deckY+.32,z,.038,.052,.56,bronze,8);
  kit.cyl(root,x,deckY+.065,z,r*.52,r*.57,.045,bronze,16);
  kit.cyl(root,x,deckY+.61,z,r,r,.045,'#5b625d',20);
}

function bench(kit,root,s) {
  const vertical=s.back!==0;
  const face=s.back || -1;
  kit.box(root,s.x,deckY+.17,s.z,s.w-.075,.32,s.d-.075,teak);
  const sections=Math.max(2,Math.round(Math.max(s.w,s.d)/.92));
  for(let i=0;i<sections;i++){
    const x=s.x+(vertical?0:-s.w/2+s.w*(i+.5)/sections);
    const z=s.z+(vertical?-s.d/2+s.d*(i+.5)/sections:0);
    const w=vertical?s.w-.14:s.w/sections-.05,d=vertical?s.d/sections-.05:s.d-.14;
    kit.solid(root,cushionGeometry(w,.16,d,.055),linen,x,deckY+.39,z);
    const back=kit.solid(root,cushionGeometry(vertical?.19:w,.43,vertical?d:.19,.055),piping,
      x+(vertical?face*.32:0),deckY+.63,z+(vertical?0:-.32));
    if(vertical) back.rotation.z=face*.075; else back.rotation.x=-.075;
  }
}

function outdoorDining(kit,root) {
  const [x,z]=dining;
  for(const side of [-1,1]) {
    kit.box(root,x+side*.79,deckY+.39,z,.070,.75,1.03,bronze);
    kit.box(root,x+side*.79,deckY+.12,z,.29,.055,1.01,bronze);
  }
  kit.box(root,x,deckY+.775,z,2.23,.09,1.13,'#c9c7bb');
  const chairPlace=(dx,dz,yaw)=>{
    const chair=place(root,'Woven dining chair',x+dx,deckY,z+dz,yaw);
    for(const a of [-.237,.237]){
      for(const b of [-.207,.207]) kit.box(chair,a,.242,b,.034,.47,.034,bronze);
      kit.box(chair,a,.613,-.053,.031,.032,.437,bronze);
      kit.box(chair,a,.536,.116,.032,.169,.032,bronze);
    }
    kit.solid(chair,cushionGeometry(.449,.07,.451,.044),'#b8a48a',0,.468,0);
    for(let i=0;i<5;i++) kit.box(chair,0,.537+i*.049,.206,.45,.031,.03,teak);
  };
  for(const dx of [-.72,0,.72]){chairPlace(dx,.82,0);chairPlace(dx,-.82,Math.PI);}
  for(const s of [-1,1])chairPlace(s*1.31,0,s*Math.PI/2);
}

function outdoorKitchen(kit,root) {
  const [x,z]=plan(811,469),floor=deckY;
  // Twin stone worktops occupy the service edge drawn beside the dining and
  // lounge areas. The back counter turns outwards toward the terrace bar.
  kit.box(root,x,floor+.44,z,1.03,.85,4.1,'#796e5f');
  kit.box(root,x,floor+.91,z,1.12,.12,4.20,'#b4ad9c');
  for(let i=0;i<6;i++){
    kit.box(root,x-.524,floor+.47,z+(i-2.5)*.65,.032,.71,.60,i%2?'#7e746a':'#6e665e');
    kit.box(root,x-.547,floor+.68,z+(i-2.5)*.65,.024,.024,.18,bronze);
  }
  kit.box(root,x,floor+.978,z-.90,.70,.022,.82,basalt);
  for(const dx of [-.15,.15])for(const dz of [-.18,.18])
    kit.cyl(root,x+dx,floor+.995,z-.90+dz,.105,.105,.012,'#4c5351',16);
  kit.box(root,x,floor+.977,z+.88,.67,.018,.77,'#555e5b');
  kit.box(root,x,floor+.989,z+.88,.56,.009,.65,'#303a39');
  kit.beam(root,[x+.37,floor+.96,z+.84],[x+.37,floor+1.27,z+.84],.022,'#9c9f92');
  kit.beam(root,[x+.37,floor+1.27,z+.84],[x+.09,floor+1.27,z+.84],.021,'#9c9f92');
  const [bx,bz]=plan(780,407);
  kit.box(root,bx,floor+.49,bz,.71,.97,3.98,'#6a665e');
  kit.box(root,bx-.08,floor+1.01,bz,.98,.105,4.09,'#b7ad99');
  for(let i=0;i<4;i++){
    const sz=bz+(i-1.5)*.86,sx=bx-.77;
    const seat=kit.solid(root,cushionGeometry(.42,.095,.41,.06),'#896e52',sx,floor+.72,sz);
    seat.rotation.y=.03*(i%2);
    for(const side of [-1,1]){
      kit.box(root,sx+side*.162,floor+.36,sz,.025,.68,.31,bronze);
      kit.box(root,sx+side*.143,floor+.23,sz,.027,.032,.32,'#ae9669');
    }
  }
}

function infinityGarden(kit,root) {
  addPoolGarden(root);
  // Low-iron sheets on the projecting return are visible predominantly at
  // their green edge. The transparent span leaves the water and city view open.
  const start=plan(662,647),end=plan(782,647),length=end[0]-start[0];
  const glass=new THREE.MeshStandardMaterial({color:'#b2dcd4',roughness:.15,metalness:.08,
    transparent:true,opacity:.16,depthWrite:false,side:THREE.DoubleSide});
  for(let i=0;i<4;i++){
    const cx=start[0]+length*(i+.5)/4;
    const panel=new THREE.Mesh(new THREE.BoxGeometry(length/4-.022,1.03,.025),glass);
    panel.position.set(cx,deckY+.525,start[1]);root.add(panel);
    kit.box(root,cx,deckY+1.04,start[1],length/4-.03,.017,.029,'#a9bdb1');
    for(const side of [-1,1]) kit.box(root,cx+side*length*.082,deckY+.06,start[1],.045,.134,.075,bronze);
  }
}

// The published terrace photograph shows a twin pair of feather palms. Each
// compound leaf is a single mesh with a curved rib and paired tapered pinnae.
function featherPalm(kit,root,x,z,height,angle) {
  const trunk=place(root,'Pool feather palm',x,deckY,z,angle);
  const segments=4,lean=.60;
  const pos=(i)=>[lean*(i/segments)**1.4,height*i/segments,.13*Math.sin(i/segments*Math.PI)];
  for(let i=0;i<segments;i++){
    const a=pos(i),b=pos(i+1);
    kit.beam(trunk,a,b,.135-.014*i,'#8d8471');
    for(let j=1;j<6;j++){
      const t=j/6;
      kit.cyl(trunk,a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t,
        .141-.014*i,.139-.014*i,.033,'#aaa18a',8);
    }
  }
  const p=[],c=[],indices=[],green=new THREE.Color();
  const vertex=(px,py,pz,color,shade)=>{
    const idx=p.length/3; p.push(px,py,pz);
    green.set(color).multiplyScalar(shade);c.push(green.r,green.g,green.b);
    return idx;
  };
  for(let k=0;k<13;k++){
    const theta=k*2.40+.12*Math.sin(k);
    const dx=Math.cos(theta),dz=Math.sin(theta),length=height*(.53+.094*Math.sin(k*3.2));
    const up=.38+.35*(k%3);
    const rib=(u)=>[lean+dx*length*u,height+Math.sin(u*2.8)*up-u*u*.85,dz*length*u];
    kit.beam(trunk,rib(0),rib(.32),.028,'#a9a05e');
    kit.beam(trunk,rib(.32),rib(.69),.019,'#b1a964');
    kit.beam(trunk,rib(.69),rib(1),.012,'#a6a05a');
    for(let j=1;j<19;j++){
      const u=j/19, [bx,by,bz]=rib(u),width=(.18+.52*Math.sin(u*Math.PI))*(height/5);
      for(const side of [-1,1]){
        const ex=bx+dx*.27-dz*width*side,ez=bz+dz*.27+dx*width*side;
        const a=vertex(bx-.06*dx,by,bz-.06*dz,'#689053',.87+.16*Math.sin(j));
        const b=vertex(bx+.07*dx,by+.028,bz+.07*dz,'#6f9552',1);
        const tip=vertex(ex,by-.22-.28*u,ez,'#668c48',1);
        indices.push(a,b,tip);
      }
    }
  }
  const geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(c,3));geo.setIndex(indices);geo.computeVertexNormals();
  const leaves=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({side:THREE.DoubleSide,vertexColors:true,roughness:.83}));
  leaves.castShadow=true;trunk.add(leaves);
}

function fireplace(kit,root) {
  const [x,z]=firepit;
  kit.box(root,x,deckY+.235,z,1.66,.45,.70,'#54483c');
  kit.box(root,x,deckY+.474,z,1.7,.066,.73,'#9d9585');
  kit.box(root,x,deckY+.512,z,1.30,.024,.30,'#252b2a');
  const basaltChip=new THREE.IcosahedronGeometry(1,0);
  for(let n=0;n<30;n++){
    const rock=kit.solid(root,basaltChip,n%3?'#4a4c46':'#68685e',
      x-.59+.119*(n%11),deckY+.526,z+.072*Math.sin(n*2.37));
    rock.scale.set(.062,.032,.052);
  }
  const fire=new THREE.Group();fire.name='Hillside terrace fire';root.add(fire);
  const flames=new THREE.ShaderMaterial({
    uniforms:{t:{value:0}},transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`varying vec2 flameUv;void main(){flameUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform float t;varying vec2 flameUv;void main(){
      float x=flameUv.x*24.;float f=.48+.18*sin(x*2.4+t*3.)+.18*sin(x*4.6-t*2.)+.14*sin(x*1.6+t*.9);
      float alpha=1.-smoothstep(f*.55,f,flameUv.y+.12);
      vec3 c=mix(vec3(1.,.81,.23),vec3(1.,.21,.02),smoothstep(.03,.57,flameUv.y));
      gl_FragColor=vec4(c,alpha*.89);
      #include <colorspace_fragment>
    }`});
  const ribbon=new THREE.Mesh(new THREE.PlaneGeometry(1.21,.35),flames);
  ribbon.position.set(x,deckY+.715,z);fire.add(ribbon);
  const motion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  ribbon.onBeforeRender=()=>{flames.uniforms.t.value=motion?.matches?0:performance.now()*.001;};
  fire.visible=false;
  root.userData.setFire=on=>{fire.visible=Boolean(on);};
}

export function addHillsideTerrace(kit,plot) {
  const root=kit.cutaway(plot,'Hillside · terrace');
  patioFloor(root,residencePlatformOutline,[poolOutline,innerCourtWater],.163,honedLimestone(.72));
  const water=waterMaterial(plot.position);
  waterSheet(root,poolOutline,water);waterSheet(root,innerCourtWater,water);
  fascia(kit,root,[...poolOutline,poolOutline[0]],-1.2,deckY-.018,'#27516b');
  fascia(kit,root,wetEdge,-.4,deckY-.019,'#396777');
  for(let i=1;i<wetEdge.length;i++) strip(kit,root,wetEdge[i-1],wetEdge[i],deckY-.004,.065,.038,'#a0c7c6');
  for(let i=wetEdge.length;i<=poolOutline.length;i++) {
    strip(kit,root,poolOutline[i-1],poolOutline[i%poolOutline.length],deckY-.004,.105,.035,stoneEdge);
  }
  timberPier(kit,root,325,480,456,502);
  timberPier(kit,root,589,631,456,554);
  timberPier(kit,root,663,751,553,614);
  for(const p of beds) sunBed(kit,root,...p);
  sunBed(kit,root,...secondPier,true);
  for(const p of beds) sideTable(kit,root,p[0]+1.17,p[1]-.39,.265);
  for(let j=0;j<4;j++){
    for(const [ix,w] of [[560,.63],[579,.29]]) {
      const [x,z]=plan(ix,475+j*19);
      kit.box(root,x,.124,z,w,.185,.71,'#d5d5c9');
    }
  }
  const [px,pz]=palm;
  kit.box(root,px,.096,pz,1.74,.31,1.74,'#746957');
  kit.box(root,px,.257,pz,1.56,.045,1.56,'#554a37');
  featherPalm(kit,root,px-.28,pz,6.22,1.72);
  featherPalm(kit,root,px+.26,pz-.18,5.30,-.68);
  infinityGarden(kit,root);
  outdoorDining(kit,root); outdoorKitchen(kit,root);
  for(const s of terraceSeats){
    const g=place(root,'Outdoor canvas sofa',s.p[0],0,s.p[1],s.yaw);
    bench(kit,g,{x:0,z:0,w:s.w,d:s.d,back:-1});
  }
  for(const s of pitBenches) bench(kit,root,s);
  const [coffeeX,coffeeZ]=plan(744,515);
  sideTable(kit,root,coffeeX,coffeeZ,.42);
  sideTable(kit,root,firepit[0]-1.15,firepit[1]+.58,.22);
  fireplace(kit,root);
  return root;
}
