import {periods} from './campus-time.js';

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

function read(host){
  try{
    const raw=host.localStorage.getItem(orangeKey);
    if(raw===null)return {raw,state:blank()};
    if(typeof raw==='string'&&raw.length<=320){
      try{
        const state=JSON.parse(raw);
        if(valid(state))return {raw,state};
      }catch{}
    }
    return {issue:'protected'};
  }catch{return {issue:'unavailable'};}
}

export function createOrangeTrip(host=window){
  const listeners=new Set();
  let base=read(host),state=base.state||blank(),issue=base.issue||'',dirty=false;
  function notify(){for(const fn of listeners)fn();}
  function refresh(){
    const now=read(host);
    if(!dirty){
      if(now.state){base=now;state=now.state;}
      issue=now.issue||'';
    }else if(now.issue||now.raw!==(base.raw??null)){
      issue=now.issue||'conflict';
    }
    notify();
  }
  function store(){
    const now=read(host);
    if(base.issue==='protected'||now.issue)issue=now.issue||'protected';
    else if(now.raw!==(base.raw??null))issue='conflict';
    else{
      try{
        const raw=JSON.stringify(state);
        host.localStorage.setItem(orangeKey,raw);
        const check=read(host);
        if(check.raw===raw){base=check;issue='';dirty=false;}
        else issue=check.issue||(check.raw===now.raw?'unavailable':'conflict');
      }catch{issue='unavailable';}
    }
    notify();
    return !dirty;
  }
  function act(action,period,expected=state){
    if(expected!==state)return false;
    const next=moveOrange(state,action,period);
    if(!next)return false;
    state=next;dirty=true;store();return true;
  }
  function onStorage(e){if(e.key===orangeKey||e.key===null)refresh();}
  host.addEventListener?.('storage',onStorage);
  return {get:()=>state,act,refresh,
    get issue(){return issue;},get temporary(){return dirty;},
    retry:()=>!dirty||store(),
    load(){
      const fresh=read(host);
      if(!fresh.state)return false;
      base=fresh;state=fresh.state;issue='';dirty=false;notify();return true;
    },
    subscribe(fn){listeners.add(fn);return ()=>listeners.delete(fn);},
    dispose(){host.removeEventListener?.('storage',onStorage);listeners.clear();},
  };
}
