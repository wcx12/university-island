import { worksById } from './content.js';
import { createExhibit } from './exhibits.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text) node.textContent = text;
  return node;
}

function workContents(work, lang, { pageLink, openHunt }) {
  const info = work[lang];
  const content = document.createDocumentFragment();
  const header = element('header', 'uni-work-heading');
  header.append(element('small', '', info.category), element('h3', '', info.name));
  content.append(header, element('p', 'uni-work-intro', info.intro));

  if (work.id === 'vpr' && openHunt) {
    const invitation = element('div', 'hunt-invite uni-room-invite');
    const prompt = lang === 'zh'
      ? '带着一张岛上的照片出发，找到同一处风景，停下来确认。全程三张照片。'
      : 'Take a photograph out on the road. Find the same view, stop and check your guess. There are three photographs to find.';
    const launch = element('button', 'hunt-launch', lang === 'zh' ? '玩 TF-VPR 看图找地点' : 'Play the TF-VPR photo hunt');
    launch.type = 'button';
    launch.dataset.roomHunt = '';
    launch.setAttribute('aria-haspopup', 'dialog');
    launch.addEventListener('click', openHunt);
    invitation.append(element('p', '', prompt), launch);
    content.append(invitation);
  }

  content.append(createExhibit(work.id, lang));
  for (const item of info.items) content.append(pageLink(item.title, item.href, 'stop-link', item.description));
  if (info.all) content.append(pageLink(info.all.title, info.all.href, 'all-link'));
  return content;
}

export function createRoom(stop, lang, initialWork, options = {}) {
  const room = element('section', 'uni-room');
  const tabs = element('div', 'uni-room-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', stop[lang].name);
  room.append(tabs);

  const ids = stop.workIds;
  const entries = ids.map(id => {
    const work = worksById[id];
    const tab = element('button', 'uni-room-tab', work[lang].short);
    tab.type = 'button';
    tab.id = `room-${stop.id}-tab-${id}`;
    tab.dataset.roomWork = id;
    tab.setAttribute('role', 'tab');

    const panel = element('div', 'uni-room-panel');
    panel.id = `room-${stop.id}-panel-${id}`;
    panel.dataset.roomPanel = id;
    panel.tabIndex = 0;
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    tab.setAttribute('aria-controls', panel.id);

    tab.addEventListener('click', () => select(id));
    tabs.append(tab);
    room.append(panel);
    return { id, work, tab, panel };
  });

  function select(id, notify = true) {
    for (const entry of entries) {
      const selected = entry.id === id;
      entry.tab.setAttribute('aria-selected', String(selected));
      entry.tab.tabIndex = selected ? 0 : -1;
      entry.panel.hidden = !selected;
      if (selected && !entry.panel.hasChildNodes()) {
        entry.panel.append(workContents(entry.work, lang, options));
      }
    }
    if (notify) options.onSelectWork?.(id);
  }

  tabs.addEventListener('keydown', event => {
    const index = ids.indexOf(event.target.dataset.roomWork);
    if (index === -1) return;
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % ids.length; break;
      case 'ArrowLeft': next = (index + ids.length - 1) % ids.length; break;
      case 'Home': next = 0; break;
      case 'End': next = ids.length - 1; break;
      default: return;
    }
    event.preventDefault();
    event.stopPropagation();
    select(ids[next]);
    entries[next].tab.focus();
  });
  // Opening a place keeps its shareable place URL until a visitor chooses a work.
  select(ids.includes(initialWork) ? initialWork : ids[0], false);
  return room;
}
