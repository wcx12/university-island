import * as THREE from 'three';
import { createCampusBumps } from './campus-bumps.js';

// Set the optional practice run on a real stretch of road near the companion.
// The same traveller, scenery collisions and residents are used in free play.
function practiceLane(routes, position, traveler) {
  const candidates=[];
  for (const route of routes) {
    if (route.kind!=='paved') continue;
    const p=route.points;
    for (let i=8; i<p.length-6; i+=3) {
      const [x,z]=p[i], [sx,sz]=p[i-7];
      const dx=x-sx, dz=z-sz, length=Math.hypot(dx,dz);
      if (length<5.8) continue;
      const ux=dx/length, uz=dz/length;
      // A bend after the rendezvous makes a poor runway for a first drive.
      if (Math.hypot(p[i+5][0]-x-ux*4.7,p[i+5][1]-z-uz*4.7)>1.05) continue;
      candidates.push({x,z,sx,sz,ux,uz,yaw:Math.atan2(-uz,ux),length,
        distance:Math.hypot(x-position.x,z-position.z)});
    }
  }
  candidates.sort((a,b)=>a.distance-b.distance);
  return candidates.find(lane=>{
    if (!traveler.canWalkAt(lane.x,lane.z,.12)) return false;
    for (let d=0; d<=lane.length+5; d+=.35) {
      if (!traveler.canDriveAt(lane.sx+lane.ux*d,lane.sz+lane.uz*d,lane.yaw)) return false;
    }
    return true;
  });
}

function makeSparkles(scene) {
  const canvas=document.createElement('canvas');
  canvas.width=canvas.height=64;
  const ctx=canvas.getContext('2d');
  ctx.beginPath();
  for (let i=0;i<8;i++) {
    const a=Math.PI*i/4, r=i%2 ? 7 : 29;
    const x=32+Math.cos(a)*r, y=32+Math.sin(a)*r;
    if (i===0) ctx.moveTo(x,y); else ctx.lineTo(x,y);
  }
  ctx.closePath(); ctx.lineJoin='round'; ctx.strokeStyle='#ac6337'; ctx.lineWidth=3;
  ctx.stroke(); ctx.fillStyle='#ffec9c'; ctx.fill();
  const texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map:texture,transparent:true,depthWrite:false});
  const group=new THREE.Group();
  group.name='Cartoon bumper sparkles'; scene.add(group);
  const sparks=Array.from({length:8},(_,i)=>{
    const sprite=new THREE.Sprite(material);
    sprite.center.set(.5,.5); group.add(sprite);
    return {sprite,angle:i*2.4,up:1.1+.24*(i%3)};
  });
  let age=1;
  group.visible=false;
  return {
    pop(x,z) {age=0; group.position.set(x,1.08,z); group.visible=true;},
    update(dt) {
      if (!group.visible) return;
      const t=Math.min(1,(age+=dt)/.54);
      for (const {sprite,angle,up} of sparks) {
        const radius=.07+1.25*t;
        sprite.position.set(Math.cos(angle)*radius,up*t*(1.6-t),Math.sin(angle)*radius);
        sprite.scale.setScalar(.06+.32*(1-t));
      }
      material.opacity=1-t*t;
      if(t===1) group.visible=false;
    },
    clear() {group.visible=false;},
    dispose() {group.removeFromParent(); texture.dispose(); material.dispose();}
  };
}

export function createBumperRide({stage,lang,geography,world,scene,field,traveler,replay}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const wolf=world.companion;
  const targets=[wolf.bumpTarget,...field.bumpTargets];
  const sparkles=makeSparkles(scene);
  const card=stage.querySelector('[data-bumper-practice]');
  const prompt=card.querySelector('[data-bumper-prompt]');
  const again=card.querySelector('[data-bumper-again]');
  stage.querySelector('.uni-route-stack').append(card);
  let lane, bounced=false;
  const live=stage.querySelector('#status');
  const controller=createCampusBumps({targets,canLand:(x,z)=>traveler.canWalkAt(x,z,.12),
    onBump(target,hit) {
      if (!hit.reducedMotion) sparkles.pop(hit.x,hit.z);
      const names={wolf:t('Lang Erxia','狼二夏'),sun123zxy:'sun123zxy',eleven:t('Eleven','十一号')};
      const name=names[target.id] ?? t('A guest','排队的同学');
      const text=t(name+' bounced into the air!',name+'被弹起来了！');
      live.textContent=text;
      if (lane && target===wolf.bumpTarget) {
        bounced=true; prompt.textContent=text; again.hidden=false;
      }
    }});
  function endPractice() {
    if (!lane) return;
    controller.reset(); sparkles.clear();
    wolf.cancelBumperGame();
    lane=null; bounced=false; card.hidden=true;
    if (location.hash==='#bumper-ride') history.replaceState(history.state,'',location.pathname+location.search);
  }
  function reset() {endPractice(); controller.reset(); sparkles.clear();}
  function start() {
    // Replaying keeps the same bend, even if the first bounce carried him away.
    const next=lane ?? practiceLane(geography.routes,wolf.position,traveler);
    if (!next) return false;
    controller.reset(); sparkles.clear();
    traveler.reset(next.sx,next.sz,next.yaw);
    if (!traveler.setMode('car')) return false;
    traveler.reset(next.sx,next.sz,next.yaw);
    if (!wolf.armBumperGame(next.x,next.z,Math.atan2(-next.ux,-next.uz))) return false;
    lane=next; bounced=false;
    prompt.textContent=matchMedia('(pointer:coarse)').matches ?
      t('Hold the forward arrow to try the bounce.','按住屏幕上的前进键，试试弹跳。') :
      t('Hold W or ↑ to try the bounce.','按住 W 或 ↑，试试弹跳。');
    again.hidden=true; card.hidden=false; live.textContent=prompt.textContent;
    return true;
  }
  again.onclick=replay;
  card.querySelector('[data-bumper-end]').onclick=()=>{
    endPractice(); stage.querySelector('#overview')?.focus({preventScroll:true});
  };
  return {start,endPractice,reset,
    get view() {
      if (!lane) return null;
      const car=traveler.root.position, person=wolf.position;
      const ahead=axis=>THREE.MathUtils.clamp(person[axis]-car[axis],-6,6)*.38;
      return {x:car.x+ahead('x'),y:1.0,z:car.z+ahead('z'),width:14.6,height:10};
    },
    update(dt,options) {
      if(lane) controller.update(dt,traveler,options);
      if (!options.paused) sparkles.update(dt);
      if (lane && (!options.active || traveler.mode!=='car' || Math.hypot(traveler.root.position.x-lane.x,traveler.root.position.z-lane.z)>(bounced?22:18))) endPractice();
    },
    dispose() { reset(); sparkles.dispose(); }
  };
}
