import { createWolfDialogue } from './wolf-dialogue.js';

// Island time uses Beijing time. Keep a visit's appearance consistent while the driver is on the way.
export function locateWolf(stops, now = new Date()) {
  const beijing = new Date(now.getTime() + 8 * 60 * 60 * 1000);
  const day = beijing.getUTCDay(), hour = beijing.getUTCHours();
  let id = 'home';
  if ((day === 5 || day === 3) && hour >= 18 && hour < 22) id = 'center';
  else if ((day === 2 || day === 6) && hour >= 17 && hour < 20) id = 'grill';
  else if (hour >= 9 && hour < 17) id = 'library';

  const stop = stops.find(s => s.id === id);
  const [dx, dz, angle] = {
    home: [5.05, 2.1, .2], library: [-4.3, 1.65, .23],
    center: [1.50, 1.60, -.22], grill: [-1.55, 2.70, .22],
  }[id];
  return {stopId:id, x:stop.x+dx, z:stop.z+dz, angle};
}

export function createWolfEncounter(appearance, {lang, onOpen, canDrive, driveTo, startBumperRide, getBehavior = () => null}) {
  const zh = lang === 'zh';
  const t = (en, cn) => zh ? cn : en;
  const dialog = document.querySelector('#wolf-encounter');
  const body = dialog.querySelector('[data-wolf-content]');
  const drive = dialog.querySelector('[data-wolf-drive]');
  const bumper = dialog.querySelector('[data-wolf-bumper]');
  const nearby = document.querySelector('#wolf-nearby');
  const names = {
    home:t('the apartment','小窝'), center:t('the Innovation Center','学习与创新中心'),
    library:t('the library','学校图书馆'), grill:t('Huo Lu Huo','火炉火'),
    fish:t('Mala Yufu','麻辣渔夫'), teaching:t('the Teaching Building','教学楼'),
    studio:t('the Research Studio','研究工作室'), 'north-lake':t('North Lake','北湖'),
  };
  const cardLocation = document.querySelector('[data-wolf-location]');
  const companion = document.createElement('button');
  companion.type = 'button';
  companion.className = 'wolf-stop-link';
  companion.dataset.wolfCompanion = '';
  companion.hidden = true;
  drive.before(companion);
  let withinReach = false, lastLabel = '';
  let dialogue, sharedGrill = false;
  window.addEventListener('wolfsuppermemory', () => { sharedGrill = true; });
  const currentPlace = () => getBehavior()?.dialogueStopId || appearance.stopId;

  function locationLabel() {
    const behavior = getBehavior();
    const name = names[behavior?.stopId || appearance.stopId];
    if (behavior?.diningState === 'walking') return t('Walking over to the grill', '正在走向烤桌');
    if (behavior?.diningState === 'seated' || behavior?.diningState === 'eating') return t('Sharing your table at Huo Lu Huo', '在火炉火和你同桌');
    if (behavior?.state === 'meeting') return t('Meeting you near '+name, '相约在'+name+'附近');
    if (behavior?.following) return behavior.catchingUp ?
      t('On foot, catching up with you', '正在沿路赶来') : t('Walking with you', '正在与你同行');
    if (behavior?.state === 'return') return t('On his way back', '正在沿路返回');
    if (behavior?.state === 'outing') {
      const destination = names[behavior.destinationId];
      return t('Out for a walk to '+destination, '出门散步去了，目的地是'+destination);
    }
    return zh ? '这次可以在'+name+'附近遇见他' : 'This visit · '+name;
  }
  function syncCard() {
    const label = locationLabel();
    if (label !== lastLabel) { cardLocation.textContent = label; lastLabel=label; }
  }
  function meetingStop() { return getBehavior()?.requestMeeting() || appearance.stopId; }
  function goMeet() {
    const id = meetingStop();
    if (dialog.open) dialog.close();
    driveTo(id);
    syncCard();
  }
  drive.onclick = goMeet;
  bumper.onclick = event => {
    if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey || location.hash!==bumper.hash) return;
    event.preventDefault(); dialog.close(); startBumperRide();
  };
  companion.onclick = () => {
    const behavior = getBehavior();
    if (!behavior || (!behavior.following && !withinReach)) return;
    behavior.setFollowing(!behavior.following);
    syncCard();
    dialog.close();
  };
  syncCard();
  nearby.onclick = open;
  dialog.querySelector('[data-wolf-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    if (location.hash === '#lang-er-xia') history.replaceState(history.state, '', location.pathname + location.search);
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const {left,right,top,bottom} = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });

  function open() {
    if (dialog.open) return;
    onOpen();
    const behavior = getBehavior();
    const placeId = behavior?.stopId || appearance.stopId;
    drive.textContent = t('Meet near ', '约在') + names[placeId] + (zh ? '附近见' : '');
    drive.hidden = !canDrive() || !!behavior && withinReach;
    bumper.hidden = !canDrive();
    companion.hidden = !behavior || (!withinReach && !behavior.following);
    companion.textContent = behavior?.following ? t('Say goodbye', '告别，让他自己逛') : t('Walk together', '一起走走');
    if (!dialogue) {
      dialogue = createWolfDialogue(lang, currentPlace, () => sharedGrill);
      body.append(dialogue.section);
    }
    dialog.showModal();
    dialog.scrollTop = 0;
    dialogue.resume();
    dialog.querySelector('[data-wolf-close]').focus({preventScroll:true});
  }
  function setNearby(position) {
    const behavior = getBehavior();
    withinReach = !!position && !!behavior && !behavior.bumpTarget?.active &&
      Math.hypot(position.x-behavior.position.x,position.z-behavior.position.z) < 5.4;
    nearby.hidden = !withinReach;
    syncCard();
  }
  function addStopAction(stop, panelBody) {
    if (stop.id !== (getBehavior()?.dialogueStopId || appearance.stopId)) return;
    const talk = document.createElement('button');
    talk.type = 'button';
    talk.className = 'wolf-stop-link';
    talk.textContent = t('Talk to Lang Erxia', '和狼二夏聊聊');
    talk.onclick = open;
    panelBody.querySelector(':scope > p')?.after(talk);
  }
  return { open, setNearby, addStopAction, goMeet, meetingStop, nearby:() => withinReach,
    get stopId() { return getBehavior()?.stopId || appearance.stopId; },
    isOpen:() => dialog.open, close:() => { if (dialog.open) dialog.close(); } };
}
