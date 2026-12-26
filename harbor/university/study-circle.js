import * as THREE from 'three';
import {batchStatic} from '../batch.js';

// The head marks are also the photographic sight lines. The chairs are set
// back from those marks to leave room for knees underneath the original desk.
export const studySeats=[
  {x:-2.70,z:.10,yaw:1.88,lean:.266,turn:-.55,dip:.075,coat:'#b65b46',rib:'#853f35',hair:'#483634',skin:'#cd9272'},
  {x:-.18,z:.68,yaw:-2.28,lean:.185,turn:.805,dip:.126,coat:'#42727b',rib:'#2c4c59',hair:'#312d31',skin:'#dfae86'},
  {x:-1.08,z:-1.47,yaw:-.08,lean:.115,turn:-.24,dip:.19,coat:'#bb833e',rib:'#875431',hair:'#593b31',skin:'#d59f79'},
];
const floor=.328,top=1.275;
const sheets=[[-.62,.092,.25],[.43,-.04,-.31]];
const coffee='#654736',wood='#a77651',cream='#ebdaba',graphite='#35393d';
const tau=Math.PI*2;
function group(parent,label,x,y,z,yaw=0){
  const pivot=new THREE.Group();pivot.name=label;pivot.position.set(x,y,z);
  pivot.rotation.y=yaw;parent.add(pivot);return pivot;
}

// Tapered cross-sections with a slight fore/aft shift let the lap, shoulders
// and chin have their own outlines. One material batch for the plain colours.
function lathe(rings,segments=10,lane=-1){
  const positions=[],indices=[],uv=[],shades=[];
  const stride=segments+1;
  const base=rings[0][0],height=rings.at(-1)[0]-base;
  for(const [row,[y,rx,rz,dz=0,shade=1]] of rings.entries()){
    for(let i=0;i<=segments;i++){
      const angle=(i/segments-.5)*tau;
      positions.push(rx*Math.sin(angle),y,rz*Math.cos(angle)+dz);
      const k=row*stride+i;
      if(row&&i<segments)indices.push(k-stride,k-stride+1,k,k,k-stride+1,k+1);
      const u=i/segments;
      uv.push(lane<0?u:(lane+u)/3,(y-base)/height);
      shades.push(shade,shade,shade);
    }
  }
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geo.setAttribute('color',new THREE.Float32BufferAttribute(shades,3));
  geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geo.setIndex(indices);geo.computeVertexNormals();
  // The two seam columns have different UVs, but share the same normal.
  const normal=geo.attributes.normal,a=new THREE.Vector3(),b=new THREE.Vector3();
  for(let i=0;i<normal.count;i+=stride){
    a.fromBufferAttribute(normal,i).add(b.fromBufferAttribute(normal,i+segments)).normalize();
    normal.setXYZ(i,a.x,a.y,a.z);normal.setXYZ(i+segments,a.x,a.y,a.z);
  }
  return geo;
}
function panel(width,height,paint){
  const c=document.createElement('canvas');c.width=width;c.height=height;
  paint(c.getContext('2d'),width,height);
  const map=new THREE.CanvasTexture(c);
  map.colorSpace=THREE.SRGBColorSpace;map.anisotropy=2;return map;
}
function stroke(g,ink,width,...points){
  g.beginPath();g.strokeStyle=ink;g.lineWidth=width;g.lineCap='round';g.lineJoin='round';
  g.moveTo(...points[0]);for(const pt of points.slice(1))g.lineTo(...pt);g.stroke();
}
function oval(g,fill,x,y,w,h){
  g.beginPath();g.ellipse(x,y,w,h,0,0,tau);g.fillStyle=fill;g.fill();
}
// A single small, wrapped portrait sheet. Brows, eyes and smiles stay on
// the cheek surface at all view angles, even at the far side of the table.
function faces(){
  return panel(960,192,g=>{
    for(const [i,{skin,hair}] of studySeats.entries()){
      g.save();g.fillStyle=skin;g.fillRect(i*320,0,320,192);
      g.translate(160+i*320,96);
      for(const side of [-1,1]){
        const x=side*22;
        oval(g,'#b94e4830',x*1.42,15,13,6);
        stroke(g,hair,3.7,[x-side*8,-21],[x,-23+(i===0?side*2:0)],[x+side*10,-21]);
        oval(g,'#f3d3b4',x,-5,6.5,4.6);
        oval(g,'#392b28',x+(i===2?-1.5:1),-5,4,5.5);
        oval(g,'#fbebce',x+1,-7,1.35,1.45);
        stroke(g,'#502e23',1.8,[x-side*7,-6],[x,-9],[x+side*8,-7]);
        if(i===2){
          g.beginPath();g.ellipse(x,-4,16,13,0,0,tau);
          g.strokeStyle='#594039';g.lineWidth=2.65;g.stroke();
          stroke(g,'#594039',2.2,[x+side*16,-8],[x+side*55,-9]);
        }
      }
      if(i===2)stroke(g,'#594039',2.4,[-6,-6],[0,-7],[6,-6]);
      stroke(g,'#a9684e',1.7,[-4,12],[0,14],[4,13]);
      stroke(g,'#743f35',2.45,[-9,29],[0,31],[9,i===1?30:26]);
      g.restore();
    }
  });
}

function details(){
  const round=new THREE.SphereGeometry(1,8,5),small=new THREE.IcosahedronGeometry(1,0);
  const palette=new Map();
  function put(parent,geo,color,x,y,z){
    if(!palette.has(color))palette.set(color,new THREE.MeshStandardMaterial({color,roughness:.97}));
    const mesh=new THREE.Mesh(geo,palette.get(color));
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function soft(parent,x,y,z,w,h,d,color,smallPart=false){
    const mesh=put(parent,smallPart?small:round,color,x,y,z);
    mesh.scale.set(w,h,d);return mesh;
  }
  const faceInk=new THREE.MeshStandardMaterial({map:faces(),roughness:1,vertexColors:true});
  return {put,soft,faceInk};
}

function portrait(parent,tools,seat,i){
  const {put,soft,faceInk}=tools,{turn,dip,skin,hair}=seat;
  const head=group(parent,'student '+i+' · head',0,1.705,.015,turn);
  head.rotation.order='YXZ';head.rotation.x=dip;
  const face=put(head,lathe([
    [-.19,.001,.001,.043,.64],[-.19,.031,.035,.043,.69],[-.162,.086,.079,.043,.82],[-.113,.131,.116,.021],
    [-.049,.157,.144,.008],[.025,.16,.156,.003],[.106,.145,.135,0,.96],[.17,.089,.09,0,.76],[.19,.006,.007],
  ],16,i),'#ffffff',0,0,0);
  face.material=faceInk;
  for(const side of [-1,1]){
    soft(head,.156*side,-.018,.001,.032,.05,.034,skin);
    soft(head,.178*side,-.016,.007,.011,.027,.021,'#b6765f',true);
    soft(head,side*.145,.049,-.065,.037,.096,.089,hair).rotation.x=.27;
  }
  soft(head,0,-.014,.15,.023,.037,.025,skin,true);
  soft(head,0,.061,-.073,.174,.147,.126,hair);
  soft(head,0,.137,-.008,.183,.104,.173,hair).rotation.z=i===0 ? .2 : -.12;
  const sheen=['#5a4037','#39333a','#6a4434'][i];
  for(let j=-2;j<=2;j++){
    const swept=i===1?-1:1;
    const lock=soft(head,j*.058,.132+.012*j*swept,.126-.012*j*j,
      .060,.061+.012*((j+2)%3),.046,Math.abs(j)===1?sheen:hair);
    lock.rotation.z=swept*(.55+.12*j);lock.rotation.x=-.14;
  }
  if(i===1){
    soft(head,.012,.109,-.187,.085,.079,.08,'#9e623e');
    soft(head,.018,.147,-.228,.112,.101,.108,hair).rotation.x=.4;
    for(const side of [-1,1])soft(head,side*.107,.023,-.128,.064,.111,.068,hair).rotation.z=side*.26;
  }else{
    const tuft=soft(head,i===2?-.026:.031,.206,0,.082,.049,.065,sheen);
    tuft.rotation.z=i===2?-.5:.3;
  }
}
function chairAndLegs(person,kit,tools,seat,i){
  const {box,beam}=kit,{soft}=tools;
  const trouser=['#454151','#3c4551','#57483f'][i];
  const back=-seat.lean;
  const seatTop=.788;
  const chair=group(person,'student '+i+' · chair',0,0,back-.016);
  const timber=i===1?'#926347':'#a06d48';
  box(chair,0,seatTop-.04,0,.57,.08,.50,timber);
  for(const side of [-1,1]){
    for(const z of [-.185,.185]){
      const a=[side*.253,floor+.005,z*1.17],b=[side*.217,.735,z];
      beam(chair,a,b,.025,graphite).name='student '+i+' · chair foot';
    }
    beam(chair,[side*.215,.73,-.194],[side*.215,1.17,-.289],.022,graphite);
    beam(chair,[side*.23,.545,-.204],[side*.23,.545,.196],.016,graphite);
  }
  for(const y of [1.005,1.128]){
    const slat=box(chair,0,y,-.257-(y-1)*.205,.563,.10,.039,wood);
    slat.rotation.x=-.19;
    for(const s of [-1,1])soft(chair,s*.212,y,-.282-(y-1)*.205,.011,.011,.007,coffee,true);
  }
  for(const side of [-1,1]){
    const x=side*.124,ax=side*(i===0 ? .152 : .14);
    const hip=[x,.85,back],knee=[side*.135,.845,back+.384];
    const az=back+.347+.068*side,ankle=[ax,.448,az];
    beam(person,hip,knee,.096,trouser);soft(person,...knee,.098,.097,.094,trouser);
    beam(person,knee,ankle,.079,trouser);
    const shoe=group(person,'student '+i+' · shoe',ax,floor,az+.055,side*.12);
    const foot=box(shoe,0,.018,.02,.153,.036,.277,cream);
    foot.name='student '+i+' · sole';
    soft(shoe,0,.078,.013,.082,.071,.153,i===2?'#65443a':'#485157');
    for(const z of [.044,.076])beam(shoe,[-.042,.14,z-.016],[.042,.137,z-.012],.006,cream);
  }
}
function arms(person,kit,tools,seat,i){
  const {beam}=kit,{soft}=tools,{skin,coat,rib}=seat;
  for(const s of [-1,1]){
    const shoulder=[s*.221,1.398,-seat.lean*.76];
    // One points to a sketch while the other two consider the route.
    const pondering=i===1&&s===1,pointing=i===0&&s===-1;
    const elbow=[s*(i===2 ? .303 : .315),1.365,.036+.048*i];
    const wrist=pondering?[.151,1.51,.156]:[s*.217,1.345,.312+.027*i+(pointing ? .042 : 0)];
    const palm=pondering?[.113,1.557,.159]:[s*.183,1.314,.39+.027*i+(pointing ? .042 : 0)];
    soft(person,...shoulder,.102,.103,.118,coat);
    beam(person,shoulder,elbow,.084,coat);
    soft(person,...elbow,.084,.084,.084,coat);
    beam(person,elbow,wrist,.064,coat);
    const cuff=elbow.map((n,k)=>.18*n+.82*wrist[k]);
    beam(person,cuff,wrist,.069,rib);
    const seam=elbow.map((n,k)=>.27*n+.73*wrist[k]);
    if(i===2)beam(person,seam,cuff,.067,cream);
    beam(person,wrist,palm,.038,skin);
    const hand=soft(person,...palm,.056,.039,.072,skin);
    hand.rotation.y=-s*.24;
    if(pondering){
      hand.rotation.x=-.73;
      beam(person,[.093,1.568,.168],[.090,1.607,.138],.016,skin);
    }else{
      const [x,y,z]=palm;
      soft(person,x-s*.043,y+.01,z+.024,.031,.018,.04,skin,true);
      if(pointing){
        const tip=[x-s*.039,1.298,z+.14];
        beam(person,[x,y,z+.033],tip,.019,skin);
        soft(person,...tip,.018,.018,.018,skin,true);
      }
    }
  }
}
function student(parent,kit,tools,seat,i){
  const {x,z,yaw,lean,coat,rib}=seat;
  const person=group(parent,'study circle · student '+i,x,0,z,yaw);
  chairAndLegs(person,kit,tools,seat,i);
  const seams=[
    [.794,.165,.105,-lean,.59],[.911,.211,.152,-lean,.78],[.964,.212,.151,-lean,.92],
    [1.018,.195,.146,-lean*.95,.84],[1.12,.19,.136,-lean*.95],
    [1.297,.23,.14,-lean*.86],[1.406,.251,.13,-lean*.76],
    [1.46,.18,.116,-lean*.64,.98],[1.47,.088,.09,-lean*.56,.78],
  ];
  tools.put(person,lathe(seams,12),coat,0,0,0);
  kit.beam(person,[0,1.396,-lean*.62],[0,1.605,0],.087,seat.skin);
  const collar=tools.soft(person,0,1.468,-lean*.56,.152,.052,.119,rib);
  collar.rotation.x=-.24;
  if(i===0||i===1){
    const hood=tools.soft(person,0,1.374,-lean*.75-.115,.187,.083,.116,i===1?'#4a8287':'#984838');
    hood.rotation.x=-.34;
    for(const s of [-1,1])kit.beam(person,[s*.056,1.45,.097-lean*.62],[s*.068,1.302,.157-lean*.84],.007,cream);
  }else{
    for(const s of [-1,1])kit.beam(person,[s*.112,1.431,.051-lean*.57],[0,1.34,.137-lean*.72],.021,cream);
  }
  portrait(person,tools,seat,i);arms(person,kit,tools,seat,i);
}

function ovalDesk(parent,kit,tools){
  const desk=group(parent,'study circle · worktop',-1.25,0,-.21);
  tools.put(desk,lathe([[.33,.388,.33,0,.63],[.383,.352,.31,0,.83],
    [.49,.17,.17],[1.058,.157,.154],[1.136,.437,.401,0,.59]],18),'#365550',0,0,0);
  tools.put(desk,lathe([[1.105,.0001,.0001,0,.59],[1.105,1.434,.975,0,.59],[1.137,1.491,1.016,0,.72],
    [1.19,1.518,1.032,0,.86],[1.221,1.518,1.032],[1.252,1.509,1.023],
    [top,1.48,1.003]],36),'#cea773',0,0,0);
  const grain=panel(512,320,(g,w,h)=>{
    g.fillStyle='#e1c496';g.fillRect(0,0,w,h);
    for(let i=0;i<105;i++){
      const y=i*3.09;
      g.beginPath();g.strokeStyle=i%3===0?'#70462c12':'#fff8cc29';g.lineWidth=1+.43*Math.sin(i*7);
      for(let x=0;x<=w;x+=8){
        const around=Math.exp(-Math.pow((x-128)/49,2)-Math.pow((y-126)/22,2));
        g.lineTo(x,y+Math.sin(.02*x+.23*i)*1.7+around*4.5*Math.sin(i*.19));
      }
      g.stroke();
    }
    for(const y of [59,116,173,230,287])stroke(g,'#62432535',.93,[0,y],[w,y+.19]);
    for(const [x,z,angle] of sheets){
      g.save();g.translate((.5+x/2.96)*w,(.5+z/2.006)*h);g.rotate(-angle);g.fillStyle='#70452638';
      g.fillRect(-43,-29,87,59);g.restore();
    }
  });
  const topMesh=kit.solid(desk,new THREE.CircleGeometry(1,36),cream,0,top,0);
  topMesh.rotation.x=-Math.PI/2;topMesh.scale.set(1.48,1.003,1);
  topMesh.material=new THREE.MeshStandardMaterial({map:grain,roughness:.98});
  topMesh.castShadow=false;
  for(const [i,[x,z,angle]] of sheets.entries()){
    const note=group(desk,'study circle · sheet '+i,x,top+.004,z,angle);
    kit.box(note,0,0,0,.486,.006,.354,'#fcf1d5');
    if(!i){
      const plot=[[-.16,.07],[-.055,-.1],[.161,.065],[.072,-.034]];
      for(const [a,b] of [[0,1],[1,2],[2,0],[1,3],[0,3]])kit.beam(note,
        [plot[a][0],.004,plot[a][1]],[plot[b][0],.004,plot[b][1]],.0036,'#6b817b');
      for(const [px,pz] of plot)kit.cyl(note,px,.006,pz,.012,.012,.004,'#495359',8);
    }else{
      for(let row=0;row<4;row++)kit.box(note,-.033+(row%2)*.025,.004,-.118+.042*row,.276+.024*row,.003,.007,'#7e95a4');
      const pen=group(note,'study circle · pencil',0,.019,.106,.11);
      kit.beam(pen,[-.20,0,0],[.193,0,0],.016,'#396069');
      kit.beam(pen,[.192,0,0],[.219,0,0],.016,'#bd8461');
      kit.cyl(pen,-.214,0,0,.016,.005,.03,'#d4a071',8).rotation.z=-Math.PI/2;
      kit.cyl(pen,-.234,0,0,.005,.001,.01,graphite,6).rotation.z=-Math.PI/2;
    }
  }
}
function grounding(parent,kit){
  const map=panel(256,256,(g,w,h)=>{
    function shade(x,z,rx,rz,alpha){
      g.save();g.translate((x+3.96)*w/5.4,(z+2.66)*h/4.6);g.scale(w/5.4*rx,h/4.6*rz);
      const fill=g.createRadialGradient(0,0,.23,0,0,1);
      fill.addColorStop(0,'rgba(52,36,29,'+alpha+')');
      fill.addColorStop(1,'rgba(52,36,29,0)');
      g.fillStyle=fill;g.fillRect(-1,-1,2,2);g.restore();
    }
    shade(-1.25,-.21,1.84,1.25,.27);shade(-1.25,-.21,.63,.56,.49);
    for(const {x,z,yaw,lean} of studySeats){
      shade(x-Math.sin(yaw)*lean,z-Math.cos(yaw)*lean,.63,.56,.29);
      shade(x+Math.sin(yaw)*.27,z+Math.cos(yaw)*.27,.46,.31,.18);
    }
  });
  const shadow=kit.solid(parent,new THREE.PlaneGeometry(5.4,4.6),graphite,-1.26,floor+.003,-.36);
  shadow.name='study circle · contact';
  shadow.rotation.x=-Math.PI/2;shadow.castShadow=shadow.receiveShadow=false;
  shadow.material=new THREE.MeshBasicMaterial({map,transparent:true,depthWrite:false,opacity:.74});
}

export function furnishStudy(kit,parent){
  const tools=details();
  grounding(parent,kit);ovalDesk(parent,kit,tools);
  for(const [i,seat] of studySeats.entries())student(parent,kit,tools,seat,i);
}

// At campus scale only the three silhouettes, the desk and the two sheets
// are legible. Share one untextured batch there, including on the minimap.
function silhouettes(kit,parent){
  const {box,cyl,solid}=kit;
  const ball=new THREE.IcosahedronGeometry(1);
  cyl(parent,-1.25,.72,-.21,.23,.28,.78,'#365550',8);
  cyl(parent,-1.25,1.19,-.21,1.51,1.48,.17,'#dab789',16).scale.z*=.68;
  for(const [x,z,angle] of sheets)
    box(parent,x-1.25,1.284,z-.21,.486,.011,.354,'#fcf1d5').rotation.y=angle;
  for(const {x,z,yaw,lean,skin,hair,coat} of studySeats){
    const body=group(parent,'',x,0,z,yaw);
    box(body,0,.57,-lean,.42,.48,.36,coffee);
    box(body,0,.755,-lean,.56,.08,.5,wood);
    box(body,0,.64,.16,.39,.58,.17,graphite);
    cyl(body,0,1.15,-lean*.78,.287,.215,.7,coat,7);
    solid(body,ball,skin,0,1.69,.025).scale.set(.194,.224,.17);
    solid(body,ball,hair,0,1.814,-.032).scale.set(.218,.148,.216);
    for(const s of [-1,1])box(body,s*.235,1.37,.12,.12,.13,.49,coat);
  }
}

export function studyCircle(kit,parent){
  const lod=new THREE.LOD(),near=new THREE.Group(),far=new THREE.Group();
  lod.name='study circle';
  parent.add(lod);lod.add(near,far);
  furnishStudy(kit,near);silhouettes(kit,far);
  batchStatic(near);batchStatic(far);
  // Keep these meshes out of the static district batch. A gap between the
  // two thresholds avoids swapping back and forth on a passing bicycle.
  near.visible=far.visible=false;
  lod.update=camera=>{
    const eye=camera.matrixWorld.elements,origin=lod.matrixWorld.elements;
    const span=camera.isOrthographicCamera ? (camera.top-camera.bottom)/camera.zoom :
      Math.hypot(eye[12]-origin[12]+1.25,eye[13]-origin[13]-1.35,eye[14]-origin[14]+.21);
    near.visible=span<(near.visible?48:42);
    far.visible=!near.visible;
  };
}
