// The map and the studio use the same three gestures. The run toggle works
// with the touch pad, while holding Shift is a momentary keyboard override.
const shortcuts={KeyR:'run',KeyH:'wave',KeyB:'watch',KeyX:'stretch'};

export function createStudentActions(stage,getTraveler,showGreeting,stopTravel) {
  const menu=stage.querySelector('.student-menu');
  const trigger=menu.querySelector('#student-actions');
  const group=menu.querySelector('#student-choices');
  const run=group.querySelector('[data-motion=run]');
  const caption=trigger.querySelector('span');
  const title=caption.textContent;
  let locked=false;
  function toggle(open,focus=false) {
    trigger.setAttribute('aria-expanded',String(open));
    group.hidden=!open;
    if (focus) trigger.focus({preventScroll:true});
  }
  function running(value) {
    locked=value;
    run.setAttribute('aria-pressed',String(value));
    menu.classList.toggle('running',value);
  }
  function perform(action) {
    if (menu.hidden) return false;
    if (action==='run') running(!locked);
    else {
      const player=getTraveler();
      stopTravel();
      if (player.gesture(action) && action==='wave') showGreeting();
    }
    toggle(false,menu.contains(document.activeElement));
    return true;
  }
  trigger.onclick=()=>toggle(group.hidden);
  group.onclick=e=>{
    const button=e.target.closest('button[data-motion]');
    if (button) perform(button.dataset.motion);
  };
  menu.addEventListener('focusout',e=>{
    if (!menu.contains(e.relatedTarget)) toggle(false);
  });
  document.addEventListener('pointerdown',e=>{
    if (!group.hidden && !menu.contains(e.target)) toggle(false);
  },true);
  return {
    update(active) {
      const player=getTraveler();
      const usable=active && player?.mode==='walk' && !player.isSeated;
      if (menu.hidden===usable) {
        menu.hidden=!usable;
        if (!usable) { toggle(false);running(false); }
      }
      const motion=usable && player.activeGesture;
      if (motion==='watch' && stage.dataset.gesture!=='watch') {
        const now=new Date(), two=v=>String(v).padStart(2,'0');
        caption.textContent=two(now.getHours())+':'+two(now.getMinutes());
      } else if (motion!=='watch' && stage.dataset.gesture==='watch') {
        caption.textContent=title;
      }
      if (motion && stage.dataset.gesture!==motion) stage.dataset.gesture=motion;
      else if (!motion && stage.hasAttribute('data-gesture')) delete stage.dataset.gesture;
    },
    key(event) {
      if (menu.hidden) return false;
      if (!group.hidden && event.code==='Escape') {
        toggle(false,true);
        return true;
      }
      const action=shortcuts[event.code];
      if (action) return event.repeat || perform(action);
      return false;
    },
    get running(){return locked;},
  };
}
