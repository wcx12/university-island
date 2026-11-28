import { drawDining } from './dining-art.js';

// An order belongs to this tab's outing. The two postcard stamps live in localStorage.
const meals = new Map();
const keyPrefix = 'wcx12.university.dining.v1.';
const tableTurn = 4500;
const spices = [['mild','Mild','微辣'], ['medium','Medium','中辣'], ['hot','Hot','重辣']];

function loadMeal(venue) {
  let state = meals.get(venue);
  if (!state) {
    try { state = JSON.parse(sessionStorage.getItem(keyPrefix + venue)); } catch { /* A memory-only visit still works. */ }
  }
  const stages = venue === 'grill' ? ['door','queue','seated','grilling','served','finished'] : ['order','served','finished'];
  if (!stages.includes(state?.stage) || (state.stage === 'queue' && !Number.isFinite(state.readyAt))) {
    state = {stage: stages[0]};
  }
  return {
    ...state,
    flipped: Number.isInteger(state.flipped) ? state.flipped & 7 : 0,
    bites: Number.isInteger(state.bites) ? Math.max(0, Math.min(2, state.bites)) : 0,
    spice: spices.some(([id]) => id === state.spice) ? state.spice : 'mild',
  };
}

function element(tag, name, text = '') {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  return node;
}

export function createDining(venue, t, collectStamp) {
  const grill = venue === 'grill';
  const section = element('section', 'exhibit uni-exhibit dining-table');
  section.dataset.dining = venue;
  const title = element('h3', 'ex-title', grill ? t('At the charcoal grill', '围炉烤肉') : t('A pan of grilled fish', '上一锅烤鱼'));
  const scene = element('div', 'dining-scene');
  const art = element('canvas', 'dining-art');
  art.setAttribute('aria-hidden', 'true');
  const spots = element('div','dining-spots');
  scene.append(art, spots);
  const caption = element('p', 'dining-caption');
  caption.setAttribute('role', 'status');
  const controls = element('div','dining-controls');
  section.append(title, scene, caption, controls);

  let state = loadMeal(venue);
  let queueTimer;
  function update(change) {
    state = {...state, ...change};
    meals.set(venue, state);
    try { sessionStorage.setItem(keyPrefix + venue, JSON.stringify(state)); } catch { /* Retain the order in memory. */ }
    render();
  }
  function finish() {
    collectStamp();
    update({stage:'finished'});
  }
  function button(container, action, label, run, className = 'ex-option') {
    const node = element('button', className, label);
    node.type = 'button';
    node.dataset.diningAction = action;
    node.onclick = run;
    container.append(node);
    return node;
  }
  function main(action, label, run) {
    return button(controls, action, label, run, 'ex-option dining-primary');
  }
  function grillControls(waiting) {
    switch (state.stage) {
      case 'door':
        main('ticket', t('Take a number','领一张等位号'), () => update({stage:'queue', flipped:0, readyAt:Date.now() + 2 * tableTurn}));
        return t('Two tables ahead of you. Pick up a ticket by the door.', '门口还有两桌在等。先取一张号票吧。');
      case 'queue': {
        const ticket = 'A' + String(Math.floor(state.readyAt / 1000) % 90 + 10);
        if (waiting) {
          button(controls,'leave',t('Go for a walk','先去逛逛'), () => section.closest('dialog')?.close());
          // Only two table changes need painting. Returning to the restaurant reads the clock again.
          const nextCall = state.readyAt - (waiting - 1) * tableTurn;
          queueTimer = setTimeout(() => { if (section.isConnected) render(); }, Math.max(0, nextCall - Date.now()) + 20);
          return t('Ticket ' + ticket + ' · ' + (waiting === 1 ? '1 table' : '2 tables') + ' ahead. Your place is held while you explore.',
            '你的号码 ' + ticket + '，前面还有 ' + waiting + ' 桌。出去逛逛，回来时号还在。');
        }
        main('sit', t('Take your seat','入座'), () => update({stage:'seated'}));
        return t('Ticket ' + ticket + ', your table is ready.', '叫到 ' + ticket + ' 了，桌子给你留着。');
      }
      case 'seated':
        main('lay-meat', t('Lay out the meat','把三块肉铺上烤炉'), () => update({stage:'grilling'}));
        return t('The grate is hot and the tongs are on the table.', '炉子热起来了，桌边放着烤肉夹。');
      case 'grilling': {
        const names = [t('Left','左边'),t('Middle','中间'),t('Right','右边')];
        let cooked = 0;
        for (let i = 0; i < names.length; i++) {
          const bit = 1 << i;
          const done = Boolean(state.flipped & bit);
          if (done) cooked++;
          const node = button(spots, 'flip-' + i, done ? '✓' : t('Flip','翻面'), () => {
            const flipped = state.flipped | bit;
            update({flipped, stage: flipped === 7 ? 'served' : 'grilling'});
          }, 'dining-piece');
          node.style.setProperty('--piece-x', [25,50,75][i] + '%');
          node.setAttribute('aria-label', done ? t(names[i] + ' piece already flipped', names[i] + '的肉已翻面') :
            t('Flip the ' + names[i].toLowerCase() + ' piece', '给' + names[i] + '的肉翻面'));
          node.disabled = done;
        }
        return t('Use the tongs to turn each piece. ' + cooked + ' of 3 turned.', '拿起夹子，点炉上的肉翻面。已翻 ' + cooked + ' / 3 块。');
      }
      case 'served':
        main('eat-meat', t('Taste the grilled meat','夹起烤肉，开吃'), finish);
        return t('Both sides are browned. Eat while the edges are crisp.', '两面都烤出了焦纹，趁边缘还脆，夹一块尝尝。');
      default:
        main('again', t('Come for another meal','再来吃一顿'), () => update({stage:'door', flipped:0}));
        return t('That was the last bite. Find the flame stamp on your postcard below.', '最后一口吃完了，火苗章在下方的明信片上。');
    }
  }
  function fishControls() {
    const spice = spices.find(([id]) => id === state.spice) || spices[0];
    if (state.stage === 'order') {
      const choices = element('div','dining-spices');
      choices.setAttribute('role','group');
      choices.setAttribute('aria-label',t('Spice level','选择辣度'));
      for (const [id, en, zh] of spices) {
        const choice = button(choices, 'spice-' + id, t(en,zh), () => update({spice:id}));
        choice.setAttribute('aria-pressed', String(id === spice[0]));
      }
      controls.append(choices);
      main('order-fish', t('Order grilled fish','点烤鱼'), () => update({stage:'served', bites:0}));
      return t('Pick the heat for your pan of fish.', '这锅鱼想吃多辣？选好辣度就可以下单。');
    }
    if (state.stage === 'served') {
      const actions = [t('Take a bite','夹一筷子鱼肉'), t('Dip a bite in the broth','蘸一蘸汤汁再尝'), t('Eat the last bite','吃掉最后一口')];
      main('eat-fish', actions[state.bites], () => state.bites >= 2 ? finish() : update({bites:state.bites + 1}));
      if (state.bites) button(controls,'finish-fish',t('Finish the meal','吃好了'),finish);
      return [t('Your ' + spice[1].toLowerCase() + ' grilled fish is ready. Try a piece from the middle.',
        '你点的' + spice[2] + '烤鱼上桌了，先夹块鱼肚尝尝。'),
        t('The fish flakes apart. There is still sizzling broth in the pan.', '筷子一拨，鱼肉就散开了。锅底的汤汁还咕嘟着。'),
        t('The broth clings to the fish. A final bite is waiting by the tail.', '汤汁裹住了鱼肉，鱼尾旁还剩最后一口。')][state.bites];
    }
    main('again', t('Order another pan','再点一锅'), () => update({stage:'order', bites:0}));
    return t('Chopsticks down. The fish stamp is on your postcard below.', '放下筷子，小鱼章已经盖在下方的明信片上。');
  }
  function render() {
    clearTimeout(queueTimer);
    const previous = section.contains(document.activeElement) && document.activeElement.dataset.diningAction;
    const waiting = state.stage === 'queue' ? Math.max(0, Math.min(2, Math.ceil((state.readyAt - Date.now()) / tableTurn))) : 0;
    section.dataset.diningStage = state.stage;
    spots.replaceChildren();
    controls.replaceChildren();
    drawDining(art, venue, {...state, waiting});
    const text = grill ? grillControls(waiting) : fishControls();
    if (caption.textContent !== text) caption.textContent = text;
    if (previous) {
      const buttons = [...section.querySelectorAll('button:enabled')];
      const next = buttons.find(node => node.dataset.diningAction === previous) || buttons[0];
      next?.focus({preventScroll:true});
    }
  }
  render();
  return section;
}
