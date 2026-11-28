import { icon } from '../home.mjs';
import { portfolioUrl } from '../portfolio.js';
import { profileEditions, stops, worksById } from './content.js';

export function home(lang) {
  const zh = lang === 'zh';
  const t = (en, cn) => zh ? cn : en;
  const base = zh ? '../' : './';
  const title = t('University Island', '大学岛');
  const intro = t(
    'Four years at Beijing Institute of Technology, from my little place off campus to the library and the friends I talked maths with.',
    '从校外的小窝，到一起讨论数学的朋友，再到图书馆里的第一个项目。这是我在北理工的四年。'
  );
  const districts = [
    ['all', t('Whole island', '全岛')],
    ['life', t('Everyday life', '生活')],
    ['campus', t('Campus', '校园')],
    ['research', t('Research', '研究')],
  ];
  const touchButton = (control, glyph, label) =>
    `<button type="button" data-control="${control}" aria-label="${label}">${icon(glyph)}</button>`;
  const ticket = stop => {
    const info = stop[lang];
    return `<button type="button" class="ticket d-${stop.district}" data-stop="${stop.id}"><span class="station-number">${stop.number}</span><span class="ticket-info"><small>${info.category}</small><b>${info.name}</b><span class="artifact">${info.artifact}</span></span><span class="ticket-arrow" aria-hidden="true">${icon('arrow')}</span></button>`;
  };
  const rooms = stops.filter(stop => stop.workIds.length);
  const workGroup = stop => `<div class="work-group"><dt>${stop[lang].name}</dt><dd>${stop.workIds.map(id =>
    `<a href="#work-${id}" data-campus-work="${id}">${worksById[id][lang].name}</a>`
  ).join('')}</dd></div>`;
  const sourceLink = item => `<a href="${portfolioUrl(item.href)}">${item.title} ↗</a>`;
  const readingLinks = info => [...info.items, ...(info.all ? [info.all] : [])].map(sourceLink).join(' ');
  const noScriptStory = stop => {
    const info = stop[lang];
    const works = stop.workIds.map(id => {
      const work = worksById[id][lang];
      return `<h3 id="work-${id}">${work.name}</h3><p>${work.intro}</p>${readingLinks(work)}`;
    }).join('');
    const editions = stop.id === 'home' ? profileEditions.map(edition =>
      sourceLink({ href: edition.href, title: `${edition.date} · ${edition[lang].title}` })
    ).join(' ') : '';
    return `<details><summary>${info.name}</summary><p>${info.intro}</p>${readingLinks(info)}${editions}${works}</details>`;
  };

  return `<!doctype html>
<html lang="${t('en','zh-CN')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#f7f4e9">
<title>${title} · Chenxu Wang</title><meta name="description" content="${intro}">
<link rel="icon" href="${base}favicon.svg"><link rel="stylesheet" href="${base}assets/harbor/coast.css"><link rel="stylesheet" href="${base}assets/harbor/exhibits.css"><link rel="stylesheet" href="${base}assets/harbor/university.css"><link rel="stylesheet" href="${base}assets/harbor/university-exhibits.css"><link rel="stylesheet" href="${base}assets/harbor/university-rooms.css"><link rel="stylesheet" href="${base}assets/harbor/university-guidance.css"><link rel="stylesheet" href="${base}assets/harbor/photo-hunt.css">
</head><body data-lang="${lang}" data-base="${base}" class="university">
<a class="skip" href="#destinations">${t('Skip to places','跳到地点目录')}</a>
<header class="mast">
  <a class="brand" href="./index.html" aria-label="${t('wcx12 home','wcx12 主页')}"><span class="atlas-mark" aria-hidden="true">${icon('map')}</span><b>wcx12</b><span class="brand-rule" aria-hidden="true"></span><span class="wordmark">Chenxu Wang</span></a>
  <nav class="toplinks" aria-label="${t('Site navigation','网站导航')}"><a class="archive-link" href="./archipelago.html">${t('Project islands','作品群岛')}</a><a href="${portfolioUrl(zh ? 'zh/resume/' : 'resume/')}">${t('About','关于我')}</a><a class="lang" href="${base}${zh?'index.html':'zh/index.html'}" hreflang="${zh?'en':'zh-CN'}">${zh?'EN':'中文'}</a></nav>
</header>
<main>
  <div class="intro">
    <div class="island-intro"><div class="island-period">${t('Beijing Institute of Technology','北京理工大学')}<span aria-hidden="true"></span><time>2022–2026</time></div>
      <h1>${title} <em lang="${zh?'en':'zh-CN'}">${t('大学岛','University Island')}</em></h1><p>${intro}</p></div>
    <div class="island-actions"><button hidden class="hunt-shortcut" id="photo-shortcut" type="button">${t('Photo hunt','看图找地点')}</button>
    <button class="primary" id="drive" type="button">${icon('wheel')}<span>${t('Drive from home','从小窝出发')}</span>${icon('arrow')}</button></div>
  </div>
  <div class="atlas-sheet">
    <nav class="district-nav" aria-label="${t('Filter places on the map','筛选地图上的地点')}">
      ${districts.map(([id, label]) => `<button type="button" data-district="${id}" aria-pressed="${id==='all'}">${id==='all'?icon('map'):'<i aria-hidden="true"></i>'}<span>${label}</span></button>`).join('')}
      <span class="map-edition"><span>${t('Places from memory · ','记忆里的地点 · ')}</span>${t('Imagined routes','路线自由绘制')}</span>
    </nav>
    <section class="stage" aria-label="${t('University Island driving map','大学岛驾驶地图')}">
      <div class="scene" id="scene" role="region" tabindex="0" aria-label="${t('Map. Drag or use arrow keys to pan. Right-click a road to drive there. Plus and minus zoom, Home shows the island.','地图。拖动或用方向键平移，右键点路面开过去，加减键缩放，Home 键查看全岛。')}"></div>
      <div id="pins" class="pins"></div>
      <div class="map-tag"><span class="crosshair" aria-hidden="true"></span> ${t('Drag to explore','拖动地图探索')}<span class="context-hint">${t(' · Right-click to drive',' · 右键点路面开车')}</span></div>
      <select id="island-destination" hidden aria-label="${t('Choose a driving destination','选择要开车前往的目的地')}"><option value="">${t('Choose a destination','选目的地')}</option>${stops.map(stop => `<option value="${stop.id}">${stop[lang].name}</option>`).join('')}</select>
      <div class="map-controls" role="group" aria-label="${t('Map view','地图视角')}">
        <button type="button" id="zoom-out" aria-label="${t('Zoom out','缩小地图')}" title="${t('Zoom out','缩小')}">−</button><button type="button" id="zoom-in" aria-label="${t('Zoom in','放大地图')}" title="${t('Zoom in','放大')}">+</button>
        <button type="button" id="fit-world" aria-label="${t('Show the whole island','查看全岛')}">${icon('expand')}${t('Fit island','全图')}</button>
      </div>
      <div class="scene-tools">
        <button type="button" id="audio" aria-pressed="false" aria-label="${t('Toggle engine sound','切换引擎音效')}" title="${t('Engine sound','引擎音效')}"><span class="off">${icon('mute')}</span><span class="on">${icon('sound')}</span></button>
        <button type="button" id="reset" aria-label="${t('Return the car home','小车回到小窝')}" title="${t('Return home','小车回到小窝')}">${icon('reset')}</button>
      </div>
      <div class="drive-hud" hidden><button type="button" id="overview">${icon('map')} ${t('Choose a destination','地图选目的地')} <kbd>M</kbd></button><span id="speed">0 km/h</span></div>
      <canvas id="mini-map" width="306" height="200" aria-label="${t('Your car on the island','小车在岛上的位置')}"></canvas>
      <p class="drive-guide"><span class="rmb-tip">${t('Right-click the road to drive','右键点路面行驶')}</span><kbd>WASD</kbd><span>${t('or arrows to drive','或方向键驾驶')}</span><kbd>E</kbd><span>${t('visit','参观')}</span><kbd>${t('Space','空格')}</kbd><span>${t('brake','刹车')}</span></p>
      <button type="button" class="interact" id="enter-stop" hidden></button>
      <div class="touch" hidden><div>${touchButton('left','left',t('Turn left','左转'))}${touchButton('right','right',t('Turn right','右转'))}</div><div>${touchButton('back','down',t('Reverse','倒车'))}${touchButton('forward','up',t('Accelerate','前进'))}</div></div>
      <div id="status" class="sr" role="status"></div>
    </section>
  </div>
  <section class="dock" id="destinations" aria-labelledby="dock-title">
    <header><h2 id="dock-title">${t('Island stops','岛上地点')}</h2><span class="dock-hint">${t('Choose a stop to read or drive there','选一个地点，开车过去或翻看故事')} ${icon('arrow')}</span></header>
    <div class="tickets">${stops.map(ticket).join('')}</div>
    <nav aria-labelledby="works-title" class="work-index">
      <h3 id="works-title">${t('Coursework & research', '课程与作品索引')}</h3>
      <dl>${rooms.map(workGroup).join('')}</dl>
    </nav>
    <noscript><style>.intro .primary,.map-controls,.map-tag,.scene-tools,.district-nav,.tickets,.dock-hint,.work-index{display:none}</style><div class="text-stops">${stops.map(noScriptStory).join('')}</div></noscript>
  </section>
</main>
<footer><span>© Chenxu Wang · wcx12</span><a href="https://github.com/wcx12" rel="noopener" target="_blank">GitHub ${icon('external')}</a></footer>
<dialog id="panel" aria-labelledby="panel-title"><div class="panel-head"><div class="eyebrow">${icon('map')} ${title}</div><button type="button" id="close" aria-label="${t('Close','关闭')}">${icon('close')}</button></div><div id="panel-body"></div></dialog>
<script src="${base}assets/harbor/university.js" defer></script>
</body></html>`;
}
