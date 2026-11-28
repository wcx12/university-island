import {getMeal, tableTurn} from './dining-state.js';

const reminderKey = 'wcx12.university.last-table-call';

export function createPocketTicket({stage, lang, activities}) {
  const t = (en, zh) => lang === 'zh' ? zh : en;
  function make(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text) node.textContent = text;
    return node;
  }

  // Keep the map, number and photo clue in one stack even when the clue changes size.
  const rail = make('div','ticket-rail');
  const mini = stage.querySelector('#mini-map');
  const hunt = stage.querySelector('.hunt-tab');
  const pocket = make('div','grill-pocket');
  pocket.hidden = true;
  const stub = make('button','ticket-stub');
  stub.type = 'button';
  stub.id = 'grill-pocket-ticket';
  stub.setAttribute('aria-controls','grill-ticket-details');
  const number = make('b','ticket-number');
  const state = make('span','ticket-state');
  stub.append(number,state);
  const details = make('div','ticket-details');
  details.id = 'grill-ticket-details';
  const venue = make('strong','',t('Huo Lu Huo','火炉火'));
  const note = make('p','');
  const route = make('button','ticket-route',t('Route back','回火炉火路线'));
  route.type = 'button';
  route.id = 'grill-ticket-route';
  details.append(venue,note,route);
  pocket.append(stub,details);
  const live = make('span','ticket-call-live sr');
  live.setAttribute('role','status');
  live.setAttribute('aria-atomic','true');
  stage.append(rail,live);
  rail.append(mini,pocket,hunt);

  let timer, orderId, lastCall;
  try { lastCall = Number(sessionStorage.getItem(reminderKey)); } catch {}
  function expand(open) {
    details.hidden = !open;
    stub.setAttribute('aria-expanded',String(open));
  }
  expand(false);
  stub.onclick = () => expand(details.hidden);
  route.onclick = () => {
    if (getMeal('grill').stage !== 'queue') { sync(); return; }
    expand(false);
    activities.openHash('#to-grill');
    stage.querySelector('#overview')?.focus({preventScroll:true});
  };
  pocket.addEventListener('keydown', event => {
    if (event.key === 'Escape' && !details.hidden) {
      event.stopPropagation();
      expand(false);
      stub.focus();
    }
  });
  function closeOutside(event) {
    if (!details.hidden && !pocket.contains(event.target)) expand(false);
  }
  stage.addEventListener('pointerdown',closeOutside);

  function sync() {
    clearTimeout(timer);
    const now = Date.now();
    const meal = getMeal('grill',now);
    const waiting = meal.stage === 'queue';
    pocket.hidden = !waiting;
    rail.classList.toggle('has-ticket',waiting);
    if (!waiting) {
      expand(false);
      orderId = null;
      live.textContent = '';
      return;
    }
    if (orderId !== meal.readyAt) {
      orderId = meal.readyAt;
      expand(false);
      pocket.classList.remove('just-called');
      live.textContent = '';
    }
    const ready = meal.waiting === 0;
    number.textContent = meal.ticket;
    state.textContent = ready ? t('Called','请入座') : t(meal.waiting+' ahead','前面 '+meal.waiting+' 桌');
    note.textContent = ready ? t('Your table is ready.','叫到你了，可以去烤桌旁了。') :
      t(meal.waiting===1 ? 'One table ahead of you.' : meal.waiting+' tables ahead of you.',
        '还有 '+meal.waiting+' 桌在你前面。');
    stub.setAttribute('aria-label',venue.textContent+' · '+meal.ticket+' · '+note.textContent);
    pocket.toggleAttribute('data-called',ready);
    if (!ready) {
      const nextCall = meal.readyAt - (meal.waiting-1)*tableTurn;
      timer = setTimeout(sync,Math.max(1,nextCall-now+1));
    } else if (!document.hidden && !stage.ownerDocument.querySelector('dialog[open]') && lastCall !== meal.readyAt) {
      live.textContent = t('Huo Lu Huo is calling '+meal.ticket+'. Your grill is ready.',
        '火炉火叫到 '+meal.ticket+' 号了，可以回店入座。');
      pocket.classList.add('just-called');
      lastCall = meal.readyAt;
      try { sessionStorage.setItem(reminderKey,String(lastCall)); } catch {}
    }
  }
  const onMeal = event => { if (event.detail?.venue==='grill') sync(); };
  window.addEventListener('islanddiningchange',onMeal);
  window.addEventListener('pageshow',sync);
  document.addEventListener('visibilitychange',sync);
  document.addEventListener('close',sync,true);
  sync();
  return {dispose() {
    clearTimeout(timer);
    window.removeEventListener('islanddiningchange',onMeal);
    window.removeEventListener('pageshow',sync);
    document.removeEventListener('visibilitychange',sync);
    document.removeEventListener('close',sync,true);
    stage.removeEventListener('pointerdown',closeOutside);
    stage.append(mini,hunt);
    rail.remove();
    live.remove();
  }};
}
