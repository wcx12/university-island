import {campusWalks} from './campus-plots.js';
import { icon } from '../home.mjs';
import { portfolioUrl } from '../portfolio.js';
import { elevenDirectoryCard, elevenDialog } from './eleven-markup.mjs';
import { eveningDialog, eveningPocketButton, eveningStart } from './evening-markup.mjs';
import { elevenMeetingPlaces, profileEditions, stops, worksById } from './content.js';

export function home(lang, { wolfApi = '', chatVersion = '' } = {}) {
  const zh = lang === 'zh';
  const t = (en, cn) => zh ? cn : en;
  const base = zh ? '../' : './';
  const revision = chatVersion ? '?v=' + encodeURIComponent(chatVersion) : '';
  const title = t('University Island', '大学岛');
  const intro = t(
    'Walk in Chenxu’s shoes at BIT. Follow a maths question, meet a friend or take the long way home.',
    '扮演王晨旭，走过他在北理工的四年。解一道题，见一位朋友，或从北湖散步回家。'
  );
  const districts = [
    ['all', t('Whole island', '全岛')],
    ['life', t('Everyday life', '生活')],
    ['campus', t('Campus', '校园')],
    ['research', t('Research', '研究')],
  ];
  const touchButton = (control, glyph, label) =>
    `<button type="button" data-control="${control}" aria-label="${label}">${icon(glyph)}</button>`;
  const travelModes = [
    ['car', t('Car','开车'), '<path d="m4 14 1-5 3-3h8l3 3 1 5v3h-2m-12 0H4m4 0h8M6 10h12"/><circle cx="7" cy="16" r="2"/><circle cx="17" cy="16" r="2"/>'],
    ['bike', t('Bicycle','骑车'), '<circle cx="5.5" cy="16" r="4"/><circle cx="18.5" cy="16" r="4"/><path d="m6 16 4-8 4 8H6l9-7m3.5 7L15 5h-3M7 8h4"/>'],
    ['walk', t('Walk','步行'), '<circle cx="14" cy="4" r="2"/><path d="m7 12 3-4 3-1 2 5 4 2m-8-5-1 6 4 2 1 5m-5-7-2 5-3 2"/>'],
  ];
  const travelButtons = travelModes.map(([id,label,shape],i) =>
    `<button type="button" data-travel-mode="${id}" aria-pressed="${i===0}" aria-keyshortcuts="${i+1}" title="${label} (${i+1})"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${shape}</svg><span>${label}</span></button>`).join('');
  const ticket = stop => {
    const info = stop[lang];
    return `<a href="#visit-${stop.id}" aria-haspopup="dialog" class="ticket d-${stop.district}" data-stop="${stop.id}"><span class="station-number">${stop.number}</span><span class="ticket-info"><small>${info.category}</small><b>${info.name}</b><span class="artifact">${info.artifact}</span></span><span class="ticket-arrow" aria-hidden="true">${icon('arrow')}</span></a>`;
  };
  const rooms = stops.filter(stop => stop.workIds.length);
  const workGroup = stop => `<div class="work-group"><dt>${stop[lang].name}</dt><dd>${stop.workIds.map(id =>
    `<a href="#work-${id}" data-campus-work="${id}">${worksById[id][lang].name}</a>`
  ).join('')}</dd></div>`;
  const sourceLink = item => `<a href="${portfolioUrl(item.href)}">${item.title} ↗</a>`;
  const readingLinks = info => [...info.items, ...(info.all ? [info.all] : [])].map(sourceLink).join(' ');
  const readingStory = stop => {
    const info = stop[lang];
    const works = stop.workIds.map(id => {
      const work = worksById[id][lang];
      return `<h3 id="work-${id}">${work.name}</h3><p>${work.intro}</p>${readingLinks(work)}`;
    }).join('');
    const editions = stop.id === 'home' ? profileEditions.map(edition =>
      sourceLink({ href: edition.href, title: `${edition.date} · ${edition[lang].title}` })
    ).join(' ') : '';
    return `<details data-reading-place="${stop.id}"><summary>${info.name}</summary><p id="visit-${stop.id}">${info.intro}</p>${readingLinks(info)}${editions}${works}</details>`;
  };

  return `<!doctype html>
<html lang="${t('en','zh-CN')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><meta name="theme-color" content="#f7f4e9">
<title>${title} · Chenxu Wang</title><meta name="description" content="${intro}">
<link rel="icon" href="${base}favicon.svg"><link rel="stylesheet" href="${base}assets/harbor/campus.css${revision}">
</head><body data-lang="${lang}" data-base="${base}" data-asset-revision="${revision}"${wolfApi ? ' data-wolf-api="' + wolfApi.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;') + '"' : ''} class="university">
<a class="skip" href="#destinations">${t('Skip to places','跳到地点目录')}</a>
<header class="mast">
  <a class="brand" href="./index.html" aria-label="${t('University Island home','大学岛首页')}"><span class="atlas-mark" aria-hidden="true">${icon('map')}</span><b>wcx12</b><span class="brand-rule" aria-hidden="true"></span><span class="wordmark">Chenxu Wang</span></a>
  <nav class="toplinks" aria-label="${t('Site navigation','网站导航')}"><a class="archive-link" href="./archipelago.html">${t('Project islands','作品群岛')}</a><a href="${portfolioUrl(zh ? 'zh/resume/' : 'resume/')}">${t('About','关于我')}</a><a class="lang" href="${base}${zh?'index.html':'zh/index.html'}" hreflang="${zh?'en':'zh-CN'}">${zh?'EN':'中文'}</a></nav>
</header>
<main>
  <div class="intro">
    <div class="island-intro"><div class="island-period">${t('Beijing Institute of Technology','北京理工大学')}<span aria-hidden="true"></span><time>2022–2026</time></div>
      <h1>${title} <em lang="${zh?'en':'zh-CN'}">${t('大学岛','University Island')}</em></h1><p>${intro}</p></div>
    <div class="island-actions">${eveningStart(t)}<button hidden class="hunt-shortcut" id="photo-shortcut" type="button">${t('Photo hunt','看图找地点')}<small>${t('Match 3 views','拍下三处地标')}</small></button>
    <button class="primary" id="drive" type="button">${icon('map')}<span>${t('Set off from home','从小窝出发')}</span><small>${t('Free roam · campus','自由逛 · 去校园')}</small></button></div>
  </div>
  <div class="campus-boot-notice">
    <span role="status"><span data-boot-message>${t('The places are ready to read.','现在可以先阅读岛上地点。')}</span><span data-read-message>${t('Illustrated tour','图文导览')}</span><span data-fail-message>${t('The game could not load. You can still read all eight places.','游戏未能加载，八处地点仍可阅读。')}</span></span>
    <a data-boot-directory href="#destinations">${t('Read the places','浏览地点')}</a>
    <a data-campus-retry href="" onclick="event.preventDefault();location.reload()">${t('Retry the game','重新加载游戏')}</a>
  </div>
  <noscript><style>[data-campus-retry]{display:none!important}</style></noscript>
  <div class="atlas-sheet">
    <nav class="district-nav" aria-label="${t('Filter places on the map','筛选地图上的地点')}">
      ${districts.map(([id, label]) => `<button type="button" data-district="${id}" aria-pressed="${id==='all'}">${id==='all'?icon('map'):'<i aria-hidden="true"></i>'}<span>${label}</span></button>`).join('')}

      <span class="map-edition"><span>${t('Places from memory · ','记忆里的地点 · ')}</span>${t('Imagined routes','路线自由绘制')}</span>
    </nav>
    <section class="stage" aria-label="${t('University Island travel map','大学岛出行地图')}">
      <div class="scene" id="scene" role="region" tabindex="0" style="background-image:url('${base}assets/harbor/university-view.webp${revision}')" aria-label="${t('Map. Drag or use arrow keys to pan. Right-click a road to travel there. Plus and minus zoom, Home shows the island.','地图。拖动或用方向键平移，右键点路面前往，加减键缩放，Home 键查看全岛。')}"></div>
      <div id="pins" class="pins"></div>
      <div class="map-tag"><span class="crosshair" aria-hidden="true"></span> ${t('Drag to explore','拖动地图探索')}<span class="context-hint">${t(' · Right-click to travel',' · 右键点路面前往')}</span></div>
      <button class="map-touch-toggle" type="button" aria-controls="scene" aria-pressed="false" data-pan-label="${t('Pan the map','拖动地图')}" data-scroll-label="${t('Finish panning','结束拖动')}">${t('Pan the map','拖动地图')}</button>
      <select id="island-destination" hidden aria-label="${t('Choose a destination','选择要前往的目的地')}">
        <option value="">${t('Choose a destination','选目的地')}</option>
        <optgroup label="${t('Island stops','岛上地点')}">${stops.map(stop => `<option value="${stop.id}">${stop[lang].name}</option>`).join('')}</optgroup>
        <optgroup label="${t('Campus walks','校园漫步')}">${campusWalks.map(p=>`<option value="${p.id}">${p[lang]}</option>`).join('')}</optgroup>
        <optgroup label="${t('Meet Eleven','和十一号见面')}">${elevenMeetingPlaces.map(place => `<option value="eleven-${place.id}">${place[lang]}</option>`).join('')}</optgroup>
      </select>
      <div class="map-controls" role="group" aria-label="${t('Map view','地图视角')}">
        <button type="button" id="zoom-out" aria-label="${t('Zoom out','缩小地图')}" title="${t('Zoom out','缩小')}">−</button><button type="button" id="zoom-in" aria-label="${t('Zoom in','放大地图')}" title="${t('Zoom in','放大')}">+</button>
        <button type="button" id="fit-world" aria-label="${t('Show the whole island','查看全岛')}">${icon('expand')}${t('Fit island','全图')}</button>
      </div>
      <div class="scene-tools">
        <button class="tools-toggle" type="button" aria-expanded="false" aria-controls="travel-options camera-options campus-time render-quality audio reset">${t('Travel & view','出行与视角')}</button>
        <div class="travel-selector" id="travel-options" hidden role="group" aria-label="${t('Travel mode','出行方式')}">${travelButtons}</div>
        <div class="camera-selector" id="camera-options" role="group" aria-label="${t('Camera view','游玩视角')}">
          <button class="observer-toggle" type="button" data-view-third hidden aria-pressed="true" title="${t('Overhead view','第三人称俯视')}">${t('Overhead','俯视')}</button>
          <button class="observer-toggle" type="button" data-view-follow hidden aria-pressed="false" aria-keyshortcuts="G" title="${t('Follow the protagonist (G)','近距离跟随主角（G）')}">${t('Follow','跟随')}<kbd aria-hidden="true">G</kbd></button>
          <button class="observer-toggle" type="button" data-toggle-first-person hidden aria-pressed="false" aria-keyshortcuts="P" title="${t('Look through your own eyes (P)','从主角自己的眼睛看大学岛（P）')}">${icon('eye')}${t('First person','第一人称')}<kbd aria-hidden="true">P</kbd></button>
          <button class="observer-toggle" type="button" data-toggle-second-person hidden aria-pressed="false" aria-keyshortcuts="V" aria-label="${t('Second-person view through Lang Erxia’s eyes','第二人称视角，从狼二夏眼里看自己')}" title="${t('Look through Lang Erxia’s eyes (V)','从狼二夏眼里看自己（V）')}">${t('Lang Erxia','狼二夏视角')}<kbd aria-hidden="true">V</kbd></button>
        </div>
        <span id="travel-notice" role="status"></span>
        <select id="campus-time" hidden aria-label="${t('Campus time · auto uses local time','校园时段 · 自动跟随设备时间')}" title="${t('Auto follows local time','自动跟随设备当地时间')}"><option value="auto">${t('Auto','自动')}</option></select>
        <select id="render-quality" aria-label="${t('3D rendering quality','3D 画质')}" hidden>
          <option value="auto">${t('Quality · Auto','画质 · 自动')}</option>
          <option value="low">${t('Quality · Lite','画质 · 流畅')}</option>
          <option value="high">${t('Quality · High','画质 · 高清')}</option>
        </select>
        <button type="button" id="audio" aria-pressed="false" aria-label="${t('Toggle travel and lake sounds','切换出行与湖畔音效')}" title="${t('Travel and lake sounds','出行与湖畔音效')}"><span class="off">${icon('mute')}</span><span class="on">${icon('sound')}</span></button>
        <button type="button" id="reset" aria-label="${t('Return home','回到小窝')}" title="${t('Return home','回到小窝')}">${icon('reset')}</button>
      </div>
      <div class="drive-hud" hidden><button type="button" id="overview" aria-label="${t('Choose a destination','地图选目的地')}">${icon('map')} <span class="map-full">${t('Choose a destination','地图选目的地')}</span><span class="map-short">${t('Map','地图')}</span> <kbd>M</kbd></button>${eveningPocketButton(t)}<div class="student-menu" hidden>
        <button type="button" id="student-actions" aria-controls="student-choices" aria-expanded="false" aria-label="${t('Character actions','主角动作')}"><img alt="" src="${base}assets/harbor/thumb-hero.webp${revision}" width="26" height="26" loading="lazy"><span>${t('Actions','动作')}</span></button>
        <div id="student-choices" role="group" aria-label="${t('Character actions','主角动作')}" hidden>
          <button type="button" data-motion="run" aria-pressed="false" aria-keyshortcuts="R"><span>${t('Run','跑步')}</span><kbd>R</kbd></button>
          <button type="button" data-motion="wave" aria-keyshortcuts="H"><span>${t('Wave','挥手打招呼')}</span><kbd>H</kbd></button>
          <button type="button" data-motion="watch" aria-keyshortcuts="B"><span>${t('Check watch','看表')}</span><kbd>B</kbd></button>
          <button type="button" data-motion="stretch" aria-keyshortcuts="X"><span>${t('Stretch','伸懒腰')}</span><kbd>X</kbd></button>
        </div>
      </div><span id="speed">0 km/h</span><button type="button" data-road-view aria-pressed="false">${t('Raise view','抬高视线')}</button></div>
      <canvas tabindex="0" role="button" aria-pressed="false" id="mini-map" width="306" height="200" aria-label="${t('Enlarge map · arrow marks your heading, diamond marks Lang Erxia','放大小地图 · 箭头是你的朝向，菱形是狼二夏')}"></canvas>
      <p class="drive-guide"><span class="first-look-tip">${t('Drag to look · C to centre','拖动环顾 · C 回正')}</span><span class="rmb-tip">${t('Right-click a road to travel','右键点路面前往')}</span><kbd>WASD</kbd><span class="normal-keys">${t('or arrows to move','或方向键移动')}</span><span class="eye-keys">${t('A/D strafe · ←/→ look','A/D 横移 · ←/→ 转头')}</span><kbd>F</kbd><span>${t('interact','现场互动')}</span><kbd>E</kbd><span>${t('guide','介绍')}</span><kbd>${t('Space','空格')}</kbd><span>${t('stop','停下')}</span></p>
      <button type="button" class="interact" id="enter-stop" hidden></button>
      <button type="button" class="interact" id="wolf-nearby" hidden aria-haspopup="dialog"><kbd>T</kbd> ${t('Talk to Lang Erxia','和狼二夏聊聊')}</button>
      <div class="touch" hidden><div>${touchButton('left','left',t('Turn left','左转'))}${touchButton('right','right',t('Turn right','右转'))}</div><span class="first-look-tip">${t('Swipe to look','滑动画面环顾')}</span><div>${touchButton('back','down',t('Reverse','倒车'))}${touchButton('forward','up',t('Accelerate','前进'))}</div></div>
      <div class="bumper-practice" data-bumper-practice hidden><span data-bumper-prompt></span><button type="button" data-bumper-again hidden>${t('Try again','再玩一次')}</button><button type="button" data-bumper-end aria-label="${t('Finish the bounce and keep exploring','结束弹跳试玩，继续逛岛')}">${t('Done','结束')}</button></div>
      <div id="status" class="sr" role="status"></div>
    </section>
  </div>
  <section class="dock" id="destinations" aria-labelledby="dock-title">
    <header><h2 id="dock-title">${t('Island stops','岛上地点')}</h2><a class="evening-directory" href="#evening-journal" data-evening-open aria-haspopup="dialog">${t('Evening journal','放学手记')} ↗</a>
      <a class="post-directory" href="#campus-post" data-post-open aria-haspopup="dialog">${t('Save me a print','留一张给我')} ↗</a></header>
    <div class="text-stops">${stops.map(readingStory).join('')}</div>
    <div class="tickets">${stops.map(ticket).join('')}</div>
    <div class="island-resident">
      <h3>${t('Island residents','岛上人物')} <button type="button" class="meet-friend" data-district="eleven" aria-pressed="false" hidden>${t('Meet a friend · Eleven','约朋友 · 十一号')}</button></h3>
      <a class="resident-card hero-directory-card" href="#protagonist-portrait" aria-haspopup="dialog"><span class="resident-avatar"><img src="${base}assets/harbor/thumb-hero.webp${revision}" alt="" loading="lazy"></span><span><b>${t('Chenxu Wang','王晨旭')}</b><small>${t('View the protagonist','近看主角')}</small></span><span class="resident-arrow" aria-hidden="true">↗</span></a>
      <a class="resident-card" href="#lang-er-xia" aria-haspopup="dialog"><span class="resident-avatar"><img src="${base}assets/harbor/thumb-wolf.webp${revision}" alt="" loading="lazy"></span><span><b>${t('Lang Erxia','狼二夏')}</b><small data-wolf-location>${t('Neighbour and maths enthusiast','住在小窝附近的数学同好')}</small></span><span class="resident-arrow" aria-hidden="true">↗</span></a>
      <a class="resident-card sun-directory-card" href="#sun123zxy" aria-haspopup="dialog"><span class="resident-avatar"><img src="${base}assets/harbor/thumb-sun.webp${revision}" alt="" loading="lazy"></span><span><b>sun123zxy</b><small>${t('At the Nine Gates table','学习与创新中心 · 九莲牌桌')}</small></span><span class="resident-arrow" aria-hidden="true">↗</span></a>
      ${elevenDirectoryCard({lang,base,revision})}
      <a class="resident-card" href="#play-headphones" data-rock-visit><span class="resident-avatar rock-avatar" aria-hidden="true">♫</span><span><b>${t('A friend from Tsinghua Mathematics','清华数学系的朋友')}</b><small>${t('Share an earbud on the Innovation Center steps','学创中心门前 · 听这里')}</small></span><span class="resident-arrow" aria-hidden="true">↗</span></a>
      <p class="native-resident" id="protagonist-portrait"><a href="${base}assets/harbor/hero-portrait.webp${revision}">${t('View Chenxu Wang’s portrait','查看王晨旭的角色像')}</a></p>
      <p class="native-resident" id="sun123zxy">${t('Xingyu Zhong studies algebra, combinatorics and formal mathematics.','钟星宇喜欢代数、组合和数学形式化。')} <a href="https://github.com/sun123zxy" target="_blank" rel="noopener noreferrer">GitHub ↗</a></p>
      <p class="native-resident" id="lang-er-xia">${t('Lang Erxia is a friend and neighbour who studies spectral graph theory in the library and talks maths at the Innovation Center on Friday evenings.','狼二夏是住在小窝附近的朋友，喜欢在图书馆学谱图理论，周五晚上常在创新中心给同学讲题。')}</p>
    </div>
    <nav aria-labelledby="works-title" class="work-index">
      <h3 id="works-title">${t('Coursework & research', '课程与作品索引')}</h3>
      <dl>${rooms.map(workGroup).join('')}</dl>
    </nav>

  </section>
</main>
<footer><span>© Chenxu Wang · wcx12</span><a data-read-link href="?view=read">${t('Illustrated tour','图文导览')}</a><a href="https://github.com/wcx12" rel="noopener" target="_blank">GitHub ${icon('external')}</a></footer>
${eveningDialog({lang,base,revision})}
<dialog id="panel" aria-labelledby="panel-title"><div class="panel-head"><div class="eyebrow">${icon('map')} ${title}</div><button type="button" id="close" aria-label="${t('Close','关闭')}">${icon('close')}</button></div><div id="panel-body"></div></dialog>
<dialog id="hero-dialog" aria-labelledby="hero-title">
  <header><div><span class="eyebrow">${t('University Island · Protagonist','大学岛 · 主角')}</span><h2 id="hero-title">${t('Chenxu Wang','王晨旭')}</h2></div>
    <button type="button" data-hero-art aria-pressed="false" data-art="${t('2D design','2D 设定')}" data-model="${t('Back to model','返回模型')}">${t('2D design','2D 设定')}</button>
    <button type="button" data-hero-close aria-label="${t('Return to the island','返回大学岛')}">${icon('close')}</button></header>
  <div class="hero-stage" data-hero-stage role="group" aria-label="${t('Character view. Drag to rotate. Scroll or pinch to zoom. Arrow keys rotate, plus and minus zoom.','主角模型。拖动旋转，滚轮或双指缩放。也可以用方向键旋转，加减号缩放。')}" aria-keyshortcuts="ArrowLeft ArrowRight ArrowUp ArrowDown + -"><img data-hero-still data-portrait-src="${base}assets/harbor/hero-portrait.webp${revision}" data-src="${base}assets/harbor/hero-preview.webp${revision}" alt="${t('Chenxu in a navy and cream varsity jacket, carrying a brown leather satchel','身穿藏蓝米白棒球夹克、斜挎棕色书包的晨旭')}"></div>
  <img class="hero-sheet" data-hero-sheet data-src="${base}assets/harbor/hero-sheet.png${revision}" hidden alt="${t('Chenxu’s design sheet with a walking pose, back view and portrait.','晨旭的步行姿势、背面和面部设定稿。')}">
  <div class="hero-controls" data-hero-controls>
    <div class="hero-clips" role="group" aria-label="${t('Try an action','动作预览')}">
      ${[['idle',t('Stand','站立')],['walk',t('Walk','走路')],['run',t('Run','跑步')],['wave',t('Wave','挥手')],['watch',t('Watch','看表')],['stretch',t('Stretch','伸懒腰')]].map(([name,label])=>`<button type="button" data-clip="${name}" aria-pressed="${name==='walk'}">${label}</button>`).join('')}
    </div>
    <div class="hero-modes" role="group" aria-label="${t('Travel mode','出行方式')}">${[...travelModes].reverse().map(([id,label,shape])=>`<button type="button" data-hero-mode="${id}" aria-pressed="${id==='walk'}"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round">${shape}</svg>${label}</button>`).join('')}</div>
    <div class="hero-orbit"><button type="button" data-hero-play data-play="${t('Play','播放动作')}" data-pause="${t('Pause','暂停动作')}">${t('Play','播放动作')}</button><button type="button" data-hero-turn="-1" aria-label="${t('Rotate left','向左旋转')}">↶</button><button type="button" data-hero-turn="1" aria-label="${t('Rotate right','向右旋转')}">↷</button><button type="button" data-hero-detail data-wide="${t('Full view','全景')}" data-close="${t('Close-up','特写')}">${t('Close-up','特写')}</button><button type="button" data-hero-reset>${t('Reset','复位')}</button></div>
    <a href="#follow-campus" class="hero-walk-link">${t('Try on campus','去岛上体验')} <span aria-hidden="true">↗</span></a>
  </div>
</dialog>
<dialog id="wolf-encounter" data-turntable="${base}assets/harbor/wolf-turntable.webp${revision}" aria-labelledby="wolf-dialogue-title"><div class="panel-head"><div class="eyebrow">${t('Island residents','岛上人物')}</div><button type="button" data-wolf-close aria-label="${t('Close','关闭')}">${icon('close')}</button></div><div data-wolf-content></div><div class="wolf-travel"><button type="button" class="wolf-stop-link" data-wolf-drive hidden></button><a class="wolf-stop-link" data-wolf-bumper href="#bumper-ride" hidden>${t('Play mode · cartoon bounces','玩笑模式 · 碰碰车弹跳')}</a></div></dialog>
<dialog id="sun-dialog" aria-labelledby="sun-title">
  <div class="panel-head"><div class="eyebrow">${t('Island residents','岛上人物')}</div><button type="button" data-sun-close aria-label="${t('Close','关闭')}">${icon('close')}</button></div>
  <div class="sun-dialog-inner">
    <header class="sun-profile">
      <a class="sun-art" href="${base}assets/harbor/sun123zxy.webp${revision}" target="_blank" rel="noopener noreferrer" aria-label="${t('Open the full island portrait of sun123zxy','查看 sun123zxy 的大学岛原创角色大图')}"><img data-sun-portrait data-src="${base}assets/harbor/sun123zxy.webp${revision}" alt="${t('Original island portrait of sun123zxy','sun123zxy 的大学岛原创角色画像')}" width="125" height="125" loading="lazy"></a>
      <div class="sun-identity"><h2 id="sun-title">sun123zxy</h2><p class="sun-name">${t('Xingyu Zhong · BIT mathematics graduate','钟星宇 · 北理工数学本科')}</p><p class="sun-bio">${t('Studies Mahjong with combinatorics and formalizes the proofs in Lean 4.','用组合数学研究麻将听牌，也用 Lean 4 把证明写成可以检查的代码。')}</p>
        <div class="sun-links"><a data-sun-play href="#play-sun123zxy">${t('Visit the table','去九莲牌桌')}</a><a data-sun-lab href="#nine-gates-lab">${t('Try the eight hands','试试八种全听')}</a><a data-sun-github href="https://github.com/sun123zxy" target="_blank" rel="noopener noreferrer">GitHub ${icon('external')}</a></div>
      </div>
    </header>
    <div data-sun-chat></div>
    <footer class="sun-sources"><a href="https://arxiv.org/abs/2611.06944" target="_blank" rel="noopener noreferrer">${t('Read Beyond Nine Gates','读《Beyond Nine Gates》原论文')} ↗</a><a href="https://sun123zxy.github.io/ninegates-viz/" target="_blank" rel="noopener noreferrer">${t('Authors’ interactive explorer','作者的交互演示')} ↗</a></footer>
  </div>
</dialog>
${elevenDialog({lang,base,revision})}
<script type="module" src="${base}assets/harbor/campus-boot.js${revision}" onerror="document.body.dataset.campusState='failed';document.body.dataset.campusRecovery='failed'"></script>
</body></html>`;
}
