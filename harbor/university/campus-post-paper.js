import {letters,prints,stamps,textFor} from './campus-post-data.js';
import {postcardFile} from './campus-post-state.js';
import {drawStamp,picture,postAsset,postSource,sourceCaption} from './campus-post-art.js';

export function node(tag,cls='',text=''){
  const element=document.createElement(tag);
  if(cls)element.className=cls;
  if(text)element.textContent=text;
  return element;
}
export function press(label,id,action,cls='post-action'){
  const b=node('button',cls,label);b.type='button';b.dataset.postAction=id;
  b.addEventListener('click',action);
  return b;
}
export function stampMark(id){
  const canvas=node('canvas','post-mark');canvas.width=canvas.height=148;
  canvas.setAttribute('aria-hidden','true');
  const g=canvas.getContext('2d');
  if(g)drawStamp(g,id,0,0,148);
  return canvas;
}
export function contact(letter,full=false,description=''){
  return picture({src:postAsset('photo-hunt/'+letter.place),frame:full?undefined:letter.crop},description);
}
export function mountedPhoto(item,record,lang){
  const t=textFor(lang);
  const label=record.source==='camera'?t(item.letter.site)+' · '+t(item.letter.landmark):t(item.letter.view);
  const mount=node('figure','post-mount');
  const image=picture(postSource(item,record),label);
  const caption=node('figcaption','',sourceCaption(record,lang));
  image.querySelector('img').onerror=()=>{
    image.replaceChildren(node('span','post-no-image',t(['相片未能载入','Photo unavailable'])));
  };
  mount.append(image,caption,stampMark(item.id));
  return mount;
}
export function portrait(friend){
  const holder=node('span','post-portrait'),img=node('img');
  img.alt='';img.src=postAsset('thumb-'+friend);img.width=img.height=112;
  holder.dataset.friend=friend;holder.append(img);
  return holder;
}
export const roll=state=>prints.filter(item=>state.entries[item.id]?.step==='printed');
export const replied=state=>letters.filter(letter=>letter.subjects.some(s=>state.entries[s.id]?.step==='printed'));
export const waiting=state=>prints.filter(item=>state.entries[item.id]?.step==='ready');

export function printStage(step,t){
  if(step==='printed')return t(['读回信','Read reply']);
  if(step==='ready')return t(['待取片','Collect print']);
  if(step==='asked')return t(['继续找照片','Continue']);
  return t(['读便条','Read note']);
}
export function boardStrip(letter,state,lang,open){
  const t=textFor(lang),items=letter.subjects.map(({id})=>state.entries[id]?.step);
  const next=['ready','asked','printed'].find(status=>items.includes(status));
  const row=press('',letter.friend,open,'post-note');
  const film=node('span','post-film');
  film.append(contact(letter,true));
  const name=node('span','post-person',t(letter.name));
  const detail=node('span','post-note-copy');
  const full=items.every(entry=>entry==='printed');
  const excerpt=full?t(['两张都收到了。翻到相片背面，看我写的字。','Both prints are here. Turn them over to read my replies.']):
    items.includes('printed')?t(letter.again):t(letter.request);
  detail.append(name,node('span','post-note-text',excerpt));
  const link=node('span','post-note-link',printStage(next,t)+' →');
  if(next)row.dataset.step=next;
  row.append(film,portrait(letter.friend),detail,link);
  return row;
}

export function postcardImport(save,lang,onComplete){
  const t=textFor(lang),section=node('section','post-import');
  const old=save.get().stamp;
  section.append(node('p','post-copy',t(['图案章另存。若你有旧版图案文件，可以把校门、树影或借书卡盖在书店照片上。没有文件也能完成故事。',
    'Stamps are separate. A legacy stamp file adds the gate, tree or library card to your prints. All stories work without a file.'])));
  if(old){
    const present=node('div','post-stamp-preview');
    present.append(stampMark(old),node('strong','',t(['当前纪念章 · ','Current stamp · '])+t(stamps[old])));
    section.append(present);
  }
  const label=node('label','post-file-label',t(['选择旧版图案章文件','Choose a legacy stamp file']));
  const file=node('input','post-file');file.type='file';file.accept='.json,application/json';
  file.id='post-file';file.setAttribute('aria-describedby','post-file-note');label.htmlFor=file.id;
  const note=node('p','post-small',t(['仅接受第 1 版 JSON，最大 1 KB。文件只在本页读取，只会保存选定的图案。',
    'Version 1 JSON up to 1 KB. The file stays on this page. Only the selected stamp will be saved.']));
  note.id='post-file-note';
  const preview=node('div','post-stamp-preview'),message=node('p','post-feedback');
  message.setAttribute('role','status');
  const done=press(t(old?['替换纪念章','Replace stamp']:['收进手记','Keep stamp']),'import',()=>{
    if(chosen && save.stamp(chosen))onComplete();
  },'post-action post-main');
  let chosen='',version=0;
  done.hidden=true;
  file.onchange=async()=>{
    const ticket=++version,card=file.files?.[0];
    chosen='';done.hidden=true;preview.replaceChildren();message.textContent='';
    if(!card)return;
    const key=await postcardFile(card);
    if(ticket!==version || !section.isConnected)return;
    if(!key){
      message.textContent=t(['没有识别出纪念章。请检查文件版本和大小，原来的手记已保留。',
        'Stamp not recognised. Check the file version and size. Your journal is unchanged.']);return;
    }
    preview.append(stampMark(key),node('strong','',t(stamps[key])));
    message.textContent=t(['已读到图案，确认后才会保存。','Stamp found. Confirm to save it.']);
    chosen=key;done.hidden=false;
  };
  section.append(label,file,note,preview,message,done);
  return section;
}
