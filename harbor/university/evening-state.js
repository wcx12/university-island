import {homeMementos} from './evening-home-items.js';

const storageKey = 'university-island.after-class.v1';
const items = ['sketch', 'annotated', 'ticket', 'leaf', 'key'];
const words = {
  draft:['none','sketch','annotated'],
  draftPath:['','DCAB','DCBA'],
  deskPath:['','DCAB','DCBA'],
  turn:['','home','lake','food','center'],
  meal:['','rice','noodles','dumplings'],
  pause:['','lake'],
  friend:['','wolf','sun','eleven'],
  experiment:['','diagram','implementation','proof'],
  souvenir:['','ticket','leaf'],
  deskItem:['',...items],
  packed:['',...items],
  homeFloor:['main','upper','lower'],
  homeLayout:['','hillside'],
};
const flags = ['active','door','lamp','mealEaten'];
const noteFields = ['turn','meal','object','graduation'];

function clean(value) {
  const state = {};
  for (const key of flags) state[key] = value?.[key] === true;
  for (const [key, allowed] of Object.entries(words)) {
    state[key] = allowed.includes(value?.[key]) ? value[key] : allowed[0];
  }
  // The last choice drives a single prop; the pocket keeps everything
  // collected on the same walk, including older single-choice saves.
  for (const [list,key] of [['friends','friend'],['souvenirs','souvenir']]) {
    const saved=Array.isArray(value?.[list]) ? value[list] : [];
    state[list]=Object.freeze(words[key].filter(item=>item && (item===state[key] || saved.includes(item))));
  }
  state.shelf = Object.freeze(items.filter(item => Array.isArray(value?.shelf) && value.shelf.includes(item)));
  const point = value?.checkpoint;
  state.checkpoint = Array.isArray(point) && point.length === 3 && point.every(Number.isFinite) ?
    Object.freeze([...point]) : null;
  state.notes = Object.freeze(Object.fromEntries(noteFields.map(key => [
    key, typeof value?.notes?.[key] === 'string' ? value.notes[key].slice(0,240) : '',
  ])));
  return Object.freeze(state);
}

function read(raw) {
  try { return clean(JSON.parse(raw)); } catch { return clean(null); }
}

export function createEveningState(host = window) {
  let raw = null;
  let state = clean(null);
  const listeners = new Set();
  function currentStore() {
    try {
      const storage = host.localStorage;
      const latest = storage.getItem(storageKey);
      if (latest !== raw) {
        raw = latest;
        return {storage, current:read(latest)};
      }
      return {storage, current:state};
    } catch { return {storage:null, current:state}; }
  }
  state = currentStore().current;
  function publish(next) {
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    for (const listener of listeners) listener(state);
  }
  function change(make, requireStorage = false) {
    const {storage, current} = currentStore();
    const next = clean(make(current));
    const encoded = JSON.stringify(next);
    let saved = false;
    if (storage) {
      try {
        if (raw !== encoded) storage.setItem(storageKey,encoded);
        raw = encoded;
        saved = true;
      } catch { /* A later attempt can succeed once space or permission returns. */ }
    }
    // Keep a failed note edit in the form. Ordinary game progress can continue in memory.
    publish(requireStorage && !saved ? current : next);
    return {state, saved};
  }
  function onStorage(event) {
    if (event.key === storageKey || event.key === null) publish(currentStore().current);
  }
  host.addEventListener?.('storage',onStorage);
  return {
    get:() => state,
    set:patch => change(s => ({...s,...patch,notes:{...s.notes,...patch?.notes}})).state,
    saveNote:(key,value) => noteFields.includes(key) && change(s =>
      ({...s,notes:{...s.notes,[key]:value}}), true).saved,
    start:() => change(s => s.active ? s : {
      active:true, shelf:s.shelf, deskItem:s.deskItem, deskPath:s.deskPath, packed:s.packed, notes:s.notes,homeLayout:s.homeLayout,
    }).state,
    finish:item => change(s => !s.active || !homeMementos(s).includes(item) ? s : {
      ...s, active:false, deskItem:item, deskPath:item==='annotated' ? s.draftPath : s.deskPath, shelf:[...s.shelf,item],
    }).state,
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    dispose() { host.removeEventListener?.('storage',onStorage); listeners.clear(); },
  };
}
