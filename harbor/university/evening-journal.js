import {eveningDestinations,eveningItems} from './evening-markup.mjs';
import {createMemoryBook} from './memory-book.js';
import {createTextWalk} from './evening-text-walk.js';

export function createEveningJournal({lang,evening,canPlay,goTo,beginWalk}) {
  const dialog=document.getElementById('evening-dialog');
  const zh=lang==='zh', t=(cn,en)=>zh?cn:en;
  const $=selector=>dialog.querySelector(selector);
  const route=$('#evening-route-page'), archive=$('#evening-shelf-page');
  const picker=$('[data-evening-picker]'), textPage=$('[data-evening-text]');
  const walkHost=$('[data-evening-walk]'), shelf=$('[data-evening-shelf]');
  const albumPage=$('#evening-album-page'), book=createMemoryBook({host:albumPage,lang,evening});
  const textarea=$('[data-evening-note]'), noteKey=$('[data-evening-note-key]');
  const saved=$('[data-evening-saved]'), form=$('[data-evening-form]');
  const tabs=Array.from(dialog.querySelectorAll('[data-evening-tab]'));
  const destinations=new Map(eveningDestinations.flatMap(({sites})=>sites.map(s=>[s[0],s])));
  const destinationButtons=Array.from(dialog.querySelectorAll('[data-evening-dest]'));
  let textPlace='', opener=null, lastPlace='';
  const noteDrafts=new Map();
  const textWalk=createTextWalk({host:walkHost,lang,evening,onChange(id){textPlace=lastPlace=id;}});

  const walks=[
    [t('顺着一道题','Follow a question'),['teaching','library','center']],
    [t('去找朋友','Meet friends'),['canteen','eleven','sun']],
    [t('散步回家','Take the long way home'),['north-lake','grill','home']],
  ];
  function showWalk(index){
    const holder=$('[data-interest-stops]');holder.replaceChildren();
    const buttons=$('[data-interest-buttons]').children;
    for(let i=0;i<buttons.length;i++) buttons[i].setAttribute('aria-pressed',String(i===index));
    for(const [order,id] of walks[index][1].entries()){
      const data=destinations.get(id),b=document.createElement('button');b.type='button';
      b.textContent=t(data[1],data[2]);b.onclick=()=>routeTo(id);
      if(order) holder.append(' → ');holder.append(b);
    }
  }
  for(const [i,[label]] of walks.entries()){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>showWalk(i);$('[data-interest-buttons]').append(b);}
  showWalk(0);
  function selectTab(name) {
    for(const tab of tabs) {
      const selected=tab.dataset.eveningTab===name;
      tab.setAttribute('aria-selected',String(selected)); tab.tabIndex=selected?0:-1;
    }
    route.hidden=name!=='route'; archive.hidden=name!=='shelf';albumPage.hidden=name!=='album';
    if(!albumPage.hidden) book.render();
    if(!archive.hidden) loadNote();
  }
  function loadNote() {
    textarea.value=noteDrafts.get(noteKey.value)??evening.get().notes?.[noteKey.value]??'';
    saved.textContent='';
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
    if(!albumPage.hidden) book.render();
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
    selectTab(id==='album'?'album':'route');
    if(id && destinations.has(id) && !canPlay()) chooseText(id);
    else {backToPicker();dialog.scrollTop=0;}
    render();
  }
  function clearJournalHash(){
    if(['#evening-journal','#island-album'].includes(location.hash)) history.replaceState(history.state,'',location.pathname+location.search);
  }
  function close(){
    if(dialog.open){clearJournalHash(); dialog.close();}
  }
  function routeTo(id){
    if(canPlay()) { close(); goTo(id); }
    else chooseText(id);
  }
  const unsubscribe=evening.subscribe(render);
  const events=['storage','lakephotochange','islanddiningchange'];
  for(const type of events) window.addEventListener(type,render);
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
  textarea.addEventListener('input',()=>{noteDrafts.set(noteKey.value,textarea.value);saved.textContent='';});
  form.addEventListener('submit',event=>{
    event.preventDefault();
    const value=textarea.value.trim(); textarea.value=value;
    evening.set({notes:{[noteKey.value]:value}});
    noteDrafts.delete(noteKey.value); saved.textContent=t('已保存','Saved');
  });
  return {open,close,isOpen:()=>dialog.open,dispose(){for(const type of events) window.removeEventListener(type,render);unsubscribe?.();textWalk.dispose?.();close();}};
}
