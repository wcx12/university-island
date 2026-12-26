import {prints} from './campus-post-data.js';

// The saved edit is three references. Neither pictures nor notes are copied.
// Each position has its own vocabulary, including the three real leaf colours.
export const rollKey='university-island.last-roll.v1';
const ids=[
  ['island','gate','letter','leaf-green','leaf-gold','leaf-umber'],
  ['lake','books','science','residence','path','chalk-friends','chalk-strangers',
    'north-ducks','north-fish','north-alpaca','peel-library','peel-court',...prints.map(p=>'photo-'+p.id)],
  ['home','terrace','return','group'],
];

function valid(idsToSave){
  return Array.isArray(idsToSave)&&idsToSave.length===3&&ids.every((allowed,i)=>allowed.includes(idsToSave[i]));
}

export function readRoll(host=window){
  let raw;
  try{raw=host.localStorage.getItem(rollKey);}catch{return {status:'unavailable'};}
  if(raw===null)return {status:'ok',raw,frames:null};
  if(typeof raw==='string'&&raw.length<=160){
    try{
      const data=JSON.parse(raw);
      if(data?.v===1&&Object.keys(data).length===2&&(data.frames===null||valid(data.frames))){
        return {status:'ok',raw,frames:data.frames};
      }
    }catch{}
  }
  return {status:'protected'};
}

export function saveRoll(previous,frames,host=window){
  if(frames!==null&&!valid(frames))return {status:'invalid'};
  if(previous?.status==='protected')return previous;
  const current=readRoll(host);
  if(current.status!=='ok')return current;
  if(current.raw!==(previous?.raw??null))return {status:'conflict'};
  if(JSON.stringify(current.frames)===JSON.stringify(frames))return current;
  try{
    const raw=JSON.stringify({v:1,frames});
    host.localStorage.setItem(rollKey,raw);
    const check=readRoll(host);
    if(check.status!=='ok')return check;
    if(check.raw===raw)return check;
    return {status:check.raw===current.raw?'unavailable':'conflict'};
  }catch{return {status:'unavailable'};}
}

// Never substitute a missing leaf or lost photo silently. A later return
// can recover the exact arrangement without rewriting the stored reference.
export function locateFrames(deck,ids){
  if(!valid(ids))return null;
  const picked=deck.map((pool,i)=>pool.find(card=>card.id===ids[i]));
  return picked.every(Boolean)?picked:null;
}
