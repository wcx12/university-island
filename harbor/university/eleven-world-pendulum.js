import * as THREE from 'three';
import { advancePendulum, makePendulum } from './eleven-pendulum.js';

const pi=Math.PI, turn=2*pi;
const panel={w:3.42,h:1.74,y:1.53};
const paper={w:912,h:464};
const cx=628, cy=258;
const graphX=q=>cx+198*q/pi;
const graphY=p=>cy-132*p/2.85;
const worldX=x=>(x/paper.w-.5)*panel.w;
const worldY=y=>panel.y+(.5-y/paper.h)*panel.h;

function drawBoard(ctx,lang,state) {
  const zh=lang==='zh', pale='#ecedd3', sage='#afd0bc', amber='#efb267';
  ctx.fillStyle='#20483f'; ctx.fillRect(0,0,paper.w,paper.h);
  function text(value,x,y,size,color=pale,align='left',font='sans-serif') {
    ctx.fillStyle=color; ctx.font='500 '+size+'px '+font; ctx.textAlign=align;
    ctx.fillText(value,x,y);
  }
  function line(x1,y1,x2,y2,color='#70958a',width=2) {
    ctx.beginPath(); ctx.moveTo(x1,y1); ctx.lineTo(x2,y2);
    ctx.strokeStyle=color; ctx.lineWidth=width; ctx.stroke();
  }
  text(zh?'单摆':'Pendulum',32,69,49);
  text(zh?'相图':'Phase portrait',391,69,49);
  line(26,88,882,88,'#628677'); line(358,110,358,433,'#608574');
  // A circular scale behind the physical bob; the dashed line marks θ=0.
  const px=171,py=252,r=115;
  ctx.strokeStyle='#567c6e'; ctx.lineWidth=2.3;
  ctx.beginPath(); ctx.arc(px,py,r,0,turn); ctx.stroke();
  for (let i=0;i<24;i++) {
    const a=turn*i/24, dx=Math.sin(a), dy=Math.cos(a), inner=i%3===0?r-10:r-5;
    line(px+dx*inner,py+dy*inner,px+dx*r,py+dy*r,'#91b4a0');
  }
  ctx.setLineDash([7,7]); line(px,py+12,px,py+r,'#9abaae'); ctx.setLineDash([]);
  text('0',px,py+r+33,24,sage,'center','Georgia, serif');
  line(graphX(-pi),cy,graphX(pi)+9,cy,'#b4c8ad',2.8);
  line(cx,graphY(-2.85),cx,graphY(2.85)-6,'#b4c8ad',2.8);
  for (const angle of [-pi,pi]) line(graphX(angle),cy-5,graphX(angle),cy+5,sage);
  text('−π',graphX(-pi)-6,cy+29,24,sage,'center','Georgia, serif');
  text('π',graphX(pi),cy+29,24,sage,'center','Georgia, serif');
  text('θ',graphX(pi)+26,cy+7,29,pale,'center','Georgia, serif');
  text('p',cx+10,graphY(2.85)+5,27,pale,'left','Georgia, serif');
  text('0',cx-14,cy+23,20,sage,'center','Georgia, serif');
  // Exact energy contours: H=p²/2+1−cosθ. A full revolution crosses the
  // identified chart edges at θ=±π. Only plot the positive rotating branch.
  const swing=state.kind==='swing', limit=swing?Math.acos(1-state.energy):pi;
  const orbit=(q,sign)=>graphY(sign*Math.sqrt(Math.max(0,2*(state.energy-1+Math.cos(q)))));
  ctx.strokeStyle=amber; ctx.lineWidth=4; ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.beginPath();
  const count=128;
  for (let i=0;i<=count;i++) {
    const q=-limit*Math.cos(pi*i/count);
    if (i===0) ctx.moveTo(graphX(q),orbit(q,1)); else ctx.lineTo(graphX(q),orbit(q,1));
  }
  if (swing) {
    for (let i=0;i<=count;i++) {
      const q=limit*Math.cos(pi*i/count);
      ctx.lineTo(graphX(q),orbit(q,-1));
    }
    ctx.closePath();
  }
  ctx.stroke();
  text(swing?(zh?'往复摆动':'Oscillation'):(zh?'连续转动':'Full rotation'),cx,430,28,amber,'center');
}

export function createElevenPendulum({lang}) {
  const root=new THREE.Group();
  root.name='Eleven · pendulum and phase portrait';
  const owned=[];
  const own=value=>(owned.push(value),value);
  const box=own(new THREE.BoxGeometry()), transform=new THREE.Object3D(), paint=new THREE.Color();
  const posts=[
    [0,1.53,-.01,3.56,1.88,.16,'#725337'],[0,.64,.035,3.60,.10,.26,'#a77b4d'],
    [0,2.42,.005,3.61,.095,.21,'#ac8757'],
    [-1.74,1.53,.034,.082,1.80,.15,'#c09962'],[1.74,1.53,.034,.082,1.80,.15,'#c09962'],
    [-1.32,.32,0,.10,.65,.13,'#38574e'],[1.32,.32,0,.10,.65,.13,'#38574e'],
    [-1.32,.05,0,.28,.10,.69,'#496353'],[1.32,.05,0,.28,.10,.69,'#496353'],
    [.99,.716,.15,.18,.026,.038,'#e6e9ca'],[1.28,.719,.15,.12,.033,.038,'#e8ac66'],
  ];
  const frame=own(new THREE.InstancedMesh(box,own(new THREE.MeshStandardMaterial({roughness:.82})),posts.length));
  for (const [i,[x,y,z,w,h,d,color]] of posts.entries()) {
    transform.position.set(x,y,z); transform.scale.set(w,h,d); transform.updateMatrix();
    frame.setMatrixAt(i,transform.matrix); frame.setColorAt(i,paint.set(color));
  }
  frame.castShadow=frame.receiveShadow=true; root.add(frame);
  const canvas=document.createElement('canvas');
  canvas.width=paper.w; canvas.height=paper.h;
  const ctx=canvas.getContext('2d'), map=own(new THREE.CanvasTexture(canvas));
  map.colorSpace=THREE.SRGBColorSpace; map.anisotropy=4;
  const sheet=new THREE.Mesh(own(new THREE.PlaneGeometry(panel.w,panel.h)),
    own(new THREE.MeshBasicMaterial({map,toneMapped:false})));
  sheet.position.set(0,panel.y,.086); root.add(sheet);

  const pivot=new THREE.Group();
  pivot.name='Pendulum pivot';
  pivot.position.set(worldX(171),worldY(252),.21); root.add(pivot);
  const length=panel.h*115/paper.h;
  const brass=own(new THREE.MeshStandardMaterial({color:'#e7b568',roughness:.48,metalness:.25}));
  const rod=new THREE.Mesh(own(new THREE.CylinderGeometry(.012,.012,length,8)),brass);
  rod.position.y=-length/2; pivot.add(rod);
  const disc=own(new THREE.SphereGeometry(1,16,12));
  function orb(parent,x,y,z,r,material) {
    const mesh=new THREE.Mesh(disc,material);
    mesh.scale.setScalar(r); mesh.position.set(x,y,z); parent.add(mesh); return mesh;
  }
  orb(pivot,0,0,0,.048,brass);
  const bob=orb(pivot,0,-length,0,.099,brass); bob.castShadow=true;
  const marker=orb(root,0,0,.106,.039,own(new THREE.MeshBasicMaterial({color:'#fff8db',toneMapped:false})));
  marker.name='Pendulum phase marker'; marker.scale.z=.008;

  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)');
  let running=false, state=makePendulum(65*pi/180,0);
  function pose() {
    const q=Math.atan2(Math.sin(state.angle),Math.cos(state.angle));
    pivot.rotation.z=q;
    marker.position.x=worldX(graphX(q)); marker.position.y=worldY(graphY(state.momentum));
  }
  function repaint() { drawBoard(ctx,lang,state); map.needsUpdate=true; pose(); }
  repaint();
  return {root,
    release(mode) {
      if (mode!=='swing' && mode!=='rotate') return;
      state=mode==='swing'?makePendulum(65*pi/180,0):makePendulum(0,2.6);
      running=true; repaint();
    },
    update(dt,visible=true) {
      if (!visible || !running || reduced?.matches || dt<=0) return;
      advancePendulum(state,Math.min(dt,.12)*2.1); pose();
    },
    step() {running=true; advancePendulum(state,.42); pose();},
    caption() {
      if (!running) return lang==='zh'?'从一旁松手，再试试从最低点推一把。':'Release the bob from one side, or push it from the bottom.';
      if (state.kind==='swing') return lang==='zh'?'摆锤在两端折返。每次折返，白点正好经过动量为零的横轴。':'At each turning point the bob changes direction and the white dot crosses zero momentum.';
      return lang==='zh'?'摆锤越过最高点，动量仍为正。白点从图的右边接回左边，就是同一圈。':'Momentum stays positive over the top. The dot wraps from the right edge to the left once per turn.';
    },
    dispose() {root.removeFromParent(); for (const item of owned) item.dispose();},
  };
}
