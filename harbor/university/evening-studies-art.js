import * as THREE from 'three';

const pageWidth=640, pageHeight=410;
const vertices={A:[145,213],B:[248,110],C:[320,268],D:[505,213]};
const edges=[['A','B'],['B','C'],['A','C'],['C','D']];

export function drawSheet(ctx,t,stage,blackboard,letters) {
  const ink=blackboard?'#f0ecd2':'#284b55', faint=blackboard?'#77948b':'#819490';
  const background=blackboard?'#294a46':'#fff0cc';
  ctx.fillStyle=background; ctx.fillRect(0,0,pageWidth,pageHeight);
  ctx.lineCap='round'; ctx.lineJoin='round'; ctx.textAlign='left'; ctx.textBaseline='middle';
  if(stage==='first-year' && Number(letters[0])>1){
    const year=Number(letters[0]);
    ctx.fillStyle='#fbefd3';ctx.fillRect(0,0,pageWidth,pageHeight);
    ctx.fillStyle='#20463e';ctx.font='600 32px sans-serif';
    ctx.fillText(['','',t('Spectral clustering','谱聚类 · 双月'),t('Fields of interest','时空数据与推荐'),t('Point registration','点集配准与异常检测')][year],36,52);
    for(let i=0;i<32;i++){
      const a=i*Math.PI/31;
      for(let j=0;j<2;j++){
        const x=year===2?230+j*165+(j?-1:1)*155*Math.cos(a):100+i*13+j*(year===4?32:0);
        const y=year===2?235-j*35+(j?1:-1)*116*Math.sin(a):200+65*Math.sin(a*3)+(year===4?j*26:Math.sin(i*53+j*12)*64);
        ctx.fillStyle=j?'#b34f32':'#23645a';ctx.beginPath();ctx.arc(x,y,6,0,2*Math.PI);ctx.fill();
      }
    }
    ctx.fillStyle='#704432';ctx.font='22px sans-serif';ctx.fillText(['','','2024.07.02','2024.10.05','2025.12.26'][year]+'   /   '+t('Chenxu · notebook','晨旭 · 课桌手记'),36,367);
    return;
  }
  if(stage==='first-year'){
    ctx.fillStyle='#1e4044';ctx.fillRect(0,0,pageWidth,pageHeight);
    ctx.fillStyle='#e7bf7a';ctx.font='600 24px "Microsoft YaHei",Arial';ctx.fillText(t('FIRST YEAR','大一'),44,61);
    ctx.fillStyle='#fff3cb';ctx.font='500 40px "Microsoft YaHei",Arial';
    ctx.fillText(t('Studying in the teaching building,','基本在教学楼自习，'),44,174,550);
    ctx.fillText(t('or sleeping at home.','或者家里睡觉。'),44,235,550);
    ctx.font='22px "Microsoft YaHei",Arial';ctx.fillText(t('Chenxu · campus recollection','晨旭 · 大学回忆'),44,341);return;
  }
  if (blackboard) {
    // A few rubbed-away strokes on the secondhand slate, behind the fresh chalk.
    ctx.strokeStyle='#30504b'; ctx.lineWidth=6;
    for (let i=0;i<5;i++) {
      ctx.beginPath(); ctx.moveTo(22+i*117,265+i*12);
      ctx.quadraticCurveTo(51+i*117,251+i*12,95+i*117,242+i*12); ctx.stroke();
    }
  } else {
    ctx.fillStyle='#d6cbb1';
    for (let y=82;y<356;y+=24) for (let x=45;x<610;x+=24) ctx.fillRect(x,y,1.8,1.8);
    ctx.fillStyle='#d5a18c'; ctx.fillRect(32,72,1.7,280);
  }
  ctx.fillStyle=ink; ctx.font='600 34px "Microsoft YaHei",Arial,sans-serif';
  ctx.fillText(blackboard?t('Maths discussion','图论讨论'):t('After class','下课草稿'),40,42);
  ctx.strokeStyle=faint; ctx.lineWidth=1.5;
  ctx.beginPath();ctx.moveTo(40,70);ctx.lineTo(600,70);ctx.stroke();

  {
    ctx.strokeStyle=faint; ctx.lineWidth=7;
    for (const [a,b] of edges) {
      const missing=stage==='blank' && b==='D';
      ctx.setLineDash(missing?[4,10]:[]); ctx.lineWidth=missing?3:7;
      ctx.beginPath(); ctx.moveTo(...vertices[a]); ctx.lineTo(...vertices[b]); ctx.stroke();
    }
    ctx.setLineDash([]);
    const blocked=stage==='counterexample', solved=stage==='annotated';
    const route=blocked?['C','A','B']:stage==='trace'?letters:solved?(letters.length?letters:['D','C','A','B']):[];
    const trace=blocked?(blackboard?'#ffbb83':'#a24930'):(blackboard?'#a9e4bf':'#17674e');
    ctx.strokeStyle=ctx.fillStyle=trace; ctx.lineWidth=8;
    for (let i=1;i<route.length;i++) {
      const [x,y]=vertices[route[i-1]], [u,v]=vertices[route[i]];
      ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(u,v); ctx.stroke();
      const angle=Math.atan2(v-y,u-x);
      ctx.save(); ctx.translate((x+u)/2,(y+v)/2); ctx.rotate(angle);
      ctx.beginPath(); ctx.moveTo(12,0);ctx.lineTo(-8,-11);ctx.lineTo(-8,11);ctx.closePath();ctx.fill();ctx.restore();
    }
    ctx.font='bold 31px Georgia,serif'; ctx.textAlign='center';
    for (const [letter,[x,y]] of Object.entries(vertices)) {
      const visited=route.includes(letter), start=letter==='C'&&stage==='candidate';
      if (start || letter===route[0]) {
        ctx.strokeStyle=start?(blackboard?'#f3c184':'#986236'):trace; ctx.lineWidth=3;
        ctx.beginPath(); ctx.arc(x,y,34,0,Math.PI*2); ctx.stroke();
      }
      ctx.fillStyle=background; ctx.strokeStyle=visited?trace:ink;
      if (blocked&&letter==='D') ctx.setLineDash([6,6]);
      ctx.lineWidth=6; ctx.beginPath(); ctx.arc(x,y,25,0,Math.PI*2); ctx.fill();ctx.stroke();
      ctx.setLineDash([]); ctx.fillStyle=visited?trace:ink; ctx.fillText(letter,x,y+2);
    }
  }
  const caption={
    blank:blackboard?t('Bring your sketch here','把草稿带到黑板前'):t('Add the missing edge','添上草稿里的这条边'),
    sketch:t('Visit each vertex once','每个点恰好经过一次'),
    candidate:t('Start at C?','从 C 出发？'),
    counterexample:t('C → A → B   ·   D is left out','C → A → B　·　漏掉了 D'),
    trace:letters.join(' → ')+' …',
    annotated:letters.length?letters.join(' → '):'D → C → A → B',
  }[stage];
  ctx.textAlign='left'; ctx.font='500 30px "Microsoft YaHei",Arial,sans-serif'; ctx.fillStyle=ink;
  ctx.fillText(caption,42,366,546);
}

function studyStation(scene,place,t,blackboard) {
  const root=new THREE.Group(), forms=[], parts={box:[],round:[]};
  root.name=blackboard?'Evening · folding discussion slate':'Evening · graph-paper lectern';
  root.position.set(place.x,place.y??0,place.z); scene.add(root);
  const own=value=>(forms.push(value),value);
  const body=(shape,x,y,z,width,height,depth,color,rx=0,ry=0,rz=0)=>{
    parts[shape].push({x,y,z,width,height,depth,color,rx,ry,rz});
  };
  const box=(...args)=>body('box',...args), round=(...args)=>body('round',...args);
  const oak='#ae8058', endgrain='#835b43', iron='#47605d', hardware='#b5ac88';
  const width=blackboard?1.98:1.13, height=width*pageHeight/pageWidth;
  const faceY=blackboard?1.13:1.10, faceZ=blackboard?.051:.09;
  const tilt=blackboard?0:-1.06;
  if (blackboard) {
    for (const side of [-1,1]) {
      const x=side*.83;
      box(x,.51,0,.068,.79,.076,iron);
      box(x,.17,0,.09,.08,.52,iron);
      for (const z of [-.202,.202]) {
        box(x,.115,z,.054,.095,.062,hardware);
        round(x,.064,z,.13,.07,.13,'#4c4540',0,0,Math.PI/2);
      }
    }
    box(0,.37,0,1.69,.07,.07,iron);
    box(0,faceY,-.010,2.055,1.345,.075,'#25443e');
    for (const side of [-1,1]) {
      box(side*1.042,faceY,0,.080,1.42,.116,oak);
      box(0,faceY+side*.674,0,2.09,.069,.122,oak);
      round(side*1.094,1.07,0,.11,.043,.11,hardware,0,0,Math.PI/2);
    }
    box(0,.437,.098,1.98,.04,.182,endgrain);
    box(.62,.477,.114,.19,.035,.034,'#e3dcbc',0,-.18);
    box(.38,.474,.096,.105,.028,.03,'#c57657',0,.22);
    box(-.53,.493,.106,.20,.068,.09,'#bc966e');
    // Crossing legs and a striped canvas seat on the folded teaching stool.
    for (const x of [-1.22,-.94]) for (const s of [-1,1]) {
      box(x,.24,.39,.042,.52,.045,iron,s*.61);
    }
    box(-1.08,.46,.39,.41,.047,.34,'#b28659');
    for (const offset of [-.092,0,.092]) box(-1.08+offset,.485,.39,.043,.005,.31,'#776747');
  } else {
    for (const x of [-.57,.57]) for (const z of [-.285,.285]) {
      box(x,.46,z,.085,.92,.085,endgrain);
    }
    box(0,.23,-.26,1.17,.075,.08,oak);
    for (const x of [-.57,.57]) box(x,.78,0,.095,.10,.70,oak);
    box(0,.89,0,1.48,.078,.86,oak);
    for(const x of [-.19,.19]) for(const z of [.77,1.10]) box(x,.23,z,.044,.43,.044,iron);
    box(0,.45,.94,.46,.055,.41,oak);
    for(const x of [-.2,.2]) box(x,.64,1.13,.035,.40,.035,iron);
    box(0,.79,1.13,.44,.16,.042,endgrain);
    // The slope's local y axis follows the paper, so the brass clip rests on its top edge.
    for (const x of [-.48,.48]) box(x,1.034,-.219,.063,.23,.065,endgrain);
    box(0,faceY-.044,faceZ-.024,1.32,.84,.065,endgrain,tilt);
    const edge=.33;
    box(0,faceY+edge*Math.cos(tilt)+.011,faceZ+edge*Math.sin(tilt)+.008,.35,.037,.026,hardware,tilt);
    box(.637,1.086,.097,.037,.52,.039,'#d29744',tilt,.02,-.05);
    box(.637,1.21,-.123,.037,.045,.039,'#aa775c',tilt);
  }
  const geometric={box:own(new THREE.BoxGeometry()),round:blackboard?own(new THREE.CylinderGeometry(.5,.5,1,10)):null};
  const mat=own(new THREE.MeshStandardMaterial({roughness:.83}));
  const transform=new THREE.Object3D(), tint=new THREE.Color();
  for (const [shape,entries] of Object.entries(parts)) {
    if (!entries.length) continue;
    const furniture=own(new THREE.InstancedMesh(geometric[shape],mat,entries.length));
    for (const [index,p] of entries.entries()) {
      transform.position.set(p.x,p.y,p.z); transform.scale.set(p.width,p.height,p.depth);
      transform.rotation.set(p.rx,p.ry,p.rz); transform.updateMatrix();
      furniture.setMatrixAt(index,transform.matrix); furniture.setColorAt(index,tint.set(p.color));
    }
    furniture.castShadow=furniture.receiveShadow=true; root.add(furniture);
  }
  const canvas=document.createElement('canvas');
  canvas.width=pageWidth; canvas.height=pageHeight;
  const ctx=canvas.getContext('2d'), texture=own(new THREE.CanvasTexture(canvas));
  texture.colorSpace=THREE.SRGBColorSpace; texture.anisotropy=4;
  const sheet=new THREE.Mesh(own(new THREE.PlaneGeometry(width,height)),
    own(new THREE.MeshBasicMaterial({map:texture,toneMapped:false})));
  sheet.position.set(0,faceY,faceZ);sheet.rotation.x=tilt; root.add(sheet);
  const hits={}, circle=own(new THREE.CircleGeometry(width*.075,12));
  const invisible=own(new THREE.MeshBasicMaterial({visible:false}));
  for (const [letter,[x,y]] of Object.entries(vertices)) {
    const target=new THREE.Mesh(circle,invisible);
    target.position.set(width*(x/pageWidth-.5),height*(.5-y/pageHeight),.013);
    sheet.add(target); hits[letter]=target;
  }
  let shown;
  function paint(stage,letters=[]) {
    const revision=stage+letters.join('');
    if (revision===shown) return;
    drawSheet(ctx,t,stage,blackboard,letters); texture.needsUpdate=true; shown=revision;
  }
  paint('blank');
  return {mesh:root,hits,paint,focus(on) {
    // Treat the page as an overlay only during its dedicated camera view.
    root.renderOrder=on?100:0;
    sheet.renderOrder=on?101:0;
    sheet.material.depthFunc=on?THREE.AlwaysDepth:THREE.LessEqualDepth;
  },dispose() {
    root.removeFromParent();
    for (const resource of forms) resource.dispose();
  }};
}

export function createStudyArt(scene,t,places) {
  const teaching=studyStation(scene,places.teaching,t,false), center=studyStation(scene,places.center,t,true);
  return {teaching,center,dispose() {teaching.dispose();center.dispose();}};
}
