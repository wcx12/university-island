import * as THREE from 'three';

const ink = '#254b49', cream = '#fff1cc', teal = '#47796c', wood = '#9a6846', brass = '#d6a45a';
const font = '"Microsoft YaHei","PingFang SC",Arial,sans-serif';
export const furniturePlots = [
  {site:'home',x:3.60,z:2.22,halfX:1.43,halfZ:.60},
  {site:'library',x:6.72,z:2.74,halfX:1.55,halfZ:.53},
];

function type(ctx, value, x, y, size, color, width, weight = 600) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.fillText(value,x,y,width);
}

// Each piece of furniture is one instanced draw. Only printed surfaces and
// the slip that physically rises from the catalogue move independently.
function furniture(scene, x, z, name) {
  const group = new THREE.Group();
  group.name = name;
  group.position.set(x,0,z);
  scene.add(group);
  const planks = [];
  const plank = (x,y,z,w,h,d,color,tilt=0) => planks.push({x,y,z,w,h,d,color,tilt});
  function build(roughness=.88) {
    const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial({roughness}), planks.length);
    const pose = new THREE.Object3D();
    for (const [i,p] of planks.entries()) {
      pose.position.set(p.x,p.y,p.z); pose.scale.set(p.w,p.h,p.d); pose.rotation.x=p.tilt;
      pose.updateMatrix(); mesh.setMatrixAt(i,pose.matrix); mesh.setColorAt(i,new THREE.Color(p.color));
    }
    mesh.castShadow = mesh.receiveShadow = true;
    group.add(mesh);
    return mesh;
  }
  return {group,plank,build};
}

function print(parent, width, height, x,y,z, tilt = 0) {
  const paper = document.createElement('canvas');
  paper.width=640; paper.height=Math.round(640*height/width);
  const ctx=paper.getContext('2d');
  const map = new THREE.CanvasTexture(paper);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({map,toneMapped:false}));
  face.position.set(x,y,z); face.rotation.x=tilt;
  parent.add(face);
  return {face,paint(draw) {
    ctx.save(); draw(ctx,paper.width,paper.height); ctx.restore(); map.needsUpdate=true;
  }};
}

function ring(ctx, x, y, radius, color) {
  ctx.strokeStyle=color; ctx.lineWidth=3;
  ctx.beginPath(); ctx.arc(x,y,radius,0,Math.PI*2); ctx.stroke();
}

function postcardPrint(ctx,w,h,t,stamps) {
  ctx.fillStyle='#faeac8'; ctx.fillRect(0,0,w,h);
  for(let x=-10;x<w;x+=32) {
    ctx.fillStyle = (x+10)%64===0 ? '#ad6047' : teal;
    ctx.beginPath(); ctx.moveTo(x,0);ctx.lineTo(x+15,0);ctx.lineTo(x+4,10);ctx.lineTo(x-11,10);ctx.fill();
  }
  type(ctx,t('University Island','大学岛明信片'),25,67,40,ink,430);
  type(ctx,'POSTCARD',448,63,27,teal,167);
  const centers=[w*.28,w*.72];
  for(const [i,cx] of centers.entries()) {
    const cy=h*.54, size=h*.19, color = stamps[i] ? (i?'#276863':'#ae543c') : '#9b8f71';
    ctx.setLineDash(stamps[i]?[]:[8,6]); ring(ctx,cx,cy,size,color); ctx.setLineDash([]);
    ctx.textAlign='center';
    if(stamps[i]) {
      ring(ctx,cx,cy,size-6,color); ctx.fillStyle=color;
      ctx.save();ctx.translate(cx,cy);ctx.scale(size/40,size/40);
      ctx.beginPath();
      if (i) {
        ctx.moveTo(-24,0);ctx.quadraticCurveTo(-7,-21,12,-6);ctx.lineTo(24,-16);
        ctx.lineTo(24,14);ctx.lineTo(12,6);ctx.quadraticCurveTo(-8,21,-24,0);
      } else {
        ctx.moveTo(-15,17);ctx.quadraticCurveTo(-28,2,-12,-12);ctx.lineTo(-10,-3);
        ctx.quadraticCurveTo(0,-14,0,-26);ctx.quadraticCurveTo(14,-13,12,-2);ctx.lineTo(19,-9);
        ctx.quadraticCurveTo(33,22,4,24);ctx.closePath();
      }
      ctx.fill(); ctx.restore();
    } else type(ctx,t('Open','待盖'),cx,cy+9,25,color,100);
    type(ctx,i?t('Mala Yufu','麻辣渔夫'):t('Huo Lu Huo','火炉火'),cx,h-20,30,color,w*.38);
  }
}

export function createDesk(scene,stop,t) {
  const plot=furniturePlots[0];
  const {group,plank,build}=furniture(scene,stop.x+plot.x,stop.z+plot.z,'Home · profile desk');
  const lacquer='#843d34', rosewood='#542f2d', gilt='#dcb778', jade='#3e756a', ivory='#dddbbb';
  // Bracket feet, a recessed jade top and a carved apron face the open veranda.
  for(const x of [-1.18,1.18]) for(const z of [-.41,.41]) {
    plank(x,.66,z,.145,.79,.145,lacquer);
    plank(x,.32,z,.18,.20,.18,rosewood);
    plank(x,.283,z,.20,.036,.20,gilt);
    plank(x,.213,z,.23,.067,.21,rosewood);
    plank(x,.88,z,.195,.15,.18,rosewood);
    plank(x,.90,z,.20,.036,.19,gilt);
  }
  for(const side of [-1,1]) {
    plank(side*1.18,.40,0,.075,.09,.86,rosewood);
    plank(side*1.18,.425,0,.081,.023,.86,gilt);
  }
  plank(0,.95,-.41,2.47,.205,.10,rosewood);
  plank(0,1.044,0,2.75,.12,1.105,rosewood);
  plank(0,1.094,0,2.84,.037,1.17,gilt);
  plank(0,1.136,0,2.86,.055,1.20,lacquer);
  plank(0,1.166,0,2.70,.018,1.05,ivory);
  plank(0,1.179,-.005,2.54,.013,.91,'#719b88');
  const apron=new THREE.Shape();
  apron.moveTo(-1.27,1.022); apron.lineTo(1.27,1.022); apron.lineTo(1.27,.704);
  apron.quadraticCurveTo(1.10,.68,1.04,.821); apron.bezierCurveTo(.98,.907,.82,.90,.68,.876);
  apron.quadraticCurveTo(.39,.834,.33,.895); apron.quadraticCurveTo(.11,.942,0,.861);
  apron.quadraticCurveTo(-.11,.942,-.33,.895); apron.quadraticCurveTo(-.39,.834,-.68,.876);
  apron.bezierCurveTo(-.82,.90,-.98,.907,-1.04,.821); apron.quadraticCurveTo(-1.10,.68,-1.27,.704);
  apron.closePath();
  const apronMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(apron,{depth:.085,bevelThickness:.012,bevelSize:.012,bevelSegments:1,curveSegments:5}),
    new THREE.MeshStandardMaterial({color:lacquer,roughness:.53}));
  apronMesh.position.z=.387; apronMesh.castShadow=apronMesh.receiveShadow=true; group.add(apronMesh);
  for(const x of [-.99,-.70,0,.70,.99]) plank(x,.958,.49,.081,.047,.014,gilt);
  plank(0,1.007,.49,2.46,.018,.015,gilt);
  plank(-.20,1.218,-.22,.76,.067,.39,rosewood);
  plank(-.20,1.254,-.22,.65,.026,.31,gilt);
  plank(-.20,1.42,-.255,.19,.34,.14,jade);

  // The printed face and all bezel layers share the display's local axes.
  // Offsetting the glass along its normal keeps it in front of the entire tilted panel.
  const display=new THREE.Group();
  display.position.set(-.20,2.05,-.20); display.rotation.x=-.255; group.add(display);
  const tilt=display.rotation.x, sin=Math.sin(tilt), cos=Math.cos(tilt);
  function bezel(depth,width,height,thickness,color) {
    plank(display.position.x,display.position.y-depth*sin,display.position.z+depth*cos,width,height,thickness,color,tilt);
  }
  bezel(0,2.22,1.22,.14,rosewood);
  bezel(.077,2.19,1.19,.020,gilt);
  bezel(.091,2.12,1.12,.012,'#1d4440');
  const screen=print(display,2.03,1.035,0,0,.109);
  plank(-.24,1.210,.243,1.29,.046,.40,rosewood);
  plank(-.24,1.236,.243,1.24,.016,.35,'#46665c');
  for(let j=0;j<3;j++) for(let i=0;i<9;i++) {
    plank(-.77+i*.132,1.253,.135+j*.099,.103,.018,.057,ivory);
  }
  plank(.995,1.210,.257,.58,.039,.49,gilt);
  const postcard=print(group,.53,.43,.995,1.239,.257,-Math.PI/2);
  build(.55);
  function showEdition(edition,lang) {
    const info=edition[lang], accent=edition.date.startsWith('2024') ? teal : '#995b42';
    screen.paint((ctx,w,h)=> {
      ctx.fillStyle='#fff0d2';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=accent;ctx.fillRect(0,0,w,54);
      type(ctx,'wcx12 / README.md',25,38,27,cream,w-50);
      type(ctx,edition.date+'    '+info.term,25,108,34,accent,w-50);
      type(ctx,info.title,25,175,48,ink,w-50,700);
      const words=edition.quote.split(' '); let line='', y=225;
      ctx.font='500 21px '+font; ctx.fillStyle='#52655a';
      for(const word of words) {
        if (line && ctx.measureText(line+' '+word).width>w-52) {
          ctx.fillText(line,25,y); y+=29; line='';
        }
        line+=(line?' ':'')+word;
      }
      if(line) ctx.fillText(line,25,y);
    });
  }
  function paintCard(stamps) {postcard.paint((ctx,w,h)=>postcardPrint(ctx,w,h,t,stamps));}
  function showCard(stamps) {screen.paint((ctx,w,h)=>postcardPrint(ctx,w,h,t,stamps));}
  return {group,screen:screen.face,card:postcard.face,showEdition,showCard,paintCard};
}

export function createCatalogue(scene,stop,t,topics) {
  const plot=furniturePlots[1];
  const {group,plank,build}=furniture(scene,stop.x+plot.x,stop.z+plot.z,'Library · reading catalogue');
  plank(0,.34,0,3.05,.19,1.04,wood); plank(0,.83,0,2.92,.95,.95,'#a5704e');
  plank(0,1.35,0,3.10,.12,1.04,'#d3aa79');
  for(const x of [-.71,.71]) {
    plank(x,.84,.492,1.33,.78,.08,'#c58a5e');plank(x,.77,.57,.43,.075,.08,brass);
  }
  plank(0,1.432,-.18,2.58,.04,.16,ink);
  build();
  const slip = new THREE.Group();
  slip.position.set(0,1.26,-.19);
  slip.rotation.x = -.12;
  group.add(slip);
  const front=print(slip,2.46,1.29,0,0,.003);
  const back=print(slip,2.46,1.29,0,0,-.003);
  back.face.rotation.y = Math.PI;
  const memory=t(stop.en,stop.zh);
  back.paint((ctx,w,h) => {
    ctx.fillStyle='#f8e7bc'; ctx.fillRect(0,0,w,h);
    ctx.fillStyle='#985640'; ctx.fillRect(0,0,w,44);
    type(ctx,memory.category,24,31,25,cream,w-48);
    const text=memory.intro;
    const words=text.includes(' ') ? text.match(/\S+\s*/g) : Array.from(text);
    let line='', y=88;
    const size=t(30,37);
    ctx.font='500 '+size+'px '+font; ctx.fillStyle=ink;
    for (const word of words) {
      if (line && ctx.measureText((line+word).trimEnd()).width>w-52) {
        ctx.fillText(line.trimEnd(),26,y); y+=size+6; line='';
      }
      line+=word;
    }
    if (line) ctx.fillText(line.trimEnd(),26,y);
    ctx.fillStyle='#b49e79'; ctx.fillRect(26,h-24,w-52,2);
  });
  const tabs = topics.map((topic,i) => {
    const tab=print(group,1.23,.38,i?.71:-.71,1.056,.551);
    tab.paint((ctx,w,h)=> {
      ctx.fillStyle='#f5ddb0';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#96693e';ctx.lineWidth=9;ctx.strokeRect(12,12,w-24,h-24);
      ctx.textAlign='center'; type(ctx,topic,w/2,h*.67,79,ink,w-48);
    });
    return tab.face;
  });
  function show(topic,result) {
    front.paint((ctx,w,h)=> {
      ctx.fillStyle='#fff1ce';ctx.fillRect(0,0,w,h);
      ctx.fillStyle=teal;ctx.fillRect(0,0,w,52);
      type(ctx,t('LIBRARY  /  SUBJECT INDEX','图书馆   /   主题索引'),20,37,26,cream,w-40);
      type(ctx,topic,28,128,47,ink,w-56);
      type(ctx,t('Read next','接着读'),27,203,30,'#936549',w-54);
      type(ctx,result,27,279,58,teal,w-54,700);
    });
  }
  return {group,slip,tabs,show};
}

export function createStudioCamera(scene,stop) {
  const {group,plank,build}=furniture(scene,stop.x-4.8,stop.z+.12,'TF-VPR camera');
  plank(0,1.68,0,.87,.50,.40,'#334e4d');
  plank(0,1.87,0,.88,.11,.41,'#acb3a3');
  plank(-.18,1.99,0,.32,.17,.29,'#334e4d');
  plank(.31,1.95,0,.11,.06,.12,brass);plank(.34,1.68,.20,.15,.41,.095,wood);
  const body=build();
  for(const [z,r,color] of [[.238,.211,ink],[.302,.177,'#a3afa0'],[.354,.138,'#416e73']]) {
    const lens=new THREE.Mesh(new THREE.CylinderGeometry(r,r,.075,14),new THREE.MeshStandardMaterial({color}));
    lens.position.set(.02,1.68,z);lens.rotation.x=Math.PI/2;
    group.add(lens);
  }
  return {group,body};
}

export function disposeKeepsake(group) {
  group.traverse(mesh => {
    if (!mesh.isMesh) return;
    mesh.geometry.dispose(); mesh.material.map?.dispose(); mesh.material.dispose();
    if (mesh.isInstancedMesh) mesh.dispose();
  });
  group.removeFromParent();
}
