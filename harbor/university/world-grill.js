import { getMeal, advanceMeal, tableTurn } from './dining-state.js';
import { createGrillPatio } from './grill-patio.js';

export function createWorldGrill({scene, lang, stops, activities}) {
  const site = stops.find(stop => stop.id === 'grill');
  const t = (en, zh) => lang === 'zh' ? zh : en;
  const patio = createGrillPatio(scene, site);
  // The standing positions clear both the furniture and the pedestrian/cycle approach.
  const host = {
    id:'grill-host', mode:'walk', x:site.x+4.25, z:site.z+2.6, radius:1.55,
    pinX:site.x+4.24, pinY:2.97, pinZ:site.z+.85,
    title:t('Ticket counter','取号台'),
    view:{x:site.x+2.5,y:1.0,z:site.z+1.9,width:9.2,height:6.5},
  };
  const table = {
    id:'grill-table', mode:'walk', x:site.x-4.10, z:site.z+4.70, radius:1.65,
    pinX:site.x-4.10, pinY:1.55, pinZ:site.z+3.20,
    title:t('Charcoal grill','炭火烤桌'),
    view:{x:site.x-4.10,y:.86,z:site.z+3.65,width:7.4,height:5.5},
  };
  const locations = [t('left','左边'), t('middle','中间'), t('right','右边')];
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
  function update(elapsed) {
    const now = Date.now();
    readMeal(now);
    patio.update(elapsed, meal, meal.waiting, now);
  }
  function interactions() {
    readMeal(Date.now());
    switch (meal.stage) {
      case 'door':
        return [{...host, label:t('Take a number','领等位号'), act:doAtGrill('ticket'),
          hint:t('Two diners are ahead of you at the door.', '门口有两位客人在等位。')}];
      case 'queue': {
        if (meal.waiting) {
          const queue = t(meal.waiting === 2 ? '2 tables ahead' : '1 table ahead', '前面还有 ' + meal.waiting + ' 桌');
          return [{...host, title:meal.ticket+' · '+queue, label:queue,
            hint:t('Your number is '+meal.ticket+'. You can watch the line or come back later.',
              '你拿到的是 '+meal.ticket+' 号。可以看队伍往前走，也可以去别处逛逛。')}];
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
        return [{...table, label:t('Lay the meat on the grate','把肉铺上烤炉'), act:doAtGrill('lay-meat'),
          hint:t('The coals are glowing. The tongs are on the table.', '炭火亮了。烤夹就在手边。')}];
      case 'grilling': {
        const choices = locations.flatMap((name,i) => meal.flipped & (1 << i) ? [] : [{
          id:'grill-flip-'+i, label:t('Flip '+name, '翻'+name+'这块'), act:doAtGrill('flip-'+i), mesh:patio.meats[i],
        }]);
        return [{...table, label:t('Turn the next piece','翻一块肉'), act:choices[0]?.act, choices,
          hint:t('Tap a piece on the grate to turn it. '+(3-choices.length)+' / 3 turned.',
            '点烤网上的肉翻面，已翻 '+(3-choices.length)+' / 3 块。')}];
      }
      case 'served':
        return [{...table, label:t('Taste the grilled meat','夹起烤肉开吃'), act:doAtGrill('eat-meat'),
          hint:t('All three pieces have browned.', '三块肉都烤出了焦纹。')}];
      case 'finished':
        return [
          {...table, label:t('Meal complete','用餐结束'), title:t('Flame stamp collected','已盖火苗章'),
            hint:t('Your island postcard now bears the flame stamp.', '火苗章已经盖在你的大学岛明信片上。')},
          {...host, label:t('Take a new number','重新取号'), act:() => {
            return order('again') && order('ticket');
          }, hint:t('There is another barbecue if you want one.', '想再烤一盘，可以重新排队。')},
        ];
      default: return [];
    }
  }
  function dispose() {
    globalThis.removeEventListener?.('islanddiningchange', onOrderChange);
    patio.dispose?.();
  }
  return {update, interactions, dispose};
}
