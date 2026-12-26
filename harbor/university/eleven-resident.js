import {createElevenChat} from './eleven-chat.js';
import {createElevenPendulum} from './eleven-pendulum.js';
import {elevenMeetingPlaces} from './content.js';
import {readingPeriod,periods} from './campus-time.js';
import {nextVisit} from './campus-rounds.js';

const profileHashes=['#eleven','#eleven-pendulum'];

export function createElevenResident({lang,onOpen,canDrive,goToEleven,itinerary}) {
  const dialog=document.querySelector('#eleven-dialog');
  const closeButton=dialog.querySelector('[data-eleven-close]');
  const travel=dialog.querySelector('.eleven-travel');
  const tabs=[...dialog.querySelectorAll('[data-eleven-view]')];
  const chatPanel=dialog.querySelector('[data-eleven-chat]');
  const notebook=dialog.querySelector('[data-eleven-pendulum]');
  let place='canteen', chat, pendulum;

  function showView(view) {
    const showNotebook=view==='pendulum';
    for (const tab of tabs) {
      const selected=tab.dataset.elevenView===view;
      tab.setAttribute('aria-selected',String(selected));
      tab.tabIndex=selected?0:-1;
    }
    chatPanel.hidden=showNotebook;
    notebook.hidden=!showNotebook;
    if (showNotebook) {
      pendulum??=createElevenPendulum(notebook,lang==='zh');
      pendulum.start();
    } else {
      pendulum?.stop();
      if (!chat) {
        chat=createElevenChat({lang,getLocation:()=>place});
        chatPanel.append(chat.section);
      } else chat.refreshLocation();
    }
  }
  function open(options={}) {
    const portrait = dialog.querySelector('[data-eleven-full]');
    if (!portrait.hasAttribute('src')) portrait.src = portrait.dataset.src;
    const visit=itinerary?.();
    const period=document.getElementById('campus-time')?.dataset.period || readingPeriod();
    place=options.place || visit?.place || nextVisit(period);
    const summary=dialog.querySelector('[data-eleven-itinerary]');
    const name=id=>elevenMeetingPlaces.find(p=>p.id===id)?.[lang];
    const zh=lang==='zh';
    const current=visit?.place || place;
    const time=periods.find(([id])=>id===period)?.[zh?2:3];
    summary.textContent=time+' · '+(visit?.moving?(zh?'正往':'Heading to '):(zh?'现在在':'Now at '))+
      name(current)+(zh?'　下一站 · ':'   Next · ')+name(visit?.next || nextVisit(period,current));
    summary.hidden=false;
    for(const link of travel.querySelectorAll('[data-eleven-travel]')){
      if(link.dataset.elevenTravel===current && !visit?.moving)link.setAttribute('aria-current','location');
      else link.removeAttribute('aria-current');
    }
    const wasOpen=dialog.open;
    if (!wasOpen) {
      onOpen();
      dialog.showModal();
    }
    showView(options.view==='pendulum'?'pendulum':'chat');
    travel.hidden=!canDrive();
    if (!wasOpen) {
      dialog.scrollTop=0;
      closeButton.focus({preventScroll:true});
    }
  }
  function close() {
    if (dialog.open) dialog.close();
  }
  function selectTab(tab) {
    const view=tab.dataset.elevenView;
    showView(view);
    if (profileHashes.includes(location.hash)) {
      history.replaceState(history.state,'',view==='chat'?'#eleven':'#eleven-pendulum');
    }
  }
  for (const tab of tabs) {
    tab.addEventListener('click',()=>selectTab(tab));
    tab.addEventListener('keydown',event=>{
      const i=tabs.indexOf(tab);
      let next;
      if (event.key==='ArrowRight') next=tabs[(i+1)%tabs.length];
      else if (event.key==='ArrowLeft') next=tabs[(i+tabs.length-1)%tabs.length];
      else if (event.key==='Home') next=tabs[0];
      else if (event.key==='End') next=tabs[tabs.length-1];
      else return;
      event.preventDefault();
      event.stopPropagation();
      selectTab(next);
      next.focus();
    });
  }
  for (const link of travel.querySelectorAll('[data-eleven-travel]')) {
    link.addEventListener('click',event=>{
      if (event.ctrlKey||event.metaKey||event.shiftKey||event.altKey) return;
      if (location.hash!==link.hash) return;
      event.preventDefault();
      close();
      goToEleven(link.dataset.elevenTravel);
    });
  }
  closeButton.addEventListener('click',close);
  dialog.addEventListener('close',()=>{
    if (dialog.open) return;
    pendulum?.stop();
    const staticMeeting=!canDrive() && /^#meet-eleven-(canteen|court|gym|center)$/.test(location.hash);
    if (profileHashes.includes(location.hash) || staticMeeting) history.replaceState(history.state,'',location.pathname+location.search);
  });
  dialog.addEventListener('click',event=>{
    if (event.target!==dialog) return;
    const {left,right,top,bottom}=dialog.getBoundingClientRect();
    if (event.clientX<left || event.clientX>right || event.clientY<top || event.clientY>bottom) close();
  });
  return {open,close,isOpen:()=>dialog.open};
}
