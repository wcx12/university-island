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
    home: [4.35, 2.1, .2], library: [-4.3, 1.65, .23],
    center: [1.50, 1.60, -.22], grill: [-2.6, 2.35, .22],
  }[id];
  return {stopId:id, x:stop.x+dx, z:stop.z+dz, angle};
}

export function createWolfEncounter(appearance, {lang, onOpen, canDrive, driveTo}) {
  const zh = lang === 'zh';
  const t = (en, cn) => zh ? cn : en;
  const dialog = document.querySelector('#wolf-encounter');
  const body = dialog.querySelector('[data-wolf-content]');
  const drive = dialog.querySelector('[data-wolf-drive]');
  const nearby = document.querySelector('#wolf-nearby');
  const placeName = {
    home:t('near the apartment','小窝附近'), center:t('the Innovation Center','学习与创新中心'),
    library:t('the library','学校图书馆'), grill:t('Huo Lu Huo','火炉火'),
  }[appearance.stopId];
  const where = zh ? '这次可以在' + placeName + '遇见他' : 'This visit · ' + placeName;
  document.querySelector('[data-wolf-location]').textContent = where;
  drive.textContent = t('Drive to meet him', '开车去找他') + ' · ' + placeName;
  drive.onclick = () => { dialog.close(); driveTo(appearance.stopId); };
  nearby.onclick = open;
  dialog.querySelector('[data-wolf-close]').onclick = () => dialog.close();
  dialog.addEventListener('close', () => {
    if (dialog.open) return;
    body.replaceChildren();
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
    drive.hidden = !canDrive();
    body.replaceChildren(createWolfDialogue(lang, appearance));
    dialog.showModal();
    dialog.scrollTop = 0;
    dialog.querySelector('[data-wolf-close]').focus({preventScroll:true});
  }
  function setNearby(stop) {
    nearby.hidden = stop?.id !== appearance.stopId;
  }
  function addStopAction(stop, panelBody) {
    if (stop.id !== appearance.stopId) return;
    const talk = document.createElement('button');
    talk.type = 'button';
    talk.className = 'wolf-stop-link';
    talk.textContent = t('Talk to Lang Erxia', '和狼二夏聊聊');
    talk.onclick = open;
    panelBody.querySelector(':scope > p')?.after(talk);
  }
  return { open, setNearby, addStopAction, stopId:appearance.stopId,
    isOpen:() => dialog.open, close:() => { if (dialog.open) dialog.close(); } };
}
