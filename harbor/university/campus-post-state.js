import {periods} from './campus-time.js';
import {findPrint,prints,replyMemory,isEchoFor,stamps} from './campus-post-data.js';
import {availableGroup,freezeGroup,validGroup} from './print-group.js';

export const postPrefix='university-island.campus-post.v1.';
export const maxPhotoChars=165000;
export const maxPostcardBytes=1024;
const slots=prints.flatMap(({id})=>[id+'.asked',id+'.frame',id+'.print']).concat(['pin','stamp','group']);
const isStamp=value=>typeof value==='string' && Object.hasOwn(stamps,value);
const fields=(obj,...keys)=>obj && typeof obj==='object' && !Array.isArray(obj) &&
  Object.keys(obj).length===keys.length && keys.every(key=>Object.hasOwn(obj,key));
const validJpeg=value=>typeof value==='string' && value.length<=maxPhotoChars &&
  value.startsWith('data:image/jpeg;base64,/9j/') &&
  /^[A-Za-z0-9+/]+={0,2}$/.test(value.slice(23)) && value.slice(23).length%4===0;

// An optional souvenir from a different island is just one local stamp.
// No free text, address, image, account identifier or URL is accepted.
export function readPostcard(raw){
  if(typeof raw!=='string'||raw.length>maxPostcardBytes)return '';
  try{
    const item=JSON.parse(raw);
    if(fields(item,'format','version','from','stamp') && item.format==='wcx12.island-postcard' &&
       item.version===1 && item.from==='high-school' && isStamp(item.stamp))return item.stamp;
  }catch{}
  return '';
}
export async function postcardFile(file){
  if(!file || !Number.isSafeInteger(file.size) || file.size<1 || file.size>maxPostcardBytes)return '';
  try{return readPostcard(await file.text());}catch{return '';}
}

function check(slot,obj){
  if(obj?.v!==1)return false;
  if(slot==='group')return validGroup(obj);
  if(slot==='pin')return fields(obj,'v','id') && (obj.id===''||Boolean(findPrint(obj.id)));
  if(slot==='stamp')return fields(obj,'v','stamp') && (obj.stamp===''||isStamp(obj.stamp));
  const [id,part]=slot.split('.');
  if(part==='asked')return fields(obj,'v');
  if(part==='print')return fields(obj,'v','echo') && isEchoFor(findPrint(id).letter.friend,obj.echo);
  if(part!=='frame'||!periods.some(([value])=>value===obj.period))return false;
  return obj.source==='sheet'?fields(obj,'v','source','period'):
    obj.source==='camera' && fields(obj,'v','source','period','shot') && validJpeg(obj.shot);
}

function unpack(slot,raw){
  if(raw===null)return null;
  if(typeof raw!=='string'||raw.length>maxPhotoChars+128)return false;
  try{
    const value=JSON.parse(raw);
    if(check(slot,value))return slot==='group'?freezeGroup(value):Object.freeze(value);
  }catch{}
  return false;
}

// Each milestone has its own write-once slot. A stale tab can never move a
// printed picture back to "asked" or erase work for the other five subjects.
// Only a deliberate choice of bookmark, portrait or stamp is replaceable.
export function createPostState(host=window){
  const saved=new Map(), pending=new Map(), listeners=new Set();
  let current;
  function read(slot){
    try{
      const raw=host.localStorage.getItem(postPrefix+slot);
      if(saved.get(slot)?.raw!==raw)saved.set(slot,{raw,value:unpack(slot,raw)});
      return saved.get(slot);
    }catch{return null;}
  }
  function value(slot){
    return pending.get(slot)?.value || saved.get(slot)?.value || null;
  }
  function publish(){
    const entries={};
    for(const {id} of prints){
      const asked=value(id+'.asked'), frame=asked && value(id+'.frame'), receipt=frame && value(id+'.print');
      if(asked)entries[id]=Object.freeze({
        step:receipt?'printed':frame?'ready':'asked',
        source:frame?.source,period:frame?.period,shot:frame?.shot,echo:receipt?.echo,
      });
    }
    const pin=value('pin')?.id,group=value('group');
    current=Object.freeze({entries:Object.freeze(entries),
      group:availableGroup(group,entries)?group:null,
      pin:entries[pin]?.step==='printed'?pin:'',stamp:value('stamp')?.stamp||'',
      pending:pending.size>0,blocked:[...saved.values()].some(entry=>entry.value===false)});
    for(const callback of listeners)callback(current);
  }
  function refresh(slot){
    const stored=read(slot),local=pending.get(slot);
    if(!local || !stored || stored.value===false)return stored;
    // A concurrently completed shot/receipt wins over an unsaved one. For
    // changeable choices, never silently replace a newer remote decision.
    if(stored.raw!==local.base && (stored.raw!==null || local.base!=null))pending.delete(slot);
    return stored;
  }
  function flush(slot){
    const stored=refresh(slot);
    const edit=pending.get(slot);
    if(!edit || !stored || stored.value===false)return;
    try{
      const raw=JSON.stringify(edit.value);
      host.localStorage.setItem(postPrefix+slot,raw);
      saved.set(slot,{raw,value:edit.value});
      pending.delete(slot);
    }catch{/* Keep the page playable when storage is full or blocked. */}
  }
  function write(slot,edit,mutable=false){
    const next=Object.freeze({v:1,...edit});
    if(!check(slot,next))return false;
    refresh(slot);
    if(!mutable && value(slot)){publish();return false;}
    pending.set(slot,{value:next,base:saved.get(slot)?.raw});
    flush(slot);
    publish();
    return true;
  }
  function sync(event){
    const key=event?.key;
    if(key==null){for(const slot of slots)refresh(slot);}
    else if(key.startsWith(postPrefix) && slots.includes(key.slice(postPrefix.length)))refresh(key.slice(postPrefix.length));
    else return;
    publish();
  }
  sync();
  host.addEventListener?.('storage',sync);
  return {
    get:()=>current,
    ask:id=>Boolean(findPrint(id)) && write(id+'.asked',{}),
    expose(id,frame){
      if(!findPrint(id)||current.entries[id]?.step!=='asked'||!frame||Object.hasOwn(frame,'v'))return false;
      return write(id+'.frame',frame);
    },
    collect(id,evening){
      const item=findPrint(id);
      if(!item||current.entries[id]?.step!=='ready')return false;
      return write(id+'.print',{echo:replyMemory(item.letter.friend,evening)});
    },
    pin:id=>(id===''||current.entries[id]?.step==='printed') && write('pin',{id},true),
    stamp:stamp=>(stamp===''||isStamp(stamp)) && write('stamp',{stamp},true),
    portrait(next,previous=current.group){
      if(!availableGroup(next,current.entries))return false;
      const stored=refresh('group');
      // The editor can be open while another tab takes a new picture.
      // Never replace an unseen shot or an incompatible future record.
      if(stored?.value===false||value('group')!==previous){publish();return false;}
      return write('group',freezeGroup(next),true);
    },
    retry(){
      for(const slot of [...pending.keys()])flush(slot);
      publish();
      return !current.pending;
    },
    subscribe(callback){listeners.add(callback);return ()=>listeners.delete(callback);},
    dispose(){host.removeEventListener?.('storage',sync);listeners.clear();},
  };
}
