// Kitchen orders belong to the current tab; the two postcard stamps survive visits.
const mealPrefix = 'wcx12.university.dining.v1.';
export const stampPrefix = 'wcx12.university.postcard.v1.';
export const tableTurn = 4500;
const meals = new Map();
const sessionStamps = new Set();
const unsavedStamps = new Set();
const spiceLevels = ['mild', 'medium', 'hot'];
export const marinades=[['cumin','Cumin','孜然'],['honey','Honey','蜂蜜']];
export function grillResult(meal,t) {
  const side=meal.firstPiece??0;
  const honey=meal.marinade==='honey';
  const ideal=side===(honey?1:2);
  return (honey?t('Honey · ','蜂蜜 · '):t('Cumin · ','孜然 · '))+
    (ideal?t('The first piece came off at its best.','先翻的那块火候刚好。'):
      honey?t('Caramel edges on the middle piece.','中间那块烤出了焦糖脆边。'):t('Extra toasted spices on the right.','右边的孜然烤得格外香。'));
}
export function grillTip(meal,t){
  return meal.marinade==='honey'?t('Honey browns first in the middle.','蜂蜜容易上色，中间火旺，先翻中间更嫩。'):t('The cumin on the right is already sizzling.','右边的孜然已经滋滋响了，先翻右边更嫩。');
}
export function fishReaction(spice,t){
  return spice==='hot'?t('Your lips tingle. A glass of plum juice arrives.','辣得直吸气，店员递来一杯酸梅汤。'):
    spice==='medium'?t('The heat builds. Pass the rice!','辣味慢慢上来，正好拌一碗米饭。'):t('A little heat, then the sweetness of the fish.','微微发麻，能尝到鱼肉的鲜甜。');
}
const stages = {
  grill: ['door', 'queue', 'seated', 'grilling', 'served', 'finished'],
  fish: ['order', 'served', 'finished'],
};

function storedMeal(venue) {
  if (meals.has(venue)) return meals.get(venue);
  let saved;
  try { saved = JSON.parse(sessionStorage.getItem(mealPrefix + venue)); }
  catch { /* Storage can be unavailable in private browsing. */ }
  if (!stages[venue].includes(saved?.stage) || (saved.stage === 'queue' && !Number.isFinite(saved.readyAt))) {
    saved = {stage: stages[venue][0]};
  }
  const meal = {
    stage: saved.stage,
    marinade:saved.marinade==='honey'?'honey':'cumin',
    firstPiece:[0,1,2].includes(saved.firstPiece)?saved.firstPiece:null,
    readyAt: Number.isFinite(saved.readyAt) ? saved.readyAt : 0,
    flipped: Number.isInteger(saved.flipped) ? saved.flipped & 7 : 0,
    spice: spiceLevels.includes(saved.spice) ? saved.spice : 'mild',
    bites: Number.isInteger(saved.bites) ? Math.max(0, Math.min(2, saved.bites)) : 0,
  };
  if (venue === 'grill') meal.sharedPiece = [0,1,2].includes(saved.sharedPiece) ? saved.sharedPiece : -1;
  meals.set(venue, meal);
  return meal;
}

export function getMeal(venue, now = Date.now()) {
  const meal = storedMeal(venue);
  const waiting = meal.stage === 'queue' ? Math.max(0, Math.min(2, Math.ceil((meal.readyAt - now) / tableTurn))) : 0;
  const ticket = meal.readyAt ? 'A' + (Math.floor(meal.readyAt / 1000) % 90 + 10) : '';
  return {...meal, waiting, ticket};
}

export function hasStamp(venue) {
  if (unsavedStamps.has(venue)) return true;
  try { return localStorage.getItem(stampPrefix + venue) === '1'; }
  catch { return sessionStamps.has(venue); }
}

export function hasUnsavedStamps() { return unsavedStamps.size > 0; }

function collectStamp(venue) {
  if (hasStamp(venue)) return false;
  sessionStamps.add(venue);
  try { localStorage.setItem(stampPrefix + venue, '1'); }
  catch { unsavedStamps.add(venue); }
  return true;
}

function grillStep(meal, action, now) {
  if (meal.sharedPiece === -1 && ['grilling','served'].includes(meal.stage) && /^share-[012]$/.test(action)) {
    const index = Number(action.at(-1));
    if (meal.flipped & (1 << index)) return {sharedPiece:index};
  }
  if (['queue','seated'].includes(meal.stage) && marinades.some(([id])=>action==='marinade-'+id)) return {marinade:action.slice(9)};
  switch (meal.stage) {
    case 'door':
      if (action === 'ticket') return {stage: 'queue', firstPiece:null, readyAt: now + 2 * tableTurn, flipped: 0, sharedPiece:-1};
      break;
    case 'queue':
      if (action === 'sit' && now >= meal.readyAt) return {stage: 'seated'};
      break;
    case 'seated':
      if (action === 'lay-meat') return {stage: 'grilling'};
      break;
    case 'grilling':
      if (/^flip-[012]$/.test(action)) {
        const flipped = meal.flipped | (1 << Number(action.at(-1)));
        if (flipped !== meal.flipped) return {flipped, firstPiece:meal.firstPiece??Number(action.at(-1)), stage: flipped === 7 ? 'served' : 'grilling'};
      }
      break;
    case 'served':
      if (action === 'eat-meat') return {stage: 'finished'};
      break;
    case 'finished':
      if (action === 'again') return {stage: 'door', readyAt: 0, flipped: 0, sharedPiece:-1};
  }
}

function fishStep(meal, action) {
  switch (meal.stage) {
    case 'order':
      if (action === 'order-fish') return {stage: 'served', bites: 0};
      if (action.startsWith('spice-')) {
        const spice = action.slice(6);
        if (spiceLevels.includes(spice) && spice !== meal.spice) return {spice};
      }
      break;
    case 'served':
      if (action === 'eat-fish') return meal.bites < 2 ? {bites: meal.bites + 1} : {stage: 'finished'};
      if (action === 'finish-fish' && meal.bites > 0) return {stage: 'finished'};
      break;
    case 'finished':
      if (action === 'again') return {stage: 'order', bites: 0};
  }
}

export function advanceMeal(venue, action, now = Date.now()) {
  if (!Object.hasOwn(stages, venue) || typeof action !== 'string') return false;
  const meal = storedMeal(venue);
  const changes = venue === 'grill' ? grillStep(meal, action, now) : fishStep(meal, action);
  if (!changes) return false;
  const next = {...meal, ...changes};
  const stampAdded = next.stage === 'finished' && collectStamp(venue);
  meals.set(venue, next);
  try { sessionStorage.setItem(mealPrefix + venue, JSON.stringify(next)); }
  catch { /* Retain the order in memory if session storage is unavailable. */ }
  globalThis.dispatchEvent?.(new CustomEvent('islanddiningchange', {detail: {venue, stampAdded}}));
  return true;
}
