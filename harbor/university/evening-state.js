import {homeMementos} from './evening-home-items.js';

import {cleanAlbum,updateAlbum} from './memory-book-data.js';

const storageKey = 'university-island.after-class.v1';
const notePrefix = storageKey + '.note.';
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
  state.album=cleanAlbum(value?.album);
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
      let current = latest === raw ? state : read(latest);
      raw = latest;
      // Older evenings kept notes alongside checkpoints. Once edited, each
      // topic has its own key so a simultaneous checkpoint cannot overwrite it.
      const notes = {...current.notes};
      for (const key of noteFields) {
        const text = storage.getItem(notePrefix + key);
        if (text !== null) notes[key] = text;
      }
      if (noteFields.some(key => notes[key] !== current.notes[key])) current = clean({...current,notes});
      return {storage, current};
    } catch { return {storage:null, current:state}; }
  }
  state = currentStore().current;
  function publish(next) {
    if (JSON.stringify(next) === JSON.stringify(state)) return;
    state = next;
    for (const listener of listeners) listener(state);
  }
  function change(make) {
    const {storage, current} = currentStore();
    const next = clean(make(current));
    const encoded = JSON.stringify(next);
    if (storage) {
      try {
        if (raw !== encoded) storage.setItem(storageKey,encoded);
        raw = encoded;
      } catch { /* A later attempt can succeed once space or permission returns. */ }
    }
    publish(next);
    return state;
  }
  function saveNote(key,value,expected) {
    if (!noteFields.includes(key) || typeof value!=='string') return false;
    const {storage,current}=currentStore();
    const text=value.slice(0,240);
    if (storage && (expected===undefined || expected===current.notes[key] || text===current.notes[key])) {
      try {
        storage.setItem(notePrefix+key,text);
        publish(clean({...current,notes:{...current.notes,[key]:text}}));
        return true;
      } catch { /* Keep the draft available for retry. */ }
    }
    publish(current);
    return false;
  }
  function onStorage(event) {
    if (event.key === null) raw=undefined;
    if (event.key === storageKey || event.key === null || event.key.startsWith(notePrefix)) {
      publish(currentStore().current);
    }
  }
  host.addEventListener?.('storage',onStorage);
  return {
    get:() => state,
    set:patch => {
      for (const [key,value] of Object.entries(patch?.notes??{})) saveNote(key,value);
      return change(s => ({...s,...patch,notes:{...s.notes,...patch?.notes}}));
    },
    saveNote,
    remember:(id,action='find',record)=>change(s=>({...s,album:updateAlbum(s.album,id,action,record)})),
    start:() => change(s => s.active ? s : {
      active:true, album:s.album, shelf:s.shelf, deskItem:s.deskItem, deskPath:s.deskPath, packed:s.packed, notes:s.notes,homeLayout:s.homeLayout,
    }),
    finish:item => change(s => !s.active || !homeMementos(s).includes(item) ? s : {
      ...s, active:false, deskItem:item, deskPath:item==='annotated' ? s.draftPath : s.deskPath, shelf:[...s.shelf,item],
    }),
    subscribe(listener) { listeners.add(listener); return () => listeners.delete(listener); },
    dispose() { host.removeEventListener?.('storage',onStorage); listeners.clear(); },
  };
}
