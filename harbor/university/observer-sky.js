import * as THREE from 'three';
import {sunOffset} from './daylight.js';

// Each cloud is painted once onto a wraparound sky. Its lower shelf stays
// nearly flat and the lit lobes grow taller toward the centre of the bank.
function cloudBank(ctx,x,y,width,height,seed) {
  const light=ctx.createLinearGradient(0,y-height,0,y+height*.18);
  light.addColorStop(0,'rgba(255,249,231,.85)');
  light.addColorStop(.45,'rgba(247,244,228,.78)');
  light.addColorStop(1,'rgba(197,215,214,.60)');
  ctx.fillStyle=light;
  const left=x-width*.5, count=7;
  const widths=Array.from({length:count},(_,i)=>.55+Math.sin(seed+i*1.93)**2);
  const sum=widths.reduce((a,b)=>a+b,0);
  const crest=t=>Math.sin(t*Math.PI)**.74*(.43+.22*Math.sin(t*9+seed)+.12*Math.cos(t*17-seed));
  let a=0;
  ctx.beginPath();
  ctx.moveTo(left,y);
  for (let i=0;i<count;i++) {
    const b=Math.min(1,a+widths[i]/sum);
    const rise=height*(Math.sin((a+b)*Math.PI/2)**.67)*(.17+.64*Math.sin(i*2.1+seed)**2);
    const start=y-height*crest(a),end=y-height*crest(b),w=width*(b-a);
    ctx.bezierCurveTo(left+width*a+w*.22,start-rise,left+width*b-w*.25,end-rise*.85,left+width*b,end);
    a=b;
  }
  ctx.bezierCurveTo(x+width*.27,y+height*.16,x-width*.30,y+height*.08,left,y);
  ctx.fill();
}

function paintSky() {
  const canvas=document.createElement('canvas');
  const w=2048,h=768;
  canvas.width=w; canvas.height=h;
  const ctx=canvas.getContext('2d');
  const gradient=ctx.createLinearGradient(0,0,0,h);
  for (const [level,color] of [[0,'#719fbe'],[.26,'#94bdd3'],[.42,'#c4dce2'],[.50,'#e2e7dc'],[.62,'#b8d1c9'],[1,'#a3c8bf']]) {
    gradient.addColorStop(level,color);
  }
  ctx.fillStyle=gradient; ctx.fillRect(0,0,w,h);
  // SphereGeometry progresses from -X toward +Z. Place the glow in the
  // same direction as the shadow-casting sun, even when the camera turns.
  const azimuth=Math.atan2(sunOffset.z,-sunOffset.x);
  const elevation=Math.atan2(sunOffset.y,Math.hypot(sunOffset.x,sunOffset.z));
  const sunX=w*azimuth/(Math.PI*2), sunY=h*(.5-elevation/Math.PI);
  for (const shift of [-w,0,w]) {
    ctx.save();
    ctx.translate(sunX+shift,sunY);
    ctx.scale(w/(2*h*Math.cos(elevation)),1);
    const glow=ctx.createRadialGradient(0,0,0,0,0,h*.18);
    glow.addColorStop(0,'rgba(255,241,206,.87)');
    glow.addColorStop(.13,'rgba(255,238,204,.41)');
    glow.addColorStop(.48,'rgba(255,238,209,.16)');
    glow.addColorStop(1,'rgba(255,238,209,0)');
    ctx.fillStyle=glow; ctx.fillRect(-h*.18,-h*.18,h*.36,h*.36);
    ctx.fillStyle='#fff5d9'; ctx.beginPath(); ctx.arc(0,0,h*.004,0,Math.PI*2); ctx.fill();
    ctx.restore();
  }
  // Different heights and gaps leave open sky between groups when seen
  // through a street, instead of encircling the island with a cloud ring.
  const banks=[[.04,.416,.091,.023],[.112,.422,.038,.009],[.236,.373,.117,.037],
    [.318,.377,.043,.010],[.474,.447,.108,.020],[.578,.445,.062,.013],
    [.698,.398,.081,.026],[.770,.405,.034,.011],[.915,.354,.104,.031]];
  banks.forEach(([x,y,width,height],i)=>cloudBank(ctx,x*w,y*h,width*w,height*h,i*1.7));
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.wrapS=THREE.RepeatWrapping;
  return texture;
}

export function createObserverSky(scene) {
  let dome;
  const haze=new THREE.Fog(0xe2e7dc,51,174);
  const atlasFog=scene.fog;
  return eye=>{
    if (!eye) {
      if (dome?.visible) {dome.visible=false; scene.fog=atlasFog;}
      return;
    }
    if (!dome) {
      const material=new THREE.MeshBasicMaterial({map:paintSky(),side:THREE.BackSide,
        depthWrite:false,fog:false,toneMapped:false});
      dome=new THREE.Mesh(new THREE.SphereGeometry(305,48,24),material);
      dome.name='Campus sky at eye level';
      dome.raycast=()=>{};
      dome.renderOrder=100;
      scene.add(dome);
    }
    dome.position.copy(eye);
    dome.visible=true;
    scene.fog=haze;
  };
}
