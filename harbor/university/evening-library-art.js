import * as THREE from 'three';

const colors = { proof:'#497569', walk:'#a65c44', code:'#526a81' };
const font = '"Microsoft YaHei","PingFang SC",Arial,sans-serif';
const tilt = -.68;

// A standing card rack with visible rank slots and a pull-out shelf below.
// The entire timber-and-brass frame is drawn in a single instance batch.
function deskFrame() {
  const pieces=[];
  const plank=(x,y,z,w,h,d,tint,angle=0)=>pieces.push({x,y,z,w,h,d,tint,angle});
  for (const x of [-1.05,1.05]) for (const z of [-.39,.39]) {
    plank(x,.46,z,.12,.92,.12,'#715a47');
    plank(x,.08,z,.135,.12,.135,'#bc9456');
  }
  plank(0,.69,0,2.17,.16,.83,'#775744');
  plank(0,.76,.437,1.95,.10,.06,'#ab8054');
  for (const x of [-.63,.63]) plank(x,.76,.483,.19,.032,.04,'#d8b677');
  plank(0,.875,0,2.45,.13,1.10,'#9e7252');
  plank(0,.956,0,2.32,.045,1.003,'#be966c');
  plank(0,1.253,-.11,2.27,.78,.074,'#3f5d53',tilt);
  // The rails run in the same plane as the sheets. The lower lip
  // stands just in front of their bottom edges.
  for (const x of [-1.13,1.13]) plank(x,1.26,-.07,.047,.79,.06,'#bb975d',tilt);
  plank(0,.989,.23,2.31,.061,.094,'#c8a36b');
  plank(0,1.685,-.367,2.29,.29,.095,'#735e49');
  for (const x of [-1.02,1.02]) plank(x,1.32,-.40,.075,.69,.08,'#756449');
  const unit=new THREE.BoxGeometry();
  const material=new THREE.MeshStandardMaterial({ roughness:.84 });
  const mesh=new THREE.InstancedMesh(unit,material,pieces.length);
  const pose=new THREE.Object3D(),color=new THREE.Color();
  pieces.forEach(({x,y,z,w,h,d,tint,angle},i)=>{
    pose.position.set(x,y,z); pose.rotation.x=angle; pose.scale.set(w,h,d); pose.updateMatrix();
    mesh.setMatrixAt(i,pose.matrix); mesh.setColorAt(i,color.set(tint));
  });
  mesh.castShadow=mesh.receiveShadow=true;
  return mesh;
}

function labelPlane(width,height,textureWidth,textureHeight) {
  const canvas=document.createElement('canvas');
  canvas.width=textureWidth; canvas.height=textureHeight;
  const context=canvas.getContext('2d');
  const map=new THREE.CanvasTexture(canvas);
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const face=new THREE.Mesh(new THREE.PlaneGeometry(width,height),
    new THREE.MeshBasicMaterial({map,toneMapped:false}));
  return {face,paint(draw) {
    context.save(); draw(context,textureWidth,textureHeight); context.restore(); map.needsUpdate=true;
  }};
}

function printLine(context,value,x,y,maxWidth,size,weight=600) {
  context.font=weight+' '+size+'px '+font;
  const measured=context.measureText(value).width;
  if (measured>maxWidth) context.font=weight+' '+Math.max(12,Math.floor(size*maxWidth/measured))+'px '+font;
  context.fillText(value,x,y,maxWidth);
}

function showPaper(paper,row,rank,selected,t) {
  paper.paint((c,w,h)=>{
    const ink=colors[row.id];
    c.fillStyle=selected?'#ffe5ac':'#f7ecd3'; c.fillRect(0,0,w,h);
    c.fillStyle=ink; c.fillRect(0,0,12,h); c.fillRect(12,0,w-12,12);
    c.fillStyle='#765f4e'; printLine(c,t('RANK','位次'),24,44,115,22);
    c.fillStyle=ink; printLine(c,String(rank),24,116,110,77,700);
    c.lineWidth=6; c.strokeStyle=ink; c.lineCap='round'; c.lineJoin='round';
    if (row.id==='code') {
      c.beginPath(); c.moveTo(w-80,62); c.lineTo(w-97,77); c.lineTo(w-80,92);
      c.moveTo(w-48,62); c.lineTo(w-31,77); c.lineTo(w-48,92);
      c.moveTo(w-56,55); c.lineTo(w-70,100); c.stroke();
    } else {
      const points=row.id==='walk' ? [[w-109,91],[w-86,59],[w-58,81],[w-32,50]] :
        [[w-106,93],[w-70,49],[w-33,93],[w-106,93]];
      c.beginPath(); points.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y)); c.stroke();
      for (const [x,y] of points) {
        c.fillStyle='#f7ecd3'; c.beginPath(); c.arc(x,y,6,0,Math.PI*2); c.fill(); c.stroke();
      }
    }
    c.fillStyle='#223d34';
    printLine(c,row.title,24,164,w-45,36);
    c.fillStyle='#d1c4a8'; c.fillRect(24,183,w-47,2);
    c.fillStyle=ink;
    printLine(c,t('Score ','得分 ')+row.score,24,225,w-83,28);
    if (selected) {
      c.beginPath(); c.moveTo(w-74,213); c.lineTo(w-63,224); c.lineTo(w-42,199); c.stroke();
    }
  });
}

export function createRecommendationDesk(scene,x,z,groundY,t) {
  const group=new THREE.Group();
  group.name='Library · paper recommendation desk';
  group.position.set(x,groundY,z); scene.add(group);
  const mesh=deskFrame();
  group.add(mesh);
  const heading=labelPlane(2.21,.237,704,78);
  heading.face.position.set(0,1.686,-.315);
  group.add(heading.face);
  const papers=Object.fromEntries(Object.keys(colors).map(id=>[id,labelPlane(.677,.68,256,256)]));
  const cards={};
  for (const [id,{face}] of Object.entries(papers)) {
    face.rotation.x=tilt; face.name='Paper · '+id;
    cards[id]=face; group.add(face);
  }
  let previousHeading=null;
  const previousRows=new Map();
  function show({rows,rule,reader,selected}) {
    const caption=[reader,rule].filter(Boolean).join('  ·  ');
    if (caption!==previousHeading) {
      heading.paint((c,w,h)=>{
        c.fillStyle='#294b43'; c.fillRect(0,0,w,h);
        c.fillStyle='#f5e3b6'; c.textAlign='center'; c.textBaseline='middle';
        printLine(c,caption||t('Paper recommendation desk','论文荐读实验桌'),w/2,h/2,w-30,39);
      });
      previousHeading=caption;
    }
    rows.forEach((row,i)=>{
      const chosen=row.id===selected, paper=papers[row.id];
      paper.face.position.set((i-1)*.733,chosen ? 1.339 : 1.258,chosen ? .023 : -.044);
      const key=JSON.stringify([row.title,row.score,i,chosen]);
      if (previousRows.get(row.id)!==key) {
        showPaper(paper,row,i+1,chosen,t); previousRows.set(row.id,key);
      }
    });
  }
  function dispose() {
    group.removeFromParent();
    mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
    for (const {face} of [heading,...Object.values(papers)]) {
      face.material.map.dispose(); face.material.dispose(); face.geometry.dispose();
    }
  }
  return {group,mesh,cards,show,dispose};
}
