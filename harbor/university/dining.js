import { drawDining } from './dining-art.js';
import { marinades, grillTip, grillResult, fishReaction, advanceMeal, getMeal, tableTurn } from './dining-state.js';

const spices = [['mild','Mild','微辣'], ['medium','Medium','中辣'], ['hot','Hot','重辣']];

function refreshDining(event) {
  for (const panel of document.querySelectorAll('[data-dining]')) {
    if (panel.dataset.dining === event.detail.venue) panel.dispatchEvent(new Event('diningrefresh'));
  }
}

function element(tag, name, text = '') {
  const node = document.createElement(tag);
  node.className = name;
  node.textContent = text;
  return node;
}

export function createDining(venue, t) {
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

  let state;
  let queueTimer;
  function button(container, action, label, className = 'ex-option') {
    const node = element('button', className, label);
    node.type = 'button';
    node.dataset.diningAction = action;
    node.onclick = () => advanceMeal(venue, action);
    container.append(node);
    return node;
  }
  function main(action, label) {
    return button(controls, action, label, 'ex-option dining-primary');
  }
  function grillControls(waiting) {
    if (waiting || state.stage==='seated') {
      for(const [id,en,zh] of marinades) button(controls,'marinade-'+id,t(en,zh)).setAttribute('aria-pressed',String(state.marinade===id));
    }
    switch (state.stage) {
      case 'door':
        main('ticket', t('Take a number','领一张等位号'));
        return t('Two tables ahead of you. Pick up a ticket by the door.', '门口还有两桌在等。先取一张号票吧。');
      case 'queue': {
        const ticket = state.ticket;
        if (waiting) {
          button(controls,'leave',t('Go for a walk','先去逛逛')).onclick = () => section.closest('dialog')?.close();
          // Only two table changes need painting. Returning to the restaurant reads the clock again.
          const nextCall = state.readyAt - (waiting - 1) * tableTurn;
          queueTimer = setTimeout(() => { if (section.isConnected) render(); }, Math.max(0, nextCall - Date.now()) + 20);
          return t('Ticket ' + ticket + ' · ' + (waiting === 1 ? '1 table' : '2 tables') + ' ahead. Choose your marinade.',
            '你的号码 ' + ticket + '，前面还有 ' + waiting + ' 桌。先选个腌料吧。');
        }
        main('sit', t('Take your seat','入座'));
        return t('Ticket ' + ticket + ', your table is ready.', '叫到 ' + ticket + ' 了，桌子给你留着。');
      }
      case 'seated':
        main('lay-meat', t('Lay out the meat','把三块肉铺上烤炉'));
        return t('The grate is hot and the tongs are on the table.', '炉子热起来了，桌边放着烤肉夹。');
      case 'grilling': {
        const names = [t('Left','左边'),t('Middle','中间'),t('Right','右边')];
        let cooked = 0;
        for (let i = 0; i < names.length; i++) {
          const bit = 1 << i;
          const done = Boolean(state.flipped & bit);
          if (done) cooked++;
          if (i === state.sharedPiece) continue;
          const node = button(spots, 'flip-' + i, done ? '✓' : t('Flip','翻面'), 'dining-piece');
          node.style.setProperty('--piece-x', [25,50,75][i] + '%');
          node.setAttribute('aria-label', done ? t(names[i] + ' piece already flipped', names[i] + '的肉已翻面') :
            t('Flip the ' + names[i].toLowerCase() + ' piece', '给' + names[i] + '的肉翻面'));
          node.disabled = done;
        }
        return grillTip(state,t)+' '+t('Use the tongs to turn each piece. ' + cooked + ' of 3 turned.', '拿起夹子，点炉上的肉翻面。已翻 ' + cooked + ' / 3 块。');
      }
      case 'served':
        main('eat-meat', t('Taste the grilled meat','夹起烤肉，开吃'));
        return grillResult(state,t);
      default:
        main('again', t('Come for another meal','再来吃一顿'));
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
        const choice = button(choices, 'spice-' + id, t(en,zh));
        choice.setAttribute('aria-pressed', String(id === spice[0]));
      }
      controls.append(choices);
      main('order-fish', t('Order grilled fish','点烤鱼'));
      return t('Pick the heat for your pan of fish.', '这锅鱼想吃多辣？选好辣度就可以下单。');
    }
    if (state.stage === 'served') {
      const actions = [t('Take a bite','夹一筷子鱼肉'), t('Dip a bite in the broth','蘸一蘸汤汁再尝'), t('Eat the last bite','吃掉最后一口')];
      main('eat-fish', actions[state.bites]);
      if (state.bites) button(controls,'finish-fish',t('Finish the meal','吃好了'));
      return [t('Your ' + spice[1].toLowerCase() + ' grilled fish is ready. Try a piece from the middle.',
        '你点的' + spice[2] + '烤鱼上桌了，先夹块鱼肚尝尝。'),
        fishReaction(state.spice,t),
        t('The broth clings to the fish. A final bite is waiting by the tail.', '汤汁裹住了鱼肉，鱼尾旁还剩最后一口。')][state.bites];
    }
    main('again', t('Order another pan','再点一锅'));
    return fishReaction(state.spice,t)+' '+t('Chopsticks down. The fish stamp is on your postcard below.', '放下筷子，小鱼章已经盖在下方的明信片上。');
  }
  function render() {
    clearTimeout(queueTimer);
    const previous = section.contains(document.activeElement) && document.activeElement.dataset.diningAction;
    state = getMeal(venue);
    const waiting = state.waiting;
    section.dataset.diningStage = state.stage;
    spots.replaceChildren();
    controls.replaceChildren();
    drawDining(art, venue, state);
    const text = grill ? grillControls(waiting) : fishControls();
    const note = grill && state.sharedPiece >= 0 ? t(' Lang Erxia had one piece.', ' 其中一块分给了狼二夏。') : '';
    if (caption.textContent !== text + note) caption.textContent = text + note;
    if (previous) {
      const buttons = [...section.querySelectorAll('button:enabled')];
      const next = buttons.find(node => node.dataset.diningAction === previous) || buttons[0];
      next?.focus({preventScroll:true});
    }
  }
  section.addEventListener('diningrefresh', render);
  window.addEventListener('islanddiningchange', refreshDining);
  render();
  return section;
}
