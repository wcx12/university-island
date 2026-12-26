import {chalkPages} from './chalk-rubbings.js';
import {lakeFrames} from './lake-observation.js';
import {INBOX,pocket} from './postcards/postcard.js';
import {farewellStrip} from './farewell.js';
import {rollDeck,rollCoda} from './last-roll-deck.js';
import {locateFrames,readRoll,saveRoll} from './last-roll-state.js';
import {rollStill,rollPrint} from './last-roll-art.js';
import {downloadPrint} from './campus-post-art.js';

function el(tag,name,text){
  const n=document.createElement(tag);
  if(name)n.className=name;
  if(text)n.textContent=text;
  if(tag==='button'){n.type='button';n.tabIndex=0;}
  return n;
}

// The reading-mode suitcase and the journal shelf must show the same edit.
function availableRoll(state,lang,post,oranges){
  return rollDeck({lang,state,post:post?.save.get(),lake:lakeFrames(lang),
    leaf:pocket(INBOX).card?.leaf,chalk:chalkPages(),peels:oranges?.get().kept});
}
function missingFrame(lang){
  return lang==='zh'?'有一帧已不在本机。原选片仍保留，请补回素材或改选。':
    'A frame is missing here. The original edit is safe. Restore the source or choose another frame.';
}
export function graduationPage(state,lang,post,{current=readRoll(),available,oranges}={}){
  if(!current.frames)return farewellStrip(state,lang);
  const chosen=locateFrames(available||availableRoll(state,lang,post,oranges),current.frames);
  const picks=chosen?.map(card=>{
    const image=el('div','roll-on-page','…');
    image.setAttribute('aria-hidden','true');
    rollStill(card,lang).then(canvas=>image.replaceChildren(canvas)).catch(()=>{
      image.textContent=lang==='zh'?'未载入':'Unavailable';
    });
    return {image,caption:card.title};
  });
  const strip=farewellStrip(state,lang,picks);
  if(!chosen)strip.append(el('p','roll-warning',missingFrame(lang)));
  return strip;
}

// Only three in-use previews are held by the editor. Detached generations
// cannot replace a newly selected frame when a slow image finally decodes.
export function createRoll({details,farewell,lang,evening,post,oranges}){
  const t=(zh,en)=>lang==='zh'?zh:en;
  const titles=t(['初到','在岛上','离开'],['Arrival','On the island','Leaving']);
  const host=details.querySelector('[data-roll-editor]');
  // Native details toggles are queued. Keep all of the controls out of the
  // tab order until the first selection has been prepared, also on reopen.
  host.hidden=true;
  const intro=el('p','roll-intro'),row=el('div','roll-negatives');
  row.setAttribute('role','group');
  row.setAttribute('aria-label',t('选一帧来换片','Pick a frame to edit'));
  const slots=titles.map((title,i)=>{
    const b=el('button','roll-frame'),picture=el('span','roll-view'),name=el('span','roll-caption');
    b.dataset.frame=i;
    b.append(el('strong','', '0'+(i+1)+'  '+title),picture,name);
    b.onclick=()=>{active=i;showChoice();};
    b.onkeydown=event=>{
      if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;
      event.preventDefault();
      const slot=event.key==='Home'?0:event.key==='End'?2:(i+(event.key==='ArrowLeft'?2:1))%3;
      slots[slot].b.focus();slots[slot].b.click();
    };
    row.append(b);
    return {b,picture,name};
  });
  const controls=el('label','roll-choice'),prompt=el('span'),menu=el('select');
  menu.tabIndex=0;
  controls.append(prompt,menu);
  const copy=el('div','roll-story'),source=el('small'),line=el('p'),ending=el('p','roll-coda');
  copy.setAttribute('aria-live','polite');
  copy.append(source,line,ending);
  const actions=el('div','roll-actions');
  const keep=el('button','evening-ink',t('用这三张','Use these three'));
  const print=el('button','roll-print',t('下载长照 PNG','Download PNG'));
  const auto=el('button','roll-auto',t('恢复自动选片','Restore automatic picks'));
  const reread=el('button','roll-reread',t('重读本机选片','Reload saved picks'));
  const retry=el('button','roll-retry',t('重新载图','Retry images'));
  const status=el('p','roll-status'),err=el('p','roll-warning');
  status.setAttribute('role','status');err.setAttribute('role','status');
  actions.append(keep,print,auto,reread,retry);
  const privacy=el('p','roll-privacy',t('只存三个画面编号。下载含所选画面和故事旁白，手写的回忆、聊天和来信正文留在本机。',
    'Only three frame IDs are saved. The PNG includes the views and their story. Personal notes, chat and letter text stay private.'));
  const explore=el('div','roll-explore');
  // The shelf already has a dedicated link beside the chalk activity.
  for(const [hash,name] of [['campus-post',t('书店冲印与合影','Bookshop prints')],['huanghuayuan',t('黄花园信封','Postcard cover')]]){
    const a=el('a','',name+' ↗');a.href='#'+hash;a.tabIndex=0;explore.append(a);
  }
  host.append(intro,row,controls,copy,err,actions,status,privacy,explore);

  let active=0,base,deck,ids,selected=[],stills=[],dirty=false,printing=false,generation=0;
  const defaults=()=>deck.map(pool=>pool[0].id);
  const collect=state=>availableRoll(state,lang,post,oranges);
  const missing=()=>missingFrame(lang);
  const temporaryPeel=()=>oranges?.temporary&&ids[1]?.startsWith('peel-');
  const peelNotice=()=>t('书签只在本页。可以下载试排，请先保存书签再换毕业照。',
    'This bookmark is temporary. You can download the preview. Save the bookmark before changing the graduation print.');
  function warning(code){
    switch(code){
      case 'protected':return t('遇到其他版本的选片，不会覆盖。可以下载这页。','An unfamiliar edit is protected. You can still download this page.');
      case 'unavailable':return t('本机无法保存。可以重试或下载，刷新会丢失这次改动。','Can’t save here. Retry or download before reloading.');
      case 'conflict':return t('另一页改过选片，未覆盖。可先下载草稿，再重读本机选片。','Another tab changed the saved edit. Download this draft before reloading the saved picks.');
      case 'invalid':return missing();
      default:return '';
    }
  }
  function showChoice(){
    const card=selected[active],pool=deck[active];
    slots.forEach(({b},i)=>b.setAttribute('aria-pressed',String(active===i)));
    prompt.textContent=t('换一张 · ','Change · ')+titles[active];
    const options=pool.map(item=>new Option(item.title,item.id));
    if(!card){
      const lost=new Option(t('请重新选择','Choose a replacement'),'');
      lost.disabled=true;options.unshift(lost);
    }
    menu.replaceChildren(...options);
    menu.value=card?.id||'';
    source.textContent=card?.source||'';
    line.textContent=card?.line||missing();
    ending.textContent=selected.every(Boolean)?rollCoda(selected,evening.get(),lang):'';
  }
  function draft(){
    const current=++generation;
    stills=[];
    selected=deck.map((pool,i)=>pool.find(card=>card.id===ids[i]));
    if(!selected.every(Boolean)){
      err.textContent=missing();
      active=selected.findIndex(c=>!c);
    }
    showChoice();
    print.disabled=keep.disabled=true;
    retry.hidden=true;
    for(const [i,card] of selected.entries()){
      const {picture,b,name}=slots[i];
      const caption=card?.title||t('未找到','Missing');
      b.setAttribute('aria-label',titles[i]+' · '+caption);
      picture.textContent=card?'…':'?';
      name.textContent=caption;
      if(!card)continue;
      rollStill(card,lang).then(canvas=>{
        if(generation!==current)return;
        canvas.setAttribute('aria-hidden','true');
        picture.replaceChildren(canvas);
        stills[i]=canvas;
        if(slots.every((_,j)=>stills[j])){
          print.disabled=printing;
          keep.disabled=Boolean(temporaryPeel());
          if(keep.disabled)err.textContent=peelNotice();
        }
      }).catch(()=>{
        if(generation!==current)return;
        picture.textContent='!';
        retry.hidden=false;
        err.textContent=t('有一帧没能载入。重试或换一张，原选片未动。','A frame did not load. Retry or choose another. Saved picks are untouched.');
      });
    }
  }
  function refresh(){
    const state=evening.get(),current=readRoll();
    const opened=details.open;
    if(opened||current.frames)deck=collect(state);
    farewell.hidden=!state.packed&&!state.keyReturned;
    if(farewell.hidden)farewell.replaceChildren();
    else farewell.replaceChildren(graduationPage(state,lang,post,{current,available:deck,oranges}));
    if(!opened)return;
    if(!dirty){
      base=current;
      ids=base.frames?.slice()||defaults();
      status.textContent=base.frames?t('已选好三帧。','Your three picks are saved.'):
        t('自动选片中。点「用这三张」保留试排结果。','Automatic picks. Choose “Use these three” to keep this edit.');
    }
    const conflict=dirty&&base.raw!==current.raw;
    err.textContent=warning(conflict?'conflict':current.status);
    reread.hidden=!dirty&&!conflict&&current.status==='ok';
    auto.hidden=!current.frames&&!dirty;
    intro.textContent=state.keyReturned||state.packed?
      t('点一张底片，换掉上面「离岛前一页」里的同一帧。','Choose a frame to change the same spot in the farewell page above.'):
      t('先排好三张。毕业时合上行李箱或交还钥匙，就能在「离岛前一页」看到它们。','Arrange the frames now. They appear on your farewell page when you pack or return the key.');
    draft();
    host.hidden=false;
  }
  menu.onchange=()=>{
    if(!menu.value)return;
    ids[active]=menu.value;dirty=true;
    status.textContent=t('试排中，尚未保存。','Preview only. Not saved yet.');
    err.textContent=warning(base.status);
    reread.hidden=auto.hidden=false;
    draft();
  };
  function save(automatic){
    if(!automatic&&temporaryPeel()){err.textContent=peelNotice();return;}
    const want=automatic?null:ids;
    if(want&&!locateFrames(collect(evening.get()),want)){refresh();return;}
    const result=saveRoll(base,want);
    if(result.status!=='ok'){
      status.textContent='';
      err.textContent=warning(result.status);
      reread.hidden=false;
      return;
    }
    dirty=false;
    refresh();
    status.textContent=automatic?t('已恢复自动选片。','Automatic picks restored.'):
      t('已选好三帧。','Your three picks are saved.');
  }
  keep.onclick=()=>save(false);
  auto.onclick=()=>{save(true);if(auto.hidden)menu.focus({preventScroll:true});};
  reread.onclick=()=>{dirty=false;refresh();menu.focus({preventScroll:true});};
  retry.onclick=()=>{refresh();menu.focus({preventScroll:true});};
  print.onclick=async()=>{
    if(printing||print.disabled)return;
    if(!locateFrames(collect(evening.get()),ids)){refresh();return;}
    const job=generation;
    printing=true;print.disabled=true;
    try{
      const page=rollPrint(selected,stills,evening.get(),lang);
      await downloadPrint(page,'university-island-2022-2026.png');
      if(job===generation)status.textContent=t('已生成毕业长照。','Graduation print prepared.');
    }catch{
      if(job===generation)err.textContent=t('未能导出，选片还在。可以重试。','The export failed. Your picks are still here. Try again.');
    }finally{
      printing=false;
      print.disabled=!slots.every((_,j)=>stills[j]);
    }
  };
  function fold(){
    host.hidden=true;
    details.open=false;
    generation++;stills=[];selected=[];deck=null;
    for(const {picture} of slots)picture.replaceChildren();
  }
  function onToggle(){
    if(!details.open){fold();return;}
    if(host.hidden)refresh();
    const header=details.querySelector('summary');
    if(document.activeElement===header)header.scrollIntoView({block:'start'});
  }
  details.addEventListener('toggle',onToggle);
  function preview(id){
    if(!details.open)return;
    refresh();
    if(!deck[1].some(item=>item.id===id))return;
    active=1;showChoice();menu.value=id;menu.onchange();
  }
  return {fold,refresh,preview,dispose(){details.removeEventListener('toggle',onToggle);fold();}};
}
