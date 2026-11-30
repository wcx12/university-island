import {researchOrders, researchFamilies, researchHand, researchShortHand, researchDraw, researchWaits} from './nine-gates-research.js';

const familyName = family => family.replace('r','′');
const expand = counts => counts.flatMap((count,index)=>Array(count).fill(index+1));

// A lab visit borrows the two rows of tiles on the outdoor table. The caller
// keeps the original prediction game intact while these experiments run.
export function createNineGatesLab({lang, art, repaint, host, exit, chat}) {
  const zh = lang==='zh';
  const t = (en,cn)=>zh ? cn : en;
  const ranksText = ranks => ranks.join(zh?'、':', ');
  let n=3, family='B', wall='four', draw=null, screen='tray', removedMeld=false;
  let verdict='', minimumSolved=false, verifiedN=null;
  let counts, waits, ranks, hand, attempt;

  function deal() {
    counts=removedMeld ? researchShortHand(n) : researchHand(n,family);
    waits=researchWaits(counts);
    ranks=counts.map((_,i)=>i+1);
    hand=expand(counts);
    draw=null; attempt=null;
  }
  deal();
  function setDraw(rank) {
    draw=rank; attempt=researchDraw(counts,rank);
    if (removedMeld && !attempt.abstract) minimumSolved=true;
    host.react('draw',rank);
    repaint();
  }
  function toggleWall() {
    wall=wall==='four'?'open':'four';
    repaint();
  }
  function setOrder(order) {
    n=order; minimumSolved=false; verdict='';
    deal(); repaint();
  }
  function chooseFamily(id) {
    family=id; removedMeld=false; screen='tray'; verdict='';
    deal(); repaint();
  }
  function challenge() {
    removedMeld=false; screen='challenge'; verdict=''; minimumSolved=false;
    deal(); repaint();
  }
  function nominate(id) {
    family=id; deal();
    const dead=ranks.filter(rank=>!waits.live.includes(rank));
    verdict=id==='A' ? 'correct' : 'blocked';
    if (id==='A') verifiedN=n;
    else {draw=dead[0]; attempt=researchDraw(counts,draw); wall='four';}
    host.react('check'); repaint();
  }
  function removeRun() {
    removedMeld=true; family='A'; wall='open'; screen='tray'; minimumSolved=false; verdict='';
    deal(); repaint();
  }
  function restoreRun() {
    removedMeld=false; minimumSolved=false; verdict=''; deal(); repaint();
  }
  function context() {
    return {lab:{n,family,wall,draw,...(removedMeld ? {removedMeld:true} : {})}};
  }
  function artState() {
    const usable=attempt?.abstract && (wall==='open' || attempt.live);
    return {
      research:true, hand, rankCount:ranks.length, selected:[], phase:'lab',aside:removedMeld,
      draw:usable || (draw!==null && attempt.remaining>0) ? draw : null,
      solution:usable ? attempt : null, sampleDraw:draw, unavailable:draw!==null && wall==='four' && attempt.remaining===0,
    };
  }
  function hint() {
    const total=ranks.length;
    if (screen==='families') return t(
      'Each digit counts the copies of one rank, from low to high. A prime marks a mirror image. Choose a rack to deal it on the table.',
      '每个数字表示该点数有几张，从小到大读。带 ′ 的是镜像牌型。选一副，牌会摆到桌上。');
    if (screen==='challenge') {
      if (verdict==='correct') return t(
        'You found A. Every rank has a copy left in the wall. Theorem 1.1 says this is the unique live full-sided wait for every n ≥ 2 with 3n ranks and exactly n + 1 melds.',
        '找到了！A 每个点数都还有牌可摸。定理 1.1 说明，对任意 n ≥ 2，采用 3n 种点数、恰好 n+1 组面子时，它都是唯一的全活全听。');
      if (verdict==='blocked') return t(
        familyName(family)+' exhausts rank '+draw+'. A fifth copy makes a valid split on paper, but the wall has only four. Which family leaves a copy of every rank?',
        familyName(family)+' 型把 '+draw+' 点的四张都用完了。借到第五张能拆成和牌，但牌墙里已经没有这张。哪种牌型给每个点数都留了活张？');
      return t(
        'All eight families win on every rank with unlimited copies. With four copies per rank, which rack can really draw every rank? Each digit on a rack counts one rank.',
        '放开张数限制，这八型张张都能和。现在每种牌只有四张，哪副起手牌对每个点数都真的还有牌可摸？按钮里的数字是各点数的张数。');
    }
    if (draw===null && removedMeld) return t(
      'We removed the run 1–2–3 from A. A win now needs '+n+' melds and a pair. Try to find one rank that no longer wins, even with unlimited copies.',
      '从 A 型拿掉了 1、2、3 这一组顺子。现在只需 '+n+' 组面子和一对将。试摸一个点数，让这手牌即使不限张数也不能和。');
    if (draw===null) return t(
      'Try a rank from the front row. '+total+' ranks, '+hand.length+' starting tiles, a pair and '+(n+1)+' melds to win. Switch the wall to compare a real draw with a fifth copy.',
      '点前排试摸。桌上有 '+total+' 种点数、'+hand.length+' 张起手牌，摸后要拼出一对将和 '+(n+1)+' 组面子。切换牌墙，可以比较实物摸牌和借来第五张的区别。');
    if (removedMeld && minimumSolved && !attempt.abstract) {
      return t('Rank '+draw+' cannot complete the hand. Only '+ranksText(waits.abstract)+' win here. Proposition 5.7 proves the general lower bound: with at most n melds on 3n ranks, full-sided waits are impossible.',
        '摸 '+draw+' 点不能和！这手只听 '+ranksText(waits.abstract)+'。这个例子少了一组；命题 5.7 证明了普遍下界，在 3n 种点数里，至多 n 组面子都做不到全听。');
    }
    if (wall==='four' && attempt.remaining===0) return t(
      'Rank '+draw+' is exhausted. All four copies are in your rack. Keep this rank selected and switch to unlimited copies to test the theoretical split.',
      draw+' 点已经摸不到，四张全在自己手里。保留这个点数，切到「不限张数」，就能看到借来第五张后的拆法。');
    if (!attempt.abstract) return t('Rank '+draw+' cannot make the required pair and melds.',
      '摸 '+draw+' 点，余牌拼不成规定的一对将和全部面子。');
    const groups=attempt.melds.map(meld=>meld.join('·')).join(zh?' / ':'  /  ');
    const intro=attempt.remaining===0
      ? t('The fifth copy of rank '+draw+' wins on paper. ','借来的第 5 张 '+draw+' 点可和。')
      : t('Rank '+draw+' wins; '+attempt.remaining+' '+(attempt.remaining===1?'copy was':'copies were')+' available. ',
        '摸 '+draw+' 点可和，摸前还剩 '+attempt.remaining+' 张。');
    return intro+t('Pair '+attempt.pair+'·'+attempt.pair+' / melds '+groups+'.',
      '将 '+attempt.pair+'·'+attempt.pair+'，面子 '+groups+'。')+
      (removedMeld && !minimumSolved ? t(' Try a different rank to find a lost wait.','再试一个点数，找出失去的听牌。') : '');
  }
  function describe() {
    const choices=[];
    const action=(key,label,act,options={})=>choices.push({id:'sun-lab-'+key,label,act,...options});
    let main, label;
    const familyTitle=familyName(family)+t(' rack',' 型');
    const title=t('Paper table','论文实验桌')+' · '+
      (screen==='challenge'?t('Find the live rack','找全活牌型'):screen==='families'?t('Eight families','八种牌型')
        :removedMeld?t('Remove a meld','抽掉一组'):familyTitle);
    if (screen==='tray') {
      main=removedMeld ? restoreRun : toggleWall;
      label=removedMeld ? t('Put 1–2–3 back','放回 1、2、3')
        :wall==='four'?t('Try unlimited copies','切到不限张数'):t('Try four copies','切到每种四张');
      ranks.forEach(rank=>action('rank-'+rank,String(rank),()=>setDraw(rank),{
        mesh:art.choices[rank-1],pressed:draw===rank,description:t('Try drawing rank '+rank,'试摸 '+rank+' 点'),kind:'rank'}));
      if (!removedMeld) {
        action('families',t('Deal another family','换副牌型'),()=>{screen='families'; repaint();});
        action('challenge',t('Find the live rack','猜唯一全活'),challenge);
        action('remove',t('Remove a meld','抽掉一组'),removeRun);
      }
    } else {
      main=screen==='challenge' && verdict==='correct' ? removeRun : ()=>{screen='tray'; repaint();};
      label=screen==='challenge' && verdict==='correct' ? t('Remove a meld','抽掉一组')
        :t('Inspect this rack','回桌试摸');
      for (const id of researchFamilies) {
        const vector=researchHand(n,id).join('');
        action('family-'+id,familyName(id)+'  '+vector,()=>screen==='challenge'?nominate(id):chooseFamily(id),
          {pressed:id===family && (screen==='families'||verdict!==''),kind:'family',
            description:t('Family '+familyName(id)+'. Rank counts '+vector,'牌型 '+familyName(id)+'，各点张数 '+vector)});
      }
    }
    for (const order of researchOrders) {
      action('order-'+order,t(3*order+' ranks',(3*order)+' 种点数'),()=>setOrder(order),{pressed:n===order,kind:'order'});
    }
    if (chat) action('talk',t('Ask sun123zxy','问 sun123zxy'),()=>chat(context()),{kind:'nav'});
    action('exit',t('Original game','回原牌局'),exit,{kind:'nav'});
    const stock=wall==='four'?t('4 copies per rank','每种四张'):t('Unlimited copies','不限张数');
    const meta=t(ranks.length+' ranks','点数 1–'+ranks.length)+' · '+stock+' · '+t(hand.length+' tiles',hand.length+' 张起手')+
      (verifiedN===n ? t(' · Live rack found',' · 已找出全活型') : '');
    return {title,hint:hint(),choices,act:main,label,fieldUI:'sun-lab',meta};
  }
  return {context,artState,describe};
}
