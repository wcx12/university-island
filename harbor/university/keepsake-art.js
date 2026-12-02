import * as THREE from 'three';

const ink = '#254b49', cream = '#fff1cc', teal = '#47796c', wood = '#9a6846', brass = '#d6a45a';
const font = '"Microsoft YaHei","PingFang SC",Arial,sans-serif';
export const furniturePlots = [
  {site:'home',x:-11.65,z:-3.48,halfX:1.625,halfZ:.235},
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
  const {group,plank,build}=furniture(scene,stop.x+plot.x,stop.z+plot.z,'Home · media wall');
  const walnut='#544338', charcoal='#2b2928', basalt='#47423f', bronze='#827263';
  // The office photograph in MASS Beverly's Hillside book (pp. 54–55) has
  // a display let into full-height dark timber panels. Its island counterpart
  // carries the old profiles, with the stamped postcard resting on the ledge.
  plank(0,1.69,-.194,3.25,3.02,.082,walnut);
  const veneer=print(group,3.248,3.014,0,1.69,-.148);
  veneer.paint((ctx,w,h)=>{
    const boards=6;
    for(let i=0;i<boards;i++) {
      const left=i*w/boards, width=w/boards;
      ctx.fillStyle=['#665143','#604b3e','#584638'][i%3];
      ctx.fillRect(left,0,width+1,h);
      ctx.save();ctx.beginPath();ctx.rect(left,0,width,h);ctx.clip();
      for(let j=-7;j<width+7;j+=2) {
        ctx.beginPath();
        const seed=i*19+j*.29;
        for(let y=0;y<=h+8;y+=8) {
          const x=left+j+2.9*Math.sin(y*.009+seed*.13)+1.15*Math.sin(y*.024+seed);
          if(y===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
        }
        ctx.lineWidth=.6+(Math.cos(seed*2.32)+1)*.42;
        ctx.strokeStyle=j%3?'rgba(48,35,28,.35)':'rgba(187,148,109,.28)';
        ctx.stroke();
      }
      ctx.restore();ctx.fillStyle='#332c27';ctx.fillRect(left,0,1.7,h);
    }
  });
  const woodMap=veneer.face.material.map;
  veneer.face.material.dispose();
  veneer.face.material=new THREE.MeshStandardMaterial({map:woodMap,roughness:.65});
  veneer.face.receiveShadow=true;
  // The thin reveal around the glass stays visible even at a grazing angle.
  plank(0,1.91,-.119,2.325,1.33,.05,charcoal);
  plank(0,1.91,-.087,2.288,1.29,.018,'#171a19');
  const screen=print(group,2.25,1.255,0,1.91,-.074);
  plank(0,.27,-.08,3.08,.18,.28,charcoal);
  plank(0,.576,-.005,3.22,.455,.43,walnut);
  for(let i=0;i<4;i++) {
    plank(-1.205+i*.803,.571,.21,.788,.422,.026,['#615044','#58493f'][i%2]);
  }
  plank(0,.821,0,3.25,.036,.47,basalt);
  for(const [i,color] of ['#796b5c','#d3cab9','#363a38'].entries()) {
    plank(-.99,.858+i*.029,.038,.49-i*.034,.028,.247,color);
  }
  plank(.76,.849,.089,.34,.016,.234,bronze);
  const postcard=print(group,.30,.19,.76,.859,.089,-Math.PI/2);
  build(.55);
  // Two small editorial models on the same ledge: graph beads and registered point sets.
  const models=[new THREE.Group(),new THREE.Group()];
  for(const model of models){group.add(model);model.position.set(-.21,.86,.015);}
  const dot=new THREE.SphereGeometry(.036,10,8);
  function bead(parent,x,y,z,col){
    const m=new THREE.Mesh(dot,new THREE.MeshStandardMaterial({color:col,roughness:.6}));m.position.set(x,y,z);parent.add(m);return m.position;
  }
  const nodes=[[0,.05,.11],[-.23,.17,.03],[.17,.30,.01],[.32,.09,.06],[-.17,.33,-.03]].map(([x,y,z])=>bead(models[0],x,y,z,'#d3a85e'));
  for(const [i,j] of [[0,1],[0,2],[1,4],[2,3],[2,4]]){
    const d=nodes[j].clone().sub(nodes[i]);const rod=new THREE.Mesh(new THREE.CylinderGeometry(.011,.011,d.length(),7),new THREE.MeshStandardMaterial({color:'#7b9e91'}));
    rod.position.copy(nodes[i]).lerp(nodes[j],.5);rod.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());models[0].add(rod);
  }
  for(let i=0;i<14;i++){const x=(i%5)*.10-.20,y=.055+Math.floor(i/5)*.095+Math.sin(i*2)*.03,z=.09*Math.sin(i);
    bead(models[1],x,y,z,'#d09868');bead(models[1],x+.042,y+.028,z-.034,'#508b89');}
  function showEdition(edition,lang) {
    models.forEach((model,i)=>{model.visible=i===(edition.date.startsWith('2024')?0:1);});
    const info=edition[lang], accent=edition.date.startsWith('2024') ? '#9dbcb5' : '#d1ae8c';
    screen.paint((ctx,w,h)=> {
      ctx.fillStyle='#192020';ctx.fillRect(0,0,w,h);
      type(ctx,'wcx12 / README.md',32,42,23,'#e4e2da',w-64);
      ctx.fillStyle='#485654';ctx.fillRect(32,64,w-64,2);
      type(ctx,edition.date+'    '+info.term,32,113,29,accent,w-64);
      type(ctx,info.title,32,173,43,'#f1eee4',w-64,600);
      const words=edition.quote.split(' '); let line='', y=226;
      ctx.font='400 22px '+font; ctx.fillStyle='#cfcec6';
      for(const word of words) {
        if (line && ctx.measureText(line+' '+word).width>w-64) {
          ctx.fillText(line,32,y); y+=30; line='';
        }
        line+=(line?' ':'')+word;
      }
      if(line) ctx.fillText(line,32,y);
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
