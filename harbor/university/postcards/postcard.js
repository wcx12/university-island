// Local receiver for the v1 card from Huanghuayuan (70f625d). Never look
// for the sender's progress or outbox, even on a shared Pages origin.
export const INBOX='island.university.postcard.v1'
export const LIMIT=240
export const FILE_LIMIT=12288
export const CARD_NAME='huanghuayuan.card.json'
const kind='island.postcard',from='huanghuayuan'
const fields=['kind','version','from','message','leaf']
const leaves=[null,'green','gold','umber']
const record=v=>v!==null&&typeof v==='object'&&!Array.isArray(v)
const linebreaks=s=>s.replace(/\r\n?/g,'\n')
export const lengthOf=s=>[...linebreaks(s)].length
export function compose(message,leaf=null){
  if(typeof message!=='string'||!leaves.includes(leaf))return {status:'invalid'}
  if(message.length>FILE_LIMIT)return {status:'oversize'}
  message=linebreaks(message).trim()
  if(!message||!message.replace(/[\p{Cf}\p{Z}\s]/gu,''))return {status:'empty'}
  // Permit line breaks, tabs, Chinese punctuation and emoji, but no directional overrides.
  if(/[\x00-\x08\x0B-\x1F\x7F-\x9F\u202A-\u202E\u2066-\u2069\uD800-\uDFFF]/u.test(message))return {status:'invalid'}
  if(lengthOf(message)>LIMIT)return {status:'long'}
  return {status:'ok',card:Object.freeze({kind,version:1,from,message,leaf})}
}
export function validateCard(v){
  if(v===null)return {status:'empty'}
  if(!record(v)||v.kind!==kind||v.from!==from)return {status:'invalid'}
  if(v.version!==1)return {status:'version'}
  if(Object.keys(v).some(k=>!fields.includes(k)))return {status:'invalid'}
  return compose(v.message,v.leaf)
}
export function parseCard(raw){
  if(typeof raw!=='string')return {status:'invalid'}
  if(raw.length>FILE_LIMIT||new TextEncoder().encode(raw).byteLength>FILE_LIMIT)return {status:'oversize'}
  if(!raw.trim())return {status:'empty'}
  try{return validateCard(JSON.parse(raw.replace(/^\uFEFF/,'')))}
  catch{return {status:'invalid'}}
}
export async function readFileCard(file){
  if(!file)return {status:'cancel'}
  if(!Number.isSafeInteger(file.size)||file.size<0)return {status:'invalid'}
  if(file.size>FILE_LIMIT)return {status:'oversize'}
  if(file.size===0)return {status:'empty'}
  try{
    const bytes=await file.arrayBuffer()
    if(bytes.byteLength>FILE_LIMIT)return {status:'oversize'}
    return parseCard(new TextDecoder('utf-8',{fatal:true}).decode(bytes))
  }catch{return {status:'invalid'}}
}
export function serializeCard(card){
  const result=validateCard(card)
  if(result.status!=='ok')throw Error('No valid postcard')
  return JSON.stringify(result.card,null,2)+'\n'
}
export function sameCard(a,b){
  return !!a&&!!b&&a.message===b.message&&a.leaf===b.leaf
}
// The in-memory fallback is confined to the current page. Never read the game's own saves.
// Detect intervening edits in another tab before replacing or deleting a previous card.
export function pocket(key,getStore=()=>window.localStorage){
  if(key!==INBOX)throw Error('Unsupported postcard pocket')
  let storage,prev=null,card=null,status='ok',pending=false
  function reload(){
    try{
      storage=getStore()
      prev=storage.getItem(key)
      const r=prev===null?{status:'empty'}:parseCard(prev)
      status=prev===null||r.status==='ok'?'ok':'protected'
      card=r.card??null;pending=false
    }catch{status='temporary'}
  }
  reload()
  function write(next,{replace=false}={}){
    if(status==='protected'||status==='changed')return status
    if(next!==null){
      const r=validateCard(next)
      if(r.status!=='ok')return r.status
      next=r.card
    }
    if(status==='ok'){
      try{
        if(storage.getItem(key)!==prev)return status='changed'
      }catch{status='temporary'}
    }
    if(sameCard(next,card))return 'repeat'
    if(card&&!replace)return 'confirm'
    if(status==='ok'){
      try{
        const raw=next?serializeCard(next):null
        if(raw===null)storage.removeItem(key)
        else storage.setItem(key,raw)
        prev=raw
      }catch{
        if(next===null&&prev!==null)return 'failed'
        status='temporary'
      }
    }else if(next===null&&prev!==null)return 'failed'
    card=next
    pending=status==='temporary'&&!!card
    return status
  }
  // A temporary replacement does not grant permission to overwrite a
  // different card saved in the meantime, even if the first read failed.
  function retry(){
    if(!pending)return status
    try{
      storage=getStore()
      const current=storage.getItem(key)
      if(current!==prev)return 'conflict'
      const raw=serializeCard(card)
      storage.setItem(key,raw)
      prev=raw;pending=false;status='ok'
    }catch{status='temporary'}
    return status
  }
  function discard(){
    if(!pending)return false
    card=null;pending=false;reload()
    return true
  }
  return {write,reload,retry,discard,get pending(){return pending},get card(){return card},get status(){return status}}
}
