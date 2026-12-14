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

export function createElevenPickup({scene,host,traveler,hoop,lang,onPalmTap}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const ball=host.ball.clone(true), meter=makeReleaseMeter();
  ball.name='Eleven · shared basketball';
  host.ball.getWorldScale(ball.scale);
  ball.visible=false; scene.add(ball,meter.sprite);
  const start=new THREE.Vector3(), target=new THREE.Vector3();
  let hand, phase='ready', time=0, charge=0, quiet=false;
  let path=[], leg=0, scored=false, note='', canTapOut=false;
  const wing=new THREE.Vector3(), partnerSpot=new THREE.Vector3(), playerSpot=new THREE.Vector3(), palm=new THREE.Vector3();
  let wingYaw=0, partnerYaw=0, approachTime=0, closing=false, reaching=false, touched=false, walkSpeed=0;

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
    canTapOut=false;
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
  function lastPass() {
    if (phase!=='holding') return;
    giveBack();
    phase='last-pass';
    note='';
  }
  function stepIn() {
    wing.copy(host.root.position); wingYaw=host.root.rotation.y;
    canTapOut=false;
    const you=traveler.root.position;
    playerSpot.copy(you);
    const facing=Math.atan2(wing.x-you.x,wing.z-you.z);
    // Both players face one another. Leave room for the outstretched arms,
    // with a small sidestep so their palms meet on the same side of the ball.
    // Reduced motion holds a stationary open palm at the same height,
    // so neither figure has to step inside the other's standing footprint.
    const separation=.83;
    partnerSpot.set(you.x+separation*Math.sin(facing)-.08*Math.cos(facing),wing.y,
      you.z+separation*Math.cos(facing)+.08*Math.sin(facing));
    partnerYaw=facing+Math.PI;
    approachTime=Math.max(.28,wing.distanceTo(partnerSpot)/2.7);
    closing=true; touched=false; time=0; phase='approach';
    ball.visible=false; host.ball.visible=true;
  }
  function finishGesture(dt) {
    time+=dt;
    const actor=host.root;
    const you=traveler.root.position;
    if (phase!=='back-to-wing' && Math.hypot(you.x-playerSpot.x,you.z-playerSpot.z)>.46) {
      reset(); return;
    }
    if (phase==='tap') {
      if (reaching && host.hand.localToWorld(target.set(0,-.074,0)).distanceTo(palm)<.08) touched=true;
      if (hand) hand.localToWorld(palm.set(.005,-.073,.014));
      else handPoint(palm);
      reaching=true;
      if (time<.46) return;
      if (touched) onPalmTap?.();
      reaching=false; time=0; phase='back-to-wing'; return;
    }
    const approaching=phase==='approach';
    const blend=THREE.MathUtils.smoothstep(time,0,approachTime);
    const lastX=actor.position.x,lastZ=actor.position.z;
    actor.position.lerpVectors(wing,partnerSpot,approaching?blend:1-blend);
    walkSpeed=dt ? Math.hypot(actor.position.x-lastX,actor.position.z-lastZ)/dt : 0;
    const yawDiff=Math.atan2(Math.sin(partnerYaw-wingYaw),Math.cos(partnerYaw-wingYaw));
    actor.rotation.y=wingYaw+yawDiff*(approaching?blend:1-blend);
    if (time<approachTime) return;
    time=0; walkSpeed=0;
    if (approaching) {
      traveler.reachToward?.(actor.position.x,actor.position.z,undefined,'tap');
      phase='tap';
    } else {
      closing=false; phase='ready';
      note=touched ? t('Eleven taps your hand and steps back to the wing. “Same court next time?”',
        '十一号跟你击了下掌，抱着球回到侧翼。「下回还在这儿？」') :
        t('Eleven takes the ball back to the wing.','十一号抱着球回到了侧翼。');
    }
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
    if (closing) { host.root.position.copy(wing); host.root.rotation.y=wingYaw; }
    closing=false; reaching=false; canTapOut=false; walkSpeed=0;
    phase='ready'; time=0; path=[]; note='';
    ball.visible=false; meter.sprite.visible=false;
  }
  function update(dt,player) {
    quiet=Boolean(player.reduced);
    if (phase==='ready' || player.paused) return;
    if (closing) {finishGesture(dt);return;}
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
    } else if (phase==='last-pass') {
      stepIn();
    } else {
      phase='ready'; canTapOut=true; ball.visible=false; host.ball.visible=true;
    }
  }
  function describe() {
    if (phase==='ready') return {
      label:t('Call for the ball','举手要球'),act:request,choices:canTapOut ?
        [{id:'eleven-tap-out',label:t('Tap palms and call it a day','跟他击掌收场'),act:stepIn}] : [],
      hint:note || t('Eleven is dribbling at the wing. Show him your hands.','十一号在侧翼拍着球。把手举起来，他就传给你。'),
    };
    if (phase==='holding') return {
      label:quiet?t('Shoot at the rim','瞄准篮筐出手'):t('Take the shot','出手投篮'),act:()=>shoot(false),
      choices:[
        {id:'eleven-bank',label:t('Bank it off the glass','稳稳打板'),act:()=>shoot(true)},
        {id:'eleven-pass-back',label:t('Pass it back','传回给他'),act:giveBack},
        {id:'eleven-last-pass',label:t('Last pass and a palm tap','最后一传，跟他击掌'),act:lastPass},
      ],
      hint:quiet?t('You have the ball. Take a direct shot, use the backboard, or pass.','球到手了。可以直接出手，也可以打板或回传。'):
        t('Shoot as the white marker reaches green, or choose a bank shot at your own pace.','白色游标进绿区时出手，也可以直接选打板。'),
    };
    if (closing || phase==='last-pass') return {choices:[],hint:t('Last ball. Eleven comes over for a palm tap.','最后一个球。十一号接住回传，走过来和你击掌。')};
    return {choices:[],hint:phase==='shooting'?t('Watch the rim.','看篮筐！'):t('The pass is on its way.','球传过来了。')};
  }
  return {describe,update,reset,
    get returnSpot(){return closing ? wing : null;},
    get palmTarget(){return reaching ? palm : null;},
    get walkSpeed(){return walkSpeed;},
    get gesture(){return closing?'tuck':phase==='ready'?'dribble':'pass';},
    get ballVisible(){return closing || phase==='ready';},
    dispose(){ball.removeFromParent(); meter.dispose();},
  };
}
