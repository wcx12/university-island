import { Vector3 } from 'three';
import { marinades, grillTip, grillResult, getMeal, advanceMeal, tableTurn } from './dining-state.js';
import { createGrillPatio } from './grill-patio.js';

export function createWorldGrill({scene, lang, stops, activities, world}) {
  const site = stops.find(stop => stop.id === 'grill');
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const patio = createGrillPatio(scene, site);
  const companion = world?.companion;
  // The standing positions clear both the furniture and the pedestrian/cycle approach.
  const host = {
    id:'grill-host', mode:'walk', x:site.x+4.25, z:site.z+2.6, radius:1.55,
    pinX:site.x+4.24, pinY:2.97, pinZ:site.z+.85,
    title:t('Ticket counter','取号台'),
    view:{x:site.x+2.5,y:1.0,z:site.z+1.9,width:9.2,height:6.5},
  };
  const table = {
    id:'grill-table', mode:'walk', x:site.x-4.10, z:site.z+4.70, radius:1.65,
    pinX:site.x-4.10, pinY:1.90, pinZ:site.z+2.89,
    title:t('Charcoal grill','炭火烤桌'),
    view:{x:site.x-4.10,y:1.12,z:site.z+3.56,width:5.95,height:4.4,
      cameraOffset:new Vector3(13,50,33).normalize().multiplyScalar(235)},
  };
  const locations = [t('left','左边'), t('middle','中间'), t('right','右边')];
  const sharedView = {...table.view,x:site.x-4.25,y:1.10,z:site.z+3.20,width:7.2,height:5.4};
  let meal, nextCallAt = -Infinity;
  function invalidate() { nextCallAt = -Infinity; }
  function onOrderChange(event) {
    if (event.detail?.venue === 'grill') invalidate();
  }
  globalThis.addEventListener?.('islanddiningchange', onOrderChange);
  function readMeal(now) {
    // The same order is available in the restaurant panel. Between actions, only
    // a scheduled table call can change the count shown at the door.
    if (now >= nextCallAt) {
      meal = getMeal('grill', now);
      nextCallAt = meal.waiting ? meal.readyAt-(meal.waiting-1)*tableTurn : Infinity;
    }
    return meal;
  }
  function order(action) {
    const changed = advanceMeal('grill', action);
    if (changed) invalidate();
    return changed;
  }
  const doAtGrill = action => () => order(action);
  function update(elapsed, dt, player) {
    const now = Date.now();
    readMeal(now);
    if (companion?.diningState && (meal.stage === 'door' || meal.stage === 'queue' ||
        (player && (player.mode !== 'walk' || Math.hypot(player.x-table.x,player.z-table.z) > 6)))) {
      companion.leaveTable();
    }
    patio.update(elapsed, dt, meal, meal.waiting, now, meal.sharedPiece, player);
  }
  function canInvite() {
    return companion?.following && !companion.diningState &&
      Math.hypot(companion.position.x-table.x,companion.position.z-table.z) <= 4.75;
  }
  function inviteWolf() {
    if (canInvite() && companion.inviteToTable(patio.seat)) {
      return t('Lang Erxia is coming around to the empty seat.', '狼二夏正绕到桌对面的空位。');
    }
  }
  function sharePiece(index) {
    const current = readMeal(Date.now());
    if (companion?.diningState !== 'seated' || current.sharedPiece !== -1 ||
        !['grilling','served'].includes(current.stage) || !(current.flipped & (1 << index))) return;
    if (companion.serveAtTable() && order('share-'+index)) {
      window.dispatchEvent(new Event('wolfsuppermemory'));
      return index===current.firstPiece?t('Lang Erxia smiles. “You saved me the first one!”','狼二夏笑了：“第一块就留给我啦！”'):t('“I’ll cook the next round,” says Lang Erxia.','狼二夏接过肉：“下一轮我来烤吧。”');
    }
  }
  function tableAction(label, act, hint, choices = []) {
    const descriptor = {...table, label, act, hint, choices};
    if (!companion?.following) return descriptor;
    const dining = companion.diningState;
    if (dining) descriptor.view=sharedView;
    if (canInvite() && meal.stage !== 'finished') {
      choices.push({id:'grill-invite-wolf',label:t('Eat together','招呼狼二夏一起吃'),act:inviteWolf});
    } else if (dining === 'walking') {
      descriptor.hint=t('Lang Erxia is walking around the grill.', '狼二夏正在绕过烤桌。');
    } else if (dining && meal.stage === 'finished') {
      choices.push({id:'grill-leave-together',label:t('Set off together','一起出发'),act:()=>companion.leaveTable()});
    } else if (dining === 'seated' && meal.sharedPiece === -1) {
      const shareable = ['grilling','served'].includes(meal.stage) && meal.flipped;
      if (shareable) {
        locations.forEach((name,i) => {
          if (meal.flipped & (1 << i)) choices.push({id:'grill-share-'+i,mesh:patio.meats[i],
            label:t('Give him the '+name+' piece','夹'+name+'这块给他'),act:()=>sharePiece(i)});
        });
        descriptor.hint=t('Tap a browned piece to share it, or finish cooking.', '点有焦纹的肉可以夹给狼二夏，生肉还可以继续翻。');
        if (meal.stage === 'served') descriptor.hint=t('Pick a piece for him, or start eating.', '点一块烤肉夹给狼二夏，也可以自己开吃。');
      } else {
        descriptor.hint=t('Lang Erxia is seated. You can pass him a piece once you have turned it.',
          '狼二夏坐好了。翻好一块肉，就能夹给他。');
      }
    }
    return descriptor;
  }
  const seasoning=()=>marinades.map(([id,en,zh])=>({id:'marinade-'+id,label:t(en,zh),selected:meal.marinade===id,act:doAtGrill('marinade-'+id)}));
  function interactions() {
    readMeal(Date.now());
    switch (meal.stage) {
      case 'door':
        return [{...host, label:t('Take a number','领等位号'), dismountLabel:t('Get out for a ticket','下车去取号'), act:doAtGrill('ticket'),
          hint:t('Two diners are ahead of you at the door.', '门口有两位客人在等位。')}];
      case 'queue': {
        if (meal.waiting) {
          const queue = t(meal.waiting === 2 ? '2 tables ahead' : '1 table ahead', '前面还有 ' + meal.waiting + ' 桌');
          return [{...host, title:meal.ticket+' · '+queue, label:'', choices:seasoning(),
            hint:t('Your number is '+meal.ticket+'. Choose a marinade while you wait.',
              '你拿到的是 '+meal.ticket+' 号。等位的时候，先选个腌料吧。')}];
        }
        const call = t('They called '+meal.ticket+'. Walk past the door to the grill under the flame sign.',
          '叫到 '+meal.ticket+' 了。沿着门面走到火苗招牌旁的烤桌。');
        return [
          {...table, title:meal.ticket+' · '+t('Table ready','请入座'),
            label:t('Take your place at the grill','到桌边就位'), act:doAtGrill('sit'), hint:call},
          // Keep the call visible to the person waiting at the counter and widen
          // the view again so the grill at the other end of the facade is visible.
          {...host, view:null, title:meal.ticket+' · '+t('Now seating','正在叫号'),
            label:t('Walk to the grill','走到烤桌旁'), act:() => activities.walkTo([table.x,table.z]), hint:call},
        ];
      }
      case 'seated':
        return [tableAction(t('Lay the meat on the grate','把肉铺上烤炉'),doAtGrill('lay-meat'),
          t('The coals are glowing. The tongs are on the table.', '炭火亮了。烤夹就在手边。'),seasoning())];
      case 'grilling': {
        const choices = locations.flatMap((name,i) => meal.flipped & (1 << i) ? [] : [{
          id:'grill-flip-'+i, label:t('Flip '+name, '翻'+name+'这块'), act:doAtGrill('flip-'+i), mesh:patio.meats[i],
        }]);
        return [tableAction(t('Turn the next piece','翻一块肉'),choices[0]?.act,
          grillTip(meal,t)+' '+t('Tap a piece on the grate to turn it. '+(3-choices.length)+' / 3 turned.',
            '点烤网上的肉翻面，已翻 '+(3-choices.length)+' / 3 块。'), choices)];
      }
      case 'served':
        return [tableAction(t('Taste the grilled meat','夹起烤肉开吃'),doAtGrill('eat-meat'),
          grillResult(meal,t))];
      case 'finished':
        return [
          {...tableAction(t('Meal complete','用餐结束'),null,
            t('Your island postcard now bears the flame stamp.', '火苗章已经盖在你的大学岛明信片上。')),
            title:t('Flame stamp collected','已盖火苗章')},
          {...host, label:t('Take a new number','重新取号'), act:() => {
            return order('again') && order('ticket');
          }, hint:t('There is another barbecue if you want one.', '想再烤一盘，可以重新排队。')},
        ];
      default: return [];
    }
  }
  function dispose() {
    if (companion?.diningState) companion.leaveTable();
    globalThis.removeEventListener?.('islanddiningchange', onOrderChange);
    patio.dispose?.();
  }
  return {update, interactions, dispose, bumpTargets:patio.bumpTargets};
}
