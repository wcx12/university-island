import {screenSpill} from './ink.js';
import { Vector3 } from 'three';
import { createPocketAmp, eighth, soloSeconds, clipSeconds, bandSteps, accented } from './rock-music.js';
import { createRockPhone } from './rock-phone.js';
import { createRockVisitorArt } from './rock-visitor-art.js';
import { createRockPerformance, friendReaction } from './rock-performance.js';

const origin = {x:-29.85, z:4.18};
export const rockVisitorObstacle = {x:origin.x+.25,z:origin.z-.1,halfX:.28,halfZ:.32};

export function createRockVisitor({scene,stage,getCamera,world,traveler,lang}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const y=world.heightAt(origin.x,origin.z);
  const phone=createRockPhone(lang), amp=createPocketAmp();
  const sleeve=createRockPhone(lang);
  sleeve.draw('sleeve');
  const art=createRockVisitorArt(scene,{...origin,y},phone.canvas,sleeve.canvas);
  const concert=createRockPerformance(stage,getCamera,art.screen,lang);
  const seat={x:origin.x-.66,z:origin.z+.14};
  const spot={id:'center-headphones',site:'center',x:origin.x-.44,z:origin.z+1.32,radius:1.85,
    pinX:origin.x+.25,pinY:y+1.78,pinZ:origin.z,mesh:art.root,
    title:t('Share an earbud','听这里'),meta:t('A friend from Tsinghua Mathematics','清华数学系的朋友 · 学创中心门前')};
  const view={x:origin.x-.13,y:y+.83,z:origin.z+.11,width:3.45,height:2.36,table:true};
  let phase='idle', beat=-1, tapCount=0, muted=false, silent=false, began=0, version=0;
  let detail='', tappedAt=-Infinity;

  function paint() { phone.draw(phase,beat,concert.illustration); art.texture.needsUpdate=true; }
  concert.illustration.onload=()=>{
    sleeve.draw('sleeve',-1,concert.illustration); art.sleeve.needsUpdate=true; paint();
  };
  function setPhase(value) {
    if (phase==='watch' && value!=='watch') concert.hide();
    screenSpill.strength.value=0;
    phase=value; beat=-1; detail=''; paint();
  }
  function leave() {
    if (phase==='idle') return;
    version++; amp.stop(); art.unplug(); traveler.standUp();
    setPhase('idle');
  }
  function listen(watch) {
    const token=++version;
    silent=false; began=performance.now(); setPhase(watch?'watch':'listen');
    if (watch) concert.update(0,matchMedia('(prefers-reduced-motion: reduce)').matches);
    void amp.play(watch).then(ok=>{ if(token===version) silent=!ok; });
  }
  function sit() {
    const height=.443+y-world.heightAt(seat.x,seat.z);
    if (!traveler.sitAt(seat.x,seat.z,-Math.PI/2,height,{listening:true})) {
      return t('Try the open end of the steps.','从台阶空着的这一侧走近些。');
    }
    art.share(traveler.getEyePosition(new Vector3()));
    concert.preload();
    listen(false);
  }
  const choice=(id,label,act)=>({id:'rock-'+id,label,act});
  function liveTap() {
    tappedAt=performance.now(); concert.tap(); amp.tap(true);
  }
  function tap() {
    beat=tapCount%8; tapCount++; tappedAt=performance.now();
    amp.tap(accented(beat)); paint();
  }
  function interactions() {
    if (phase==='idle') return [{...spot,label:t('Sit and share an earbud','坐下，分我一边耳机'),
      hint:t('He rewinds a few seconds, tapping one knee. There’s room beside him.',
        '他把进度条往回拖了几秒，指尖还在膝盖上打拍子。旁边正好有个空位。'),act:sit}];
    const shared={...spot,view,fieldUI:'shared-earbuds',preview:detail?sleeve.canvas:undefined};
    const choices=[
      choice('mute',muted?t('Sound on','打开耳机声音'):t('Mute','静音'),()=>{muted=!muted; amp.setMuted(muted);}),
      choice('leave',t('Return the earbud','还他耳机，起身'),leave),
    ];
    if (phase==='listen' || phase==='watch') {
      let hint=phase==='watch' ? '' : t('“Wait for it…” His heel keeps time.','「等一下，就这儿……」他的鞋尖跟着琴声轻轻抬了两下。');
      if (silent) hint+=' '+t('Audio is unavailable; the lit bars show the beat.','当前设备没有播放声音，可以看亮起的拍点。');
      return [{...shared,hint,choices,...(phase==='watch' ? {
        label:t('Tap along','跟着敲台阶'),act:liveTap,
      }:{})}];
    }
    if (phase==='rewind') return [{...shared,label:t('Tap to count her in','敲一下台阶，给她进拍'),
      hint:t('He turns his phone toward you and lifts his hand. “You take the first beat.”','他把手机偏向你，手停在半空。「这次，第一下你来。」'),
      act:()=>listen(true),choices}];
    if (phase==='tap') {
      const marks=Array.from({length:8},(_,i)=>i===beat?'●':accented(i)?'◆':'·').join(' ');
      return [{...shared,label:t('Tap the step','敲一下台阶'),act:tap,
        hint:t('Three, three, two. Lean on the first tap of each group.','三下、三下、两下。每组第一下稍微敲重一点。')+' '+marks,
        choices:[choice('back',t('Back to the song','回到这段歌'),()=>setPhase('after')),...choices]}];
    }
    return [{...shared,label:detail?t('Replay','重播'):t('Play the clip again','再放一遍'),act:()=>listen(true),
      hint:detail || t('He looks over. “Hear the bass come in when she looks up?”','他转头看你。「听见没？她抬头的时候，贝斯刚好进来。」'),
      choices:[choice('why',detail?t('Put away','收起小卡'):t('Why Bocchi?','怎么想起把波奇带上岛？'),()=>{
        if(detail){detail='';return;}
        detail=t('He turns the phone over. There’s a little Bocchi card in the case. He was the one who asked Chenxu to bring her to the island.',
          '他把手机翻过来，透明壳里夹着一张波奇的小卡。正是这位朋友请晨旭把她也带到岛上。');
      }),choice('rhythm',detail?t('Try tapping','试试节拍'):t('How did you tap that?','你刚刚怎么敲的？'),()=>{tapCount=0;setPhase('tap');}),...choices]}];
  }
  function onVisibility() { if (document.hidden) leave(); }
  document.addEventListener('visibilitychange',onVisibility);
  return {interactions,update(elapsed,dt,player){
    if (phase!=='idle' && (!player.active || player.paused || !traveler.isSeated || player.mode!=='walk')) leave();
    let nod=0, glance=false,fingerClock=elapsed*1.4;
    if (phase==='listen' || phase==='watch') {
      const seconds=amp.seconds ?? (performance.now()-began)/1000;
      art.screen.getWorldPosition(screenSpill.position.value);
      const pulse=player.reduced?1:.84+.16*Math.cos(seconds*4);
      screenSpill.strength.value=pulse*Math.min(1,seconds*3,Math.max(0,((phase==='watch'?clipSeconds:soloSeconds)-seconds)*3));
      fingerClock=seconds/eighth;
      const watching=phase==='watch';
      const next=Math.min(watching?bandSteps-1:7,Math.floor(seconds/eighth));
      if (next!==beat) {beat=next; paint();}
      if (accented(beat)) nod=Math.max(0,1-(seconds/eighth-beat)*1.8);
      if (watching) {
        concert.update(seconds,player.reduced);
        glance=friendReaction(seconds)>.15;
      }
      if (seconds>=(watching?clipSeconds:soloSeconds)) {
        const wasFirst=phase==='listen'; amp.stop();
        setPhase(wasFirst?'rewind':'after');
      }
    } else if (phase==='tap') {
      nod=Math.max(0,1-(performance.now()-tappedAt)/180);
    } else if (phase==='idle' && Math.hypot(player.x-origin.x,player.z-origin.z)<22) {
      nod=Math.max(0,Math.sin(elapsed*3.3))**5*.33;
    }
    if (phase==='watch') nod=Math.max(nod,1-(performance.now()-tappedAt)/210);
    if(phase==='tap') fingerClock=tapCount+Math.min(.99,(performance.now()-tappedAt)/360);
    const lift=Math.sin(Math.PI*(fingerClock%1))**1.5;
    art.pose(player.reduced?0:nod,phase!=='idle' && phase!=='listen',Boolean(detail),glance||phase==='rewind'||phase==='after',
      elapsed,player.reduced,Math.floor(fingerClock),lift,dt);
  },dispose(){leave(); document.removeEventListener('visibilitychange',onVisibility);
    screenSpill.strength.value=0;
    concert.illustration.onload=null; concert.dispose(); amp.dispose(); art.dispose();}};
}
