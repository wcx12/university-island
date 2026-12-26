import {periods} from './campus-time.js';
import {createLocalDraft} from './local-draft.js';

// One errand, two possible paths. Neither the shared journal nor the saved
// graduation decision is opened here. Only the first bookmark on each path
// is kept, including the choice of reply and the light when it was made.
export const orangeKey='university-island.oranges.v1';
export const stops=['library','court'];
const ways=['share','whole'];
const lights=periods.map(([key])=>key);
const blank=()=>({v:1,stage:'offer',stop:'',way:'',light:'',kept:{}});
const keys=(obj,names)=>obj&&typeof obj==='object'&&!Array.isArray(obj)&&
  Object.keys(obj).length===names.length&&names.every(key=>Object.hasOwn(obj,key));

function valid(s){
  if(!keys(s,['v','stage','stop','way','light','kept'])||s.v!==1||!s.kept||typeof s.kept!=='object'||Array.isArray(s.kept))return false;
  for(const [id,item] of Object.entries(s.kept)){
    if(!stops.includes(id)||!keys(item,['way','light'])||!ways.includes(item.way)||!lights.includes(item.light))return false;
  }
  if(s.stage==='offer')return s.stop===''&&s.way===''&&s.light==='';
  if(!stops.includes(s.stop))return false;
  if(s.stage==='carry')return s.way===''&&s.light==='';
  return ways.includes(s.way)&&lights.includes(s.light)&&(s.stage==='back'||s.stage==='done'&&!!s.kept[s.stop]);
}

export function orangeStop(state){
  return state.stage==='carry'?state.stop:'residence';
}
export function moveOrange(state,action,period){
  if(!valid(state))return null;
  const {stage,stop,kept}=state;
  if(stage==='offer'&&stops.includes(action))return {...state,stage:'carry',stop:action};
  if(stage==='carry'&&ways.includes(action)&&lights.includes(period))return {...state,stage:'back',way:action,light:period};
  if(stage==='back'&&action==='tell'){
    return {...state,stage:'done',kept:kept[stop]?kept:{...kept,[stop]:{way:state.way,light:state.light}}};
  }
  if(stage==='done'&&action==='again')return {...blank(),kept};
  return null;
}

export function createOrangeTrip(host=window){
  return createLocalDraft(host,{key:orangeKey,limit:320,blank,valid,move:moveOrange});
}
