import {nearNorthLake, northLake, roadDistance, squaredDistance} from './geography.js';
import {walkProps} from './campus-walks.js';

// Short mono clips are built on first use, with no downloads or audio timers.
// A pair of one-pole filters gives each texture its own band of noise.
const rate=16000, tau=2*Math.PI;
function texture(context,kind) {
  const duration={step:.19, wheel:.58, water:1.58}[kind];
  const buffer=context.createBuffer(1,Math.round(duration*rate),rate);
  const pcm=buffer.getChannelData(0);
  let seed=38167;
  function noise(low,high) {
    const a=1-Math.exp(-tau*low/rate), b=1-Math.exp(-tau*high/rate);
    let slow=0, fast=0;
    return ()=>{
      seed=(Math.imul(seed,1664525)+1013904223)>>>0;
      const white=seed/2147483648-1;
      slow+=a*(white-slow);
      fast+=b*(white-fast);
      return fast-slow;
    };
  }
  const body=noise(78,535), surface=noise(530,3400);
  // Paint the few individual droplets first, then lay the softer wash over them.
  if (kind==='water') {
    for (const start of [.36,.63,.71,1.22]) {
      const onset=Math.round(start*rate);
      for (let i=0;i<.08*rate;i++) {
        const u=i/rate;
        pcm[onset+i]+=.21*Math.sin(tau*u*(650+500*start+1150*u))*Math.exp(-90*u);
      }
    }
  }
  let peak=0;
  for (let i=0;i<pcm.length;i++) {
    const t=i/rate;
    let sample;
    if (kind==='step') {
      // A soft heel impact, then the sole rolling forward on the paving.
      const impact=Math.sin(tau*(135*t-174*t*t))*Math.exp(-50*t);
      const scuff=Math.exp(-((t-.068)**2)/.0014);
      sample=.43*impact+body()*Math.exp(-21*t)+surface()*(.38*Math.exp(-75*t)+.27*scuff);
    } else if (kind==='wheel') {
      const tick=t%.091;
      const chain=Math.exp(-240*tick)*Math.sin(tau*1560*tick);
      sample=(body()+surface()*.24+.13*chain)*Math.min(1,t/.09,(duration-t)/.11);
    } else {
      const swell=Math.sin(Math.PI*t/duration)**2;
      sample=pcm[i]+(body()*(1+.3*Math.sin(12*t))+surface()*.12)*swell;
    }
    pcm[i]=sample*Math.min(1,t/.003,(duration-t)/.014);
    peak=Math.max(peak,Math.abs(pcm[i]));
  }
  for (let i=0;i<pcm.length;i++) pcm[i]/=peak;
  return buffer;
}

// Measure from the actual water's edge, including the little island. Leave
// space for the brass tubes at the listening rail to play on their own.
function shoreLevel(x,z) {
  let d2=81;
  for (const ring of [northLake.shoreline,northLake.island]) {
    for (let i=0;i<ring.length;i++) d2=Math.min(d2,squaredDistance(x,z,ring[i],ring[(i+1)%ring.length]));
  }
  return 1-Math.sqrt(d2)/9;
}

export function createCampusSound(context) {
  const bank={}, voices=new Set();
  let mode, walker, foot=-1, peakSpeed=0, wheelDue=0, waterDue=0;
  function play(kind,volume,pitch) {
    const buffer=bank[kind] ??= texture(context,kind);
    const source=context.createBufferSource(), gain=context.createGain();
    source.buffer=buffer;
    source.playbackRate.value=pitch;
    gain.gain.value=volume;
    source.connect(gain).connect(context.destination);
    const voice={kind,source,gain};
    voices.add(voice);
    source.onended=()=>{
      voices.delete(voice);
      source.disconnect(); gain.disconnect();
    };
    source.start();
    return buffer.duration/pitch;
  }
  function fade(kind) {
    for (const voice of voices) {
      if (kind && voice.kind!==kind) continue;
      const at=context.currentTime;
      voice.gain.gain.setTargetAtTime(0,at,.003);
      voice.source.stop(at+.018);
      voices.delete(voice);
    }
  }
  function stop() {
    fade();
    mode=walker=undefined;
    foot=-1; peakSpeed=wheelDue=waterDue=0;
  }
  function update(player,dt) {
    if (mode && player.mode!==mode) stop();
    if (player.isSeated || (player.mode!=='walk' && player.mode!=='bike') || context.state!=='running') {
      if (mode) stop();
      return;
    }
    mode=player.mode;
    const {x,z}=player.root.position, speed=Math.abs(player.speed);
    if (mode==='walk') {
      // The rig tells us which shoe is swinging. It can go directly from
      // left to right between two frames on a slower device.
      walker??=player.root.children.find(child=>child.swingFoot!==undefined);
      const next=walker?.swingFoot ?? -1;
      if (foot!==-1 && next!==foot) {
        if (peakSpeed>.13) {
          const hard=roadDistance(x,z)<3.4;
          const strength=.36+.64*Math.min(1,peakSpeed/1.55);
          play('step',(hard ? .072 : .052)*strength,(hard ? 1 : .86)+foot*.05+Math.random()*.045);
        }
        peakSpeed=0;
      }
      foot=next;
      if (foot!==-1) peakSpeed=Math.max(peakSpeed,speed);
    } else if (speed<.17) {
      fade('wheel'); wheelDue=0;
    } else if ((wheelDue-=dt)<=0) {
      const pace=Math.min(1,speed/5.6);
      wheelDue=.82*play('wheel',.008+.024*pace,.74+.56*pace+Math.random()*.06);
    }
    if (!nearNorthLake(x,z,9) || Math.hypot(x-walkProps.lake.x,z-walkProps.lake.z)<4) {
      fade('water'); waterDue=0;
    } else if ((waterDue-=dt)<=0) {
      const level=shoreLevel(x,z);
      if (level>.05) {
        waterDue=play('water',.037*level,.85+Math.random()*.31)+.4+Math.random()*2.2;
      } else waterDue=.25;
    }
  }
  return {update,stop};
}
