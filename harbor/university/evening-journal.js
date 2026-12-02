import {eveningDestinations,eveningItems} from './evening-markup.mjs';
import {createTextWalk} from './evening-text-walk.js';

export function createEveningJournal({lang,evening,canPlay,goTo,beginWalk}) {
  const dialog=document.getElementById('evening-dialog');
  const zh=lang==='zh', t=(cn,en)=>zh?cn:en;
  const $=selector=>dialog.querySelector(selector);
  const route=$('#evening-route-page'), archive=$('#evening-shelf-page');
  const picker=$('[data-evening-picker]'), textPage=$('[data-evening-text]');
  const walkHost=$('[data-evening-walk]'), shelf=$('[data-evening-shelf]');
  const textarea=$('[data-evening-note]'), noteKey=$('[data-evening-note-key]');
  const saved=$('[data-evening-saved]'), form=$('[data-evening-form]');
  const saveButton=$('[data-evening-save]'), copyButton=$('[data-evening-copy]');
  const tabs=Array.from(dialog.querySelectorAll('[data-evening-tab]'));
  const destinations=new Map(eveningDestinations.flatMap(({sites})=>sites.map(s=>[s[0],s])));
  const destinationButtons=Array.from(dialog.querySelectorAll('[data-evening-dest]'));
  let textPlace='', opener=null, lastPlace='';
  const noteDrafts=new Map();
  const textWalk=createTextWalk({host:walkHost,lang,evening,onChange(id){textPlace=lastPlace=id;}});

  function selectTab(name) {
    for(const tab of tabs) {
      const selected=tab.dataset.eveningTab===name;
      tab.setAttribute('aria-selected',String(selected)); tab.tabIndex=selected?0:-1;
    }
    route.hidden=name!=='route'; archive.hidden=name!=='shelf';
    if(!archive.hidden) loadNote();
  }
  function loadNote() {
    textarea.value=noteDrafts.get(noteKey.value)?.value??evening.get().notes?.[noteKey.value]??'';
    showNoteStatus();
  }
  function showNoteStatus(message) {
    const failed=noteDrafts.get(noteKey.value)?.failed;
    saveButton.textContent=failed?t('重试保存','Retry save'):t('记下','Save note');
    copyButton.hidden=!failed || !textarea.value;
    saved.textContent=message??(failed
      ? t('保存失败。这次修改仅保留在当前页面，刷新前可重试或复制。','Could not save. This edit is only on this page. Retry or copy it before reloading.')
      : '');
  }
  function routeHint(id,state,original) {
    if(id==='teaching' && state.draft!=='none') return t('草稿已放进口袋','Sketch in your pocket');
    if(id==='center' && state.draft==='annotated') return t('草稿已添上反例','Counterexample added');
    if(id==='canteen' && state.mealEaten) return t('今晚在这里吃过饭','You ate here this evening');
    if(id==='north-lake' && state.pause==='lake') return t('在湖边歇过脚','You rested here');
    if(id==='library' && state.experiment) return t('试过一次推荐','One recommendation tried');
    if(state.friends?.includes(id) || id===state.friend) return t('今晚碰过面','You met this evening');
    if(id==='graduation' && state.packed) return t('行李里装了纪念物','A keepsake is packed');
    return original;
  }
  function render(){
    if(!dialog.open) return;
    const state=evening.get(), world=canPlay();
    $('[data-evening-route-hint]').textContent=world
      ? t('选一个地方，沿地图上的指引自己走过去。','Choose a stop and follow the directions on the map.')
      : t('地图以文字呈现。选一处停留，和沿途的人或物互动。','Explore in text. Choose a stop to meet someone or try an activity.');
    const begin=$('[data-evening-begin]');
    begin.hidden=state.active;
    begin.textContent=state.deskItem?t('再过一个傍晚 ↗','Begin another evening ↗'):t('从教学楼出发 ↗','Start from class ↗');
    for(const button of destinationButtons){
      const id=button.dataset.eveningDest, entry=destinations.get(id);
      const label=routeHint(id,state,t(entry[3],entry[4]));
      const line=button.querySelector('[data-route-hint]');
      if(line.textContent!==label) line.textContent=label;
    }
    const collected=(state.shelf||[]).filter(id=>eveningItems[id]);
    shelf.replaceChildren(...collected.map(id=>{
      const li=document.createElement('li'); li.textContent=t(...eveningItems[id]); return li;
    }));
    const empty=$('[data-evening-empty]');
    empty.hidden=collected.length>0;
    empty.textContent=t('在小窝桌边放下一件东西，它会留到下次再来时。','Leave something at the desk at home to find it here on your next visit.');
    if(textPlace && !world) textWalk.render();
  }
  function chooseText(id){
    textPlace=lastPlace=id;
    textPage.hidden=false; picker.hidden=true;
    textWalk.select(id);
    walkHost.focus({preventScroll:true}); dialog.scrollTop=0;
  }
  function backToPicker(focus=false){
    textPlace=''; textPage.hidden=true; picker.hidden=false;
    if(focus){
      const button=destinationButtons.find(b=>b.dataset.eveningDest===lastPlace);
      if(button){button.closest('details').open=true;button.focus();}
    }
  }
  function open(id){
    if(!dialog.open) {
      const active=document.activeElement;
      opener=active instanceof HTMLElement && active!==document.body?active:null;
      dialog.showModal();
    }
    selectTab('route');
    if(id && destinations.has(id) && !canPlay()) chooseText(id);
    else {backToPicker();dialog.scrollTop=0;}
    render();
  }
  function clearJournalHash(){
    if(location.hash==='#evening-journal') history.replaceState(history.state,'',location.pathname+location.search);
  }
  function close(){
    if(dialog.open){clearJournalHash(); dialog.close();}
  }
  function routeTo(id){
    if(canPlay()) { close(); goTo(id); }
    else chooseText(id);
  }
  const unsubscribe=evening.subscribe(render);
  for(const trigger of document.querySelectorAll('[data-evening-open]')){
    trigger.addEventListener('click',event=>{
      // A directory link remains shareable. A driving control leaves the
      // current in-world address alone when the journal is closed.
      if(trigger.tagName==='A' && location.hash!=='#evening-journal') return;
      event.preventDefault(); open();
    });
  }
  for(const trigger of document.querySelectorAll('[data-evening-start]')){
    trigger.addEventListener('click',event=>{
      if(location.hash!=='#after-class') return;
      event.preventDefault();
      if(canPlay()) beginWalk(); else {if(!evening.get().active) evening.start();open('teaching');}
    });
  }
  dialog.addEventListener('click',event=>{
    const dest=event.target.closest('[data-evening-dest]');
    if(dest){routeTo(dest.dataset.eveningDest);return;}
    const tab=event.target.closest('[data-evening-tab]');
    if(tab){selectTab(tab.dataset.eveningTab);return;}
    if(event.target.closest('[data-evening-close]')){close();return;}
    if(event.target===dialog){
      const rect=dialog.getBoundingClientRect();
      if(event.clientX<rect.left || event.clientX>rect.right || event.clientY<rect.top || event.clientY>rect.bottom) close();
    }
  });
  $('[data-evening-back]').addEventListener('click',()=>backToPicker(true));
  $('[data-evening-begin]').addEventListener('click',()=>{
    if(canPlay()){close(); beginWalk();}
    else {if(!evening.get().active) evening.start(); chooseText('teaching');}
  });
  dialog.addEventListener('cancel',clearJournalHash);
  dialog.addEventListener('close',()=>{
    if(opener?.isConnected && opener.getClientRects().length) opener.focus({preventScroll:true});
    opener=null;
  });
  dialog.querySelector('[role="tablist"]').addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const index=tabs.indexOf(event.target);
    const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+1)%tabs.length];
    selectTab(next.dataset.eveningTab); next.focus();
  });
  noteKey.addEventListener('change',loadNote);
  textarea.addEventListener('input',()=>{
    const key=noteKey.value;
    noteDrafts.set(key,{value:textarea.value,failed:noteDrafts.get(key)?.failed});
    showNoteStatus();
  });
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const key=noteKey.value, value=textarea.value.trim();
    if (evening.saveNote(key,value)) {
      textarea.value=value;
      noteDrafts.delete(key);
      showNoteStatus(t('已保存','Saved'));
    } else {
      noteDrafts.set(key,{value:textarea.value,failed:true});
      showNoteStatus();
    }
  });
  copyButton.addEventListener('click',async()=>{
    const key=noteKey.value, draft=noteDrafts.get(key);
    if (!draft) return;
    const stillEditing=()=>dialog.open && !archive.hidden && noteKey.value===key && noteDrafts.get(key)===draft;
    try {
      await navigator.clipboard.writeText(draft.value);
      if (stillEditing()) showNoteStatus(t('草稿已复制。','Draft copied.'));
    } catch {
      if (!stillEditing()) return;
      textarea.focus();
      textarea.select();
      showNoteStatus(t('已选中草稿，请使用设备的复制命令。','Draft selected. Use your device’s Copy command.'));
    }
  });
  return {open,close,isOpen:()=>dialog.open,dispose(){unsubscribe?.();textWalk.dispose?.();close();}};
}
