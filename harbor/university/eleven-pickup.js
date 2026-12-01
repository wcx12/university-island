import * as THREE from 'three';

const sweetStart=.56, sweetEnd=.78;

function makeReleaseMeter() {
  const canvas=document.createElement('canvas');
  canvas.width=192; canvas.height=26;
  const ctx=canvas.getContext('2d'), texture=new THREE.CanvasTexture(canvas);
  texture.colorSpace=THREE.SRGBColorSpace;
  const material=new THREE.SpriteMaterial({map:texture,depthWrite:false});
  const sprite=new THREE.Sprite(material);
  sprite.name='Eleven · shot release meter';
  sprite.scale.set(1.62,.22,1);
  sprite.visible=false;
  let last=-1;
  return {sprite, paint(charge) {
    const x=6+Math.round(charge*180);
    if (last===x) return;
    last=x;
    ctx.clearRect(0,0,192,26);
    ctx.fillStyle='#304948'; ctx.fillRect(2,4,188,18);
    ctx.fillStyle='#bf9270'; ctx.fillRect(6,8,180,10);
    ctx.fillStyle='#9edbc0'; ctx.fillRect(6+sweetStart*180,7,(sweetEnd-sweetStart)*180,12);
    ctx.fillStyle='#fff7dc'; ctx.fillRect(x-2,1,4,24);
    texture.needsUpdate=true;
  },dispose(){sprite.removeFromParent();material.dispose();texture.dispose();}};
}

export function createElevenPickup({scene,host,traveler,hoop,lang}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const ball=host.ball.clone(true), meter=makeReleaseMeter();
  ball.name='Eleven · shared basketball';
  host.ball.getWorldScale(ball.scale);
  ball.visible=false; scene.add(ball,meter.sprite);
  const start=new THREE.Vector3(), target=new THREE.Vector3();
  let hand, phase='ready', time=0, charge=0, quiet=false;
  let path=[], leg=0, scored=false, note='';

  function handPoint(out) {
    hand??=traveler.root.getObjectByName('Student on foot')?.getObjectByName('hero-hand-relaxed+z');
    if (hand) return hand.localToWorld(out.set(.035,-.064,.12));
    return traveler.root.localToWorld(out.set(.32,1.06,.31));
  }
  const hostPoint=out=>host.ball.getWorldPosition(out);
  const fixed=(x,y,z)=>out=>out.set(x,y,z);
  const segment=(to,duration,arc)=>({to,duration,arc});
  function fly(next,segments) {
    phase=next; time=0; leg=0; path=segments; start.copy(ball.position);
    ball.visible=true; host.ball.visible=false; meter.sprite.visible=false;
  }
  function request() {
    if (phase!=='ready') return;
    traveler.reachToward?.(host.root.position.x,host.root.position.z);
    hostPoint(ball.position);
    fly('passing',[segment(handPoint,.57,.30)]);
    note='';
  }
  function giveBack() {
    if (phase!=='holding') return;
    traveler.reachToward?.(host.root.position.x,host.root.position.z);
    fly('returning',[segment(hostPoint,.64,.36)]);
    note=t('Back in Eleven’s hands.','十一号接稳了你的回传。');
  }
  function shoot(bank) {
    if (phase!=='holding') return;
    traveler.reachToward?.(hoop.x,hoop.z);
    scored=bank || quiet || (charge>=sweetStart && charge<=sweetEnd);
    const side=charge<sweetStart ? -.41 : .41;
    const rimX=scored?hoop.x:hoop.x+side;
    const segments=[];
    if (bank) {
      // Contact the glass on the near side, then drop over the iron.
      segments.push(segment(fixed(hoop.x+.20,hoop.y+.69,hoop.z-.23),1.0,1.58));
      segments.push(segment(fixed(rimX,hoop.y,hoop.z),.28,.075));
    } else {
      segments.push(segment(fixed(rimX,hoop.y,hoop.z),1.15,1.82));
    }
    if (scored) segments.push(segment(fixed(hoop.x,hoop.y-.66,hoop.z+.04),.16,.015));
    const reboundX=scored?hoop.x+.08:rimX+side*1.1;
    segments.push(segment(fixed(reboundX,.178,hoop.z+(scored?.67:1.34)),.63,scored?.13:.60));
    // A floor bounce carries the ball back out to the rebounder.
    segments.push(segment(hostPoint,.85,1.08));
    fly('shooting',segments);
    note=scored ? t('Two points! Eleven collects the bounce.','两分！十一号把落下的球接了回来。') :
      t('Off the rim. Eleven picks up the rebound.','球磕在篮圈上，十一号收下篮板。');
  }
  function reset() {
    phase='ready'; time=0; path=[]; note='';
    ball.visible=false; meter.sprite.visible=false;
  }
  function update(dt,player) {
    quiet=Boolean(player.reduced);
    if (phase==='ready' || player.paused) return;
    if (phase==='holding') {
      time+=dt;
      handPoint(ball.position);
      charge=.5-.5*Math.cos(time*3.5);
      meter.sprite.visible=!quiet;
      if (!quiet) {
        meter.sprite.position.copy(traveler.root.position); meter.sprite.position.y+=2.65;
        meter.paint(charge);
      }
      return;
    }
    time+=dt;
    const flight=path[leg], progress=Math.min(1,time/flight.duration);
    flight.to(target);
    ball.position.lerpVectors(start,target,progress);
    ball.position.y+=4*flight.arc*progress*(1-progress);
    if (!quiet) ball.rotation.z-=dt*(phase==='shooting'?7:3);
    if (progress<1) return;
    time=0; start.copy(ball.position);
    if (++leg<path.length) return;
    if (phase==='passing') {
      phase='holding'; charge=0;
    } else {
      phase='ready'; ball.visible=false; host.ball.visible=true;
    }
  }
  function describe() {
    if (phase==='ready') return {
      label:t('Call for the ball','举手要球'),act:request,choices:[],
      hint:note || t('Eleven is dribbling at the wing. Show him your hands.','十一号在侧翼拍着球。把手举起来，他就传给你。'),
    };
    if (phase==='holding') return {
      label:quiet?t('Shoot at the rim','瞄准篮筐出手'):t('Take the shot','出手投篮'),act:()=>shoot(false),
      choices:[
        {id:'eleven-bank',label:t('Bank it off the glass','稳稳打板'),act:()=>shoot(true)},
        {id:'eleven-pass-back',label:t('Pass it back','传回给他'),act:giveBack},
      ],
      hint:quiet?t('You have the ball. Take a direct shot, use the backboard, or pass.','球到手了。可以直接出手，也可以打板或回传。'):
        t('Shoot as the white marker reaches green, or choose a bank shot at your own pace.','白色游标进绿区时出手，也可以直接选打板。'),
    };
    return {choices:[],hint:phase==='shooting'?t('Watch the rim.','看篮筐！'):t('The pass is on its way.','球传过来了。')};
  }
  return {describe,update,reset,
    get gesture(){return phase==='ready'?'dribble':'pass';},
    get ballVisible(){return phase==='ready';},
    dispose(){ball.removeFromParent(); meter.dispose();},
  };
}
