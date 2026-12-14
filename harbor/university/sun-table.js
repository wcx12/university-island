import {overheardTable} from './overheard-table.js';
import {setCampusScene} from './campus-company.js';
import {rounds, solveDraw, winningDraws} from './nine-gates.js';
import {createSunTableArt} from './sun-table-art.js';
import {createSunModel} from './sun-model.js';
import {createNineGatesLab} from './nine-gates-lab.js';
import {createBumpActor} from './bump-actor.js';

// The east end of the center's forecourt leaves a clear walk to the existing chalkboard.
export const sunTablePlot = {
  x:-24.4, z:.75, width:4.9, depth:2.1, top:1.02,
  stand:{x:-26.73,z:3.13}, seat:{x:-25.52,z:-.65},
};

export function sunTableObstacles() {
  const {x,z,width,depth,seat} = sunTablePlot;
  return [{x,z,halfX:width/2,halfZ:depth/2},{...seat,halfX:.35,halfZ:.35}];
}

export function createSunTable({scene, lang, openSun, evening,world}) {
  const plot = sunTablePlot;
  const t = (en,zh) => lang==='zh' ? zh : en;
  const art = createSunTableArt(scene,lang,plot);
  const host = createSunModel(scene,{...plot.seat,y:.12,yaw:0});
  const ranks = [1,2,3,4,5,6,7,8,9];
  const waitsByRound = rounds.map(round=>winningDraws(round.hand));
  const closeView = {x:plot.x,y:1.18,z:plot.z-.15,width:6.6,height:5.15,table:true};
  const base = {
    ...plot.stand, id:'center-nine-gates', site:'center', radius:1.25,
    pinX:plot.x+1.95, pinY:2.00, pinZ:plot.z-.92,
    title:t('Nine Gates with sun123zxy','九莲宝灯 · sun123zxy'),
  };
  let roundIndex=0, phase='intro', playing=false, rulesOpen=false, draw=null;
  const guesses=new Set();
  let solution=null, site;
  let inLab=false, labRequested=false;
  let mirror=null;
  const speech=overheardTable(scene,t),wolf=world.companion;
  let watching=false,arriving=false,nextCall=20,conversationTime=0,spoken=-1;
  function inviteWolf(){
    if(!wolf || ![[plot.x+.96,plot.z+2.54],[plot.x-2.95,plot.z+2.3],[plot.x+.5,plot.z+3.3]].some(([x,z])=>wolf.visitSunTable({x,z},plot.seat)))
      return t('He is busy. Try the table again in a moment.','他手头还有事，稍后在桌边再约他。');
    arriving=true;nextCall=150;paint();return t('He is walking over to watch the hand.','狼二夏正沿路走来，到桌边一起看牌。');
  }
  const bumpTarget=createBumpActor(host.root,{id:'sun123zxy',radius:.43,
    available:()=>!playing && !mirror,pose:host.poseBump,finish:()=>host.poseBump(null)});
  const lab=createNineGatesLab({lang,art,repaint:paint,host,exit:exitLab,chat:openSun});

  function gameContext() {
    if (mirror) return null;
    if (inLab) return lab.context();
    return phase==='intro' ? null : {roundId:rounds[roundIndex].id,draw};
  }
  function paint() {
    if(watching && !playing && !mirror) {
      art.update({hand:[2,3,4],selected:[],sampleDraw:null,phase:'mirror'});
    } else if (mirror) {
      art.update({hand:mirror.flipped ? [8,7,6] : [2,3,4], selected:mirror.pick===null?[]:[mirror.pick],
        sampleDraw:mirror.pick,phase:'mirror'});
    } else {
      art.update(inLab ? lab.artState() : {hand:rounds[roundIndex].hand,selected:[...guesses],phase,draw,solution,
        waits:waitsByRound[roundIndex]});
    }
    site=describe();
  }
  function start() {
    labRequested=false;
    playing=true;
    if (phase==='intro') phase='guess';
    paint();
  }
  function leave() {
    playing=false; rulesOpen=false; inLab=false; labRequested=false; mirror=null; paint();
  }
  function enterLab() {
    playing=true; rulesOpen=false; inLab=true; labRequested=false; mirror=null; paint();
  }
  function exitLab() {
    inLab=false; start();
  }
  function toggleRules() {
    rulesOpen=!rulesOpen; paint();
  }
  function restart() {
    guesses.clear(); draw=null; solution=null;
    phase='guess'; paint();
  }
  function next() {
    roundIndex=(roundIndex+1)%rounds.length; restart();
  }
  function check() {
    phase='checked'; host.react('check'); paint();
  }
  function pick(rank) {
    if (phase==='guess') {
      if (guesses.has(rank)) guesses.delete(rank); else guesses.add(rank);
    } else {
      draw=rank; solution=solveDraw(rounds[roundIndex].hand,rank);
      phase='explore'; host.react('draw',rank);
    }
    paint();
  }
  function feedback() {
    const waits=waitsByRound[roundIndex];
    const missing=waits.filter(r=>!guesses.has(r));
    const extras=ranks.filter(r=>guesses.has(r)&&!waits.includes(r));
    if (!missing.length && !extras.length) return t('Exactly right.','猜对了。');
    const lines=[];
    if (missing.length) lines.push(t('Missing '+missing.join(', '),'漏了 '+missing.join('、')));
    if (extras.length) lines.push(t('Extra '+extras.join(', '),'多选了 '+extras.join('、')));
    return lines.join(t('; ','，'))+t('.','。');
  }
  function hint() {
    const hand=rounds[roundIndex].hand.join('');
    if (rulesOpen) return t(
      'One suit, four copies per rank. Draw a tile to make a pair and four groups. A group is three identical tiles or three consecutive ranks. We use this rule throughout; no jokers or seven pairs.',
      '只用一到九万，每种四张。13 张摸进 1 张，能拆成一对将和四组面子就算和。面子是三张相同的刻子或三张连续的顺子。本桌只验证这种拆法。');
    if (!playing) return t('Sit in on a tile puzzle with sun123zxy at the discussion center.',
      'sun123zxy 在桌上摆了一副万子牌。来猜哪些牌摸进来能和。');
    if (phase==='guess') {
      return hand+' · '+(roundIndex===1?t('A 5 was replaced by a 4. ','把一张五万换成了四万。'):'')+
        t('Pick all ranks that would win. Tap again to undo, then check with sun123zxy.',
          '点出所有能和的点数，再点一次可撤回。选完和 sun123zxy 核对。');
    }
    if (phase==='checked') {
      const waits=waitsByRound[roundIndex];
      return feedback()+t(' Winning draws: '+waits.join(', ')+'. sun123zxy invites you to pick one and check the split.',
        ' 能和的是 '+waits.join('、')+' 万。sun123zxy：「你来摸一张，我们把它拆开看。」');
    }
    if (!solution) return t('Draw '+draw+': no win. Every possible pair leaves tiles that cannot form four groups. Try a different draw.',
      '摸 '+draw+' 万不能和。逐一试过所有对子作将，余牌都不能分成四组面子。可以换张牌再试。');
    const groups=solution.melds.map(m=>m.join('')).join(' · ');
    const pair=''+solution.pair+solution.pair;
    return t('Draw '+draw+' wins. sun123zxy sets aside '+pair+' as the pair. The four groups are '+groups+'.',
      '摸 '+draw+' 万可和。sun123zxy 留出 '+pair+' 作将，其余拆成 '+groups+'。');
  }
  function openMirror() {
    mirror={pick:null,flipped:false};
    host.react('draw',3); paint();
  }
  function pickMirror(rank) {
    mirror.pick=rank;
    host.react('draw',rank);
    if (rank===7) {
      mirror.flipped=true;
      if (evening?.get().active) evening.set({friend:'sun'});
    }
    paint();
  }
  function describeMirror() {
    const matched=mirror.pick===7;
    const hint=matched ? t('He taps the middle tile. Flip the rack: 2–3–4 and 8–7–6 each form a run.',
      '他点了点中间那张。翻一遍看看，二三四和八七六刚好各成一组顺子。') : mirror.pick===null ?
      t('He sets out 2–3–4. “If one and nine trade places, and two and eight, which tile meets my three?”',
        '他把二、三、四万排成一行。「一万和九万对换，二万和八万对换。我的三万该和哪张碰头？」') :
      t('He holds up his three again. “Mine is two steps below five. Try two above.”',
        '他又举起手里那张三万。「我这张在五万左边两格。试试从五万往右数两格？」');
    const choices=matched ? [] : ranks.map(rank=>({id:'sun-mirror-'+rank,label:t('Offer '+rank,'递 '+rank+' 万'),
      pressed:mirror.pick===rank,mesh:art.choices[rank-1],act:()=>pickMirror(rank)}));
    const back=()=>{mirror=null; paint();};
    choices.push({id:'sun-mirror-back',label:t('Put the hand back','摆回原来的牌局'),act:back});
    if (openSun) choices.push({id:'sun-talk',label:t('Talk to sun123zxy','和 sun123zxy 聊聊'),act:()=>openSun(null)});
    return {...base,title:t('Matching tiles with sun123zxy','和 sun123zxy 对镜像牌'),
      meta:t('After class · Innovation Center','下课以后 · 学创中心'),view:closeView,hint,choices,
      label:matched ? (mirror.flipped?t('Turn back to 2–3–4','翻回二三四'):t('Turn to the mirror','翻到镜像')) : undefined,
      act:matched ? ()=>{mirror.flipped=!mirror.flipped; host.react('draw',mirror.flipped?7:3); paint();} : undefined};
  }
  function describe() {
    if (mirror) return describeMirror();
    if (inLab) {
      const state=lab.describe();
      state.choices.push({id:'sun-leave',label:t('Leave the table','离开牌桌'),act:leave,kind:'nav'});
      return {...base,...state,view:closeView};
    }
    const choices=[];
    if (playing && !rulesOpen) {
      for (const rank of ranks) {
        const verb=phase==='guess'?t('Predict ','猜 '):t('Draw ','摸 ');
        choices.push({id:'sun-rank-'+rank,label:verb+rank,mesh:art.choices[rank-1],
          pressed:phase==='guess'?guesses.has(rank):draw===rank,act:()=>pick(rank)});
      }
      if (phase==='checked' || phase==='explore') {
        choices.push({id:'sun-reguess', label:t('Guess again','重猜本局'), act:restart});
      }
      choices.push({id:'sun-rules',label:t('Table rules','牌桌规则'),act:toggleRules});
    }
    choices.push({id:'sun-lab',label:t('Paper experiments','论文实验桌'),act:enterLab});
    choices.push({id:'sun-mirror',label:t('Match a mirror tile','跟他对一对镜像牌'),act:openMirror});
    if (openSun) choices.push({id:'sun-talk',label:t('Talk to sun123zxy','和 sun123zxy 聊聊'),act:()=>openSun(gameContext())});
    if(!playing){
      if(watching) choices.unshift({id:'sun-join-friends',label:t('Join their hand','加入他俩的这手牌'),act(){
        evening.remember('table-visit','keep');openMirror();
      }});
      else choices.push({id:'sun-invite-wolf',label:arriving?t('Lang Erxia is on the way','狼二夏在路上'):t('Invite Lang Erxia to watch','请狼二夏来看牌'),disabled:arriving,act:inviteWolf});
    }
    if (playing) choices.push({id:'sun-leave',label:t('Leave the table','离开牌桌'),act:leave});
    let act=start, label=phase==='intro'?t('Play with sun123zxy','和 sun123zxy 摆牌'):t('Resume this hand','继续这局');
    if (rulesOpen) {act=toggleRules; label=t('Back to the hand','回到牌局');}
    else if (playing && phase==='guess') {act=check; label=t('Check my prediction','核对猜想');}
    else if (playing) {act=next; label=t('Try the other hand','换一张起手牌');}
    const watchingView={x:plot.x-.45,y:1.44,z:plot.z+.8,width:9.1,height:6.0};
    return {...base,view:playing?closeView:watching?watchingView:undefined,
      hint:watching?t('They are reflecting a run. Sit in or watch their tiles.','他俩正在翻转一组顺子。可以旁观，也可以加入。'):hint(),label,act,choices,mesh:playing?undefined:art.group};
  }
  paint();
  return {
    bumpTargets:[bumpTarget],
    interactions:()=>[site], inviteWolf, getContext:gameContext, requestLab:()=>{labRequested=true;},
    update(elapsed,dt,player) {
      if(player.active && !player.paused){
        const d=Math.hypot(player.x-plot.x,player.z-plot.z);
        nextCall-=dt;
        if(!playing && !mirror && !arriving && !watching && d<19 && nextCall<=0 &&
          (wolf?.following?Math.hypot(wolf.position.x-plot.x,wolf.position.z-plot.z)<6:!wolf?.greeting)){
          nextCall=90;inviteWolf();
        }
        const atTable=wolf?.state==='table-watch', enRoute=wolf?.state==='table-walk';
        if(atTable!==watching || enRoute!==arriving){
          watching=atTable;arriving=enRoute;conversationTime=0;spoken=-1;paint();
          for(const id of ['wolf','sun123zxy'])setCampusScene(id,watching?'tiles':null);
        }
        if(watching && !playing && !mirror && d<15){
          conversationTime+=dt;const i=Math.floor(conversationTime/3.7)%5;
          if(i!==spoken && i===0) host.react('draw',3);
          spoken=i;speech.show(i<=2?i:-1,i===1?wolf.position:host.root.position);
          if(d<6 && !evening.get().album.found.includes('table-visit')) evening.remember('table-visit');
        }else speech.show(-1);
      }else if(!player.active) speech.show(-1);
      host.update(elapsed,dt,player,!playing && !mirror && !watching);
      const distance=Math.hypot(player.x-base.x,player.z-base.z);
      if ((playing || mirror) && (player.mode!=='walk' || distance>base.radius+.3)) {
        // Following a research link from the original game first returns the
        // traveller to the forecourt. Keep that requested visit during the walk.
        playing=false; rulesOpen=false; inLab=false; mirror=null; paint();
      }
      if (labRequested && player.mode==='walk' && distance<=base.radius) enterLab();
    },
    dispose() {for(const id of ['wolf','sun123zxy'])setCampusScene(id,null);speech.dispose();art.dispose(); host.dispose();}
  };
}
