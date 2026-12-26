// One small, opt-in activity per key. Never coerce unknown data or overwrite a
// different tab’s work. Keep the session playable when storage is unavailable.
export function createLocalDraft(host,{key,limit,blank,valid,move}){
  function read(host){
    try{
      const raw=host.localStorage.getItem(key);
      if(raw===null)return {raw,state:blank()};
      if(typeof raw==='string'&&raw.length<=limit){
        try{
          const state=JSON.parse(raw);
          if(valid(state))return {raw,state};
        }catch{}
      }
      return {issue:'protected'};
    }catch{return {issue:'unavailable'};}
  }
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
        host.localStorage.setItem(key,raw);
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
    const next=move(state,action,period);
    if(!next)return false;
    state=next;dirty=true;store();return true;
  }
  function onStorage(e){if(e.key===key||e.key===null)refresh();}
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
