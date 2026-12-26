import {createRoll} from './last-roll.js';
import {renderChalkShelf} from './chalk-print.js';
import {eveningDestinations,eveningItems} from './evening-markup.mjs';
import {createJournalNotes} from './journal-notes.js';
import {createMemoryBook} from './memory-book.js';
import {createTextWalk} from './evening-text-walk.js';
import {hasStamp} from './dining-state.js';
import {mountMailbox} from './postcards/mailbox.js';
import {createOrangeTrip,orangeStop} from './orange-trip.js';
import {orangeScene} from './orange-story.js';
import {orangeDesk} from './orange-desk.js';
import {createGardenPage,written,nextBench,benchName} from './garden-page.js';
import {gardenDesk} from './garden-print.js';
import {readingPeriod} from './campus-time.js';

export function createEveningJournal({lang,evening,post,canPlay,goTo,beginWalk,revisit}) {
  const dialog=document.getElementById('evening-dialog');
  const zh=lang==='zh', t=(cn,en)=>zh?cn:en;
  const $=selector=>dialog.querySelector(selector);
  const route=$('#evening-route-page'), archive=$('#evening-shelf-page');
  const picker=$('[data-evening-picker]'), textPage=$('[data-evening-text]');
  const walkHost=$('[data-evening-walk]'), shelf=$('[data-evening-shelf]');
  const notes=createJournalNotes($('[data-evening-form]'),evening,lang);
  const albumPage=$('#evening-album-page'), book=createMemoryBook({host:albumPage,lang,evening});
  const letters=archive.querySelector('[data-hy-details]');
  const oranges=createOrangeTrip(),orangeBook=archive.querySelector('[data-orange-book]');
  const garden=createGardenPage(),gardenBook=archive.querySelector('[data-garden-book]');
  function openGarden(){
    if(!dialog.open)open();
    selectTab('shelf');
    if(!gardenBook.hidden){
      gardenBook.focus({preventScroll:true});gardenBook.scrollIntoView({block:'start'});
    }
  }
  function openOrangeBook(){
    if(!dialog.open)open();
    selectTab('shelf');
    if(!orangeBook.hidden){
      orangeBook.focus({preventScroll:true});orangeBook.scrollIntoView({block:'start'});
    }
  }
  const film=archive.querySelector('[data-last-roll]');
  const roll=createRoll({details:film,farewell:$('[data-farewell]'),lang,evening,post,oranges});
  function lastRoll(frame){
    if(!dialog.open)open();
    if(archive.hidden)selectTab('shelf');
    if(!film.open)film.open=true;
    if(frame)roll.preview(frame);
    const summary=film.querySelector('summary');
    summary.focus({preventScroll:true});
    summary.scrollIntoView({block:'start'});
  }
  let inbox=null;
  function readLetter(){
    if(!letters.open || archive.hidden || !dialog.open){inbox?.suspend();return;}
    if(!inbox)inbox=mountMailbox(letters.querySelector('[data-hy-receiver]'),lang);
    else inbox.refresh();
    // A collapsed details has no content height. Align only after the
    // letter is in the flow so short landscape screens start at its title.
    if(document.activeElement===letters.querySelector('summary'))document.activeElement.scrollIntoView({block:'start'});
  }
  function foldLetter(){
    if(!letters.open)return;
    letters.open=false;
    inbox?.suspend();
  }
  function deskPostcard(){
    if(!dialog.open)open();
    if(archive.hidden)selectTab('shelf');
    if(!letters.open)letters.open=true;
    const summary=letters.querySelector('summary');
    summary.focus({preventScroll:true});
    summary.scrollIntoView({block:'start'});
  }
  letters.addEventListener('toggle',readLetter);
  document.addEventListener('islandpostcard',deskPostcard);
  const tabs=Array.from(dialog.querySelectorAll('[data-evening-tab]'));
  const destinations=new Map(eveningDestinations.flatMap(({sites})=>sites.map(s=>[s[0],s])));
  const destinationButtons=Array.from(dialog.querySelectorAll('[data-evening-dest]'));
  let textPlace='', opener=null, lastPlace='';
  const textWalk=createTextWalk({host:walkHost,lang,evening,post,oranges,openOrangeBook,garden,openGarden,onChange(id){textPlace=lastPlace=id;}});

  const walks=[
    [t('顺着一道题','Follow a question'),['teaching','center','home'],'teaching'],
    [t('去找朋友','Meet friends'),['canteen','eleven','sun'],'wolf'],
    [t('散步回家','Walk home'),['north-lake','grill','home'],'north-lake'],
  ];
  function markWalk(state) {
    const visited={
      teaching:state.draft!=='none', center:state.draft==='annotated', home:!state.active && state.deskItem,
      canteen:state.mealEaten, eleven:state.friends.includes('eleven'), sun:state.friends.includes('sun'),
      'north-lake':state.pause==='lake', grill:hasStamp('grill'),
    };
    for(const b of $('[data-interest-stops]').children) {
      const id=b.dataset.walkStop;
      const done=Boolean(visited[id]);
      b.classList.toggle('visited',done);
      const suffix=done ? id==='grill'?t('已盖章','Stamped'):t('已完成','Done') : '';
      b.setAttribute('aria-label',b.textContent+(suffix?' · '+suffix:''));
    }
  }
  function showWalk(index){
    const holder=$('[data-interest-stops]');holder.replaceChildren();
    const buttons=$('[data-interest-buttons]').children;
    for(let i=0;i<buttons.length;i++) buttons[i].setAttribute('aria-pressed',String(i===index));
    for(const [order,id] of walks[index][1].entries()){
      const data=destinations.get(id),b=document.createElement('button');b.type='button';
      b.dataset.walkStop=id;
      b.textContent=t(data[1],data[2]);b.onclick=()=>routeTo(id);
      if(order) holder.append(' → ');holder.append(b);
    }
    // Open the group matching the selected walk, even when its first step
    // crosses into a different group (supper before meeting friends).
    for (const group of picker.querySelectorAll('.evening-group')) {
      group.open=Boolean(group.querySelector('[data-evening-dest="'+walks[index][2]+'"]'));
    }
    markWalk(evening.get());
  }
  for(const [i,[label]] of walks.entries()){const b=document.createElement('button');b.type='button';b.textContent=label;b.onclick=()=>showWalk(i);$('[data-interest-buttons]').append(b);}
  showWalk(0);
  function selectTab(name) {
    for(const tab of tabs) {
      const selected=tab.dataset.eveningTab===name;
      tab.setAttribute('aria-selected',String(selected)); tab.tabIndex=selected?0:-1;
    }
    route.hidden=name!=='route'; archive.hidden=name!=='shelf';albumPage.hidden=name!=='album';
    if(archive.hidden){foldLetter();roll.fold();}
    if(!albumPage.hidden) book.render();
    if(!archive.hidden){notes.load();render();}
  }
  function routeHint(id,state,original) {
    if(id==='garden'){
      const page=garden.get();
      if(!written(page))return original;
      return written(page)===4?t('诗页已收进手记 · 可以重读','Saved in your journal · reread'):
        written(page)+' / 4 · '+benchName(nextBench(page),lang);
    }
    if(id==='oranges'){
      const progress=oranges.get();
      if(progress.stage==='offer')return t('一舍楼下 · 帮同学捎两个橘子','Residence One · a favour for friends');
      if(progress.stage==='done')return t('书签已收好 · 可以再去','Bookmark kept · go again');
      const scene=orangeScene(progress,orangeStop(progress),readingPeriod(),lang);
      return scene.progress+' · '+scene.title;
    }
    if(id==='teaching' && state.draft!=='none') return t('草稿已放进口袋','Sketch in your pocket');
    if(id==='center' && state.draft==='annotated') return t('已批注 · ','Annotated · ')+(state.draftPath||'DCAB').split('').join(' → ');
    if(id==='canteen' && state.mealEaten) return t('今晚在这里吃过饭','You ate here this evening');
    if(id==='north-lake' && state.pause==='lake') return t('在湖边歇过脚','You rested here');
    if(id==='library' && state.experiment) return t('试过一次推荐','One recommendation tried');
    if(state.friends?.includes(id) || id===state.friend) return t('今晚碰过面','You met this evening');
    if(id==='graduation' && state.packed) return t('行李里装了纪念物','A keepsake is packed');
    return original;
  }
  function render(){
    const caption=document.querySelector('[data-story-caption]');
    const {deskItem,active}=evening.get();
    if(caption) caption.textContent=active?t('继续今晚的故事','Resume tonight'):deskItem && eveningItems[deskItem]
      ? t('桌上 · ','On desk · ')+t(...eveningItems[deskItem]) : t('带草稿回家 · 自动存档','Sketch to keepsake · saved');
    if(!dialog.open) return;
    if (!archive.hidden) notes.refresh();
    if(!albumPage.hidden) book.render();
    const state=evening.get(), world=canPlay();
    markWalk(state);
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
    if(!archive.hidden)roll.refresh();
    if(post && !archive.hidden)post.attach($('[data-post-keepsake]'));
    if(!archive.hidden)renderChalkShelf($('[data-chalk-pages]'),lang);
    if(!archive.hidden)orangeDesk(orangeBook,oranges,lang,lastRoll);
    if(!archive.hidden)gardenDesk(gardenBook,garden,lang);
    const packed=state.packed?t(...eveningItems[state.packed]):state.keyReturned?t('钥匙已交还','Key returned'):t('未选择','Undecided');
    $('[data-progress]').textContent=[
      state.active?t('今晚进行中','In progress'):state.deskItem?t('今晚已收尾','Evening complete'):t('今晚未出发','Ready for a walk'),
      t('桌上收藏 ','Desk collection ')+state.shelf.length,
      t('毕业带走 · ','Graduation · ')+packed
    ].join('  /  ');
    const collected=(state.shelf||[]).filter(id=>eveningItems[id]);
    shelf.replaceChildren(...collected.map(id=>{
      const li=document.createElement('li'); li.textContent=t(...eveningItems[id]);
      const turn={home:t('回家','Home'),lake:t('北湖','Lake'),food:t('烤鱼','Fish'),center:t('学创中心','Innovation Center')};
      const detail={graphCopy:state.copyPath?.split('').join(' → ')||'△ABC + CD',routeSlip:turn[state.routeMark]||t('校门 → 打印亭','Gate → kiosk'),
        wolf:t('“下次还走这条路吧。”','“Same path next time?”'),sun:'1 ↔ 9 · 2 ↔ 8 · 3 ↔ 7',eleven:t('半场边的击掌','A courtside high five')};
      if(detail[id]) li.append(' · '+detail[id]);
      return li;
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
    if(['#evening-journal','#island-album','#huanghuayuan','#last-roll'].includes(location.hash) ||
       (!canPlay() && ['#orange-walk','#reading-garden'].includes(location.hash))) history.replaceState(history.state,'',location.pathname+location.search);
  }
  function close(){
    if(dialog.open){clearJournalHash(); dialog.close();}
  }
  function routeTo(id){
    if(canPlay()) { close(); goTo(id); }
    else chooseText(id);
  }
  const banner=document.createElement('div');
  banner.className='save-warning'; banner.setAttribute('role','status');
  document.body.append(banner);
  const stopSaving=evening.watchSaving(pending=>{
    for(const box of [banner,$('[data-save-warning]')]) {
      box.hidden=!pending;
      if(pending){
        const retry=document.createElement('button');retry.type='button';
        retry.textContent=t('重试保存','Retry saving');
        retry.onclick=()=>{if(!evening.retry()) retry.textContent=t('仍未保存，再试一次','Still unsaved · retry');};
        box.replaceChildren(t('进度仅本次有效，刷新会丢失。','Progress is temporary. Reloading will lose it. '),retry);
      }
    }
  });
  function farewell(){
    open();selectTab('shelf');dialog.scrollTop=0;
    // Packing removes the choice that opened this page. Return to the
    // persistent suitcase action when the player closes the journal.
    opener=document.querySelector('.stage.driving [data-field-main]')??opener;
    $('#evening-shelf-tab').focus({preventScroll:true});
  }
  document.addEventListener('islandfarewell',farewell);
  const unsubscribe=evening.subscribe(render);
  const stopOranges=oranges.subscribe(render);
  const stopGarden=garden.subscribe(render);
  const stopPost=post?.save.subscribe(render);
  render();
  const events=['storage','lakephotochange','islanddiningchange','islandpostcardchange'];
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
    // The pocket keeps the current address. Following the same link
    // from a different point on foot will not dispatch hashchange.
    const here=event.target.closest('a[href="#chalk-circle"],a[href="#campus-archive"],a[href="#campus-post"],a[href="#huanghuayuan"]');
    if(here && here.hash===location.hash && revisit && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey){
      event.preventDefault();close();revisit();return;
    }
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
  // The file picker also sends a bubbling cancel (notably in Firefox).
  // Only cancelling the journal itself should consume its deep link.
  dialog.addEventListener('cancel',event=>{if(event.target===dialog)clearJournalHash();});
  dialog.addEventListener('close',()=>{
    // Native close is queued. Someone may already have started a guided
    // walk (or reopened the book) before this callback gets its turn.
    if(dialog.open)return;
    foldLetter();
    roll.fold();
    const target=opener;
    opener=null;
    const current=document.activeElement;
    if(current && current!==document.body && !dialog.contains(current) && current.getClientRects().length)return;
    if(target?.isConnected && target.getClientRects().length) target.focus({preventScroll:true});
    else if(target?.matches('[data-field-main]'))requestAnimationFrame(()=>{
      if(!dialog.open && (document.activeElement===document.body||dialog.contains(document.activeElement)))target.focus({preventScroll:true});
    });
  });
  dialog.querySelector('[role="tablist"]').addEventListener('keydown',event=>{
    if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault();
    const index=tabs.indexOf(event.target);
    const step=event.key==='ArrowLeft'?-1:1;
    const next=event.key==='Home'?tabs[0]:event.key==='End'?tabs.at(-1):tabs[(index+step+tabs.length)%tabs.length];
    selectTab(next.dataset.eveningTab); next.focus();
  });
  return {open,close,deskPostcard,lastRoll,oranges,openOrangeBook,garden,openGarden,isOpen:()=>dialog.open,dispose(){
    stopGarden();garden.dispose();
    stopOranges();oranges.dispose();
    roll.dispose();
    document.removeEventListener('islandpostcard',deskPostcard);
    letters.removeEventListener('toggle',readLetter);
    inbox?.dispose();inbox=null;
    document.removeEventListener('islandfarewell',farewell);
    for(const type of events)window.removeEventListener(type,render);
    stopSaving();banner.remove();unsubscribe?.();stopPost?.();textWalk.dispose?.();close();
  }};
}
