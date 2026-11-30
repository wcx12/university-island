import { stops } from './content.js';
import { portfolioUrl } from './portfolio.js';

const icons = {
  arrow: '<path d="M5 12h14m-6-6 6 6-6 6"/>',
  external: '<path d="M6 18 18 6M7 6h11v11"/>',
  wheel: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="2.4"/><path d="m4 8 6 3m10-3-6 3m-2 3v7"/>',
  eye: '<path d="M2 12s3.7-6.2 10-6.2S22 12 22 12s-3.7 6.2-10 6.2S2 12 2 12Z"/><circle cx="12" cy="12" r="2.5"/>',
  flag: '<path d="M4 21V4m0 1c5-5 10 4 16-1v10c-6 5-11-4-16 1"/><path d="M9 4v10m6-9v10M4 10c5-5 10 4 16-1"/>',
  book: '<path d="M3 5c4-1 6 0 9 2 3-2 5-3 9-2v14c-4-1-6 0-9 2-3-2-5-3-9-2zM12 7v14"/>',
  close: '<path d="m6 6 12 12m0-12L6 18"/>',
  sound: '<path d="M4 9h4l4-4v14l-4-4H4zM16 8c2 2 2 6 0 8m3-11c4 4 4 10 0 14"/>',
  mute: '<path d="M4 9h4l4-4v14l-4-4H4zM16 9l5 6m0-6-5 6"/>',
  reset: '<path d="M4 10a8 8 0 1 1 1 7M4 4v6h6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3zM9 3v15m6-12v15"/>',
  expand: '<path d="M4 9V4h5m6 0h5v5m0 6v5h-5m-6 0H4v-5"/>',
  up: '<path d="m5 14 7-7 7 7"/>', down: '<path d="m5 10 7 7 7-7"/>',
  left: '<path d="m14 5-7 7 7 7"/>', right:'<path d="m10 5 7 7-7 7"/>',
};
export const icon = (name) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + icons[name] + '</svg>';

export function home(lang, { archive = false } = {}) {
  const cn = lang === 'zh';
  const t = (en, zh) => cn ? zh : en;
  const base = cn ? '../' : './';
  const localePage = archive ? 'archipelago.html' : 'index.html';
  const districts = [
    ['all', t('All stops', '全部站点')],
    ['field', t('Campus & vision', '校园与视觉研究')],
    ['retrieval', t('Retrieval', '检索与推荐')],
    ['studio', t('Learning tools', '教学工坊')],
  ];
  const title = t('Chenxu Wang’s Field Atlas', 'Chenxu Wang 的作品地图');
  const intro = t(
    'Follow the coast from my BIT coursework to research and teaching projects. Take a turn at a junction or open a landmark directly.',
    '沿海岸探索我在北理的课程作业、研究与教学作品。遇到岔路可以转弯，也可以直接点开地标。'
  );
  function controls(pair) {
    return pair.map(([control, glyph, text]) =>
      `<button aria-label="${text}" data-control="${control}">${icon(glyph)}</button>`).join('');
  }
  return `<!doctype html>
<html lang="${t('en','zh-CN')}"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#faf8ef">
<title>${title} · wcx12</title><meta name="description" content="${intro}">
<link rel="canonical" href="./${localePage}"><link rel="stylesheet" href="${base}assets/harbor/coast.css"><link rel="stylesheet" href="${base}assets/harbor/exhibits.css"><link rel="icon" href="${base}favicon.svg">
</head><body data-lang="${lang}" data-base="${base}">
<a class="skip" href="#destinations">${t('Skip to stop directory','直接选择站点')}</a>
<header class="mast"><a class="brand" href="${base}${cn?'zh/':''}index.html" aria-label="wcx12 · Field Atlas"><span class="flag-logo" aria-hidden="true"><i></i></span><b>wcx12</b><span class="brand-rule"></span><span class="wordmark">FIELD ATLAS</span></a>
<nav class="toplinks" aria-label="${t('Site navigation','网站导航')}">${archive ? `<a href="./index.html">${t('University Island','大学岛')}</a>` : ''}<a href="${portfolioUrl(cn ? 'zh/resume/' : 'resume/')}">${t('About me','关于我')}</a><a class="lang" href="${base}${cn?'':'zh/'}${localePage}" hreflang="${cn?'en':'zh-CN'}">${cn?'EN':'中文'}</a><a class="github" href="https://github.com/wcx12" target="_blank" rel="noopener">GitHub ${icon('external')}</a></nav></header>
<main>
<div class="intro">
  <div><h1>${t('Chenxu Wang’s <em>Field Atlas.</em>','Chenxu Wang <em>的作品地图</em>')}</h1><p>${intro}</p></div>
  <button id="drive" class="primary">${icon('wheel')} ${t('Take the wheel','开始驾驶')} ${icon('arrow')}</button>
</div>
<div class="atlas-sheet">
  <nav class="district-nav" aria-label="${t('Map districts','地图分区')}">
    ${districts.map(([id,label])=>`<button type="button" data-district="${id}" aria-pressed="${id==='all'}">${id==='all'?icon('map'):'<i aria-hidden="true"></i>'}<span>${label}</span></button>`).join('')}
  </nav>
  <section class="stage" aria-label="${t('Interactive portfolio map','互动作品地图')}">
    <div class="scene" id="scene" tabindex="0" role="region" aria-label="${t('Map canvas. Arrow keys to pan, plus and minus to zoom, Home for the whole map.','地图画布。方向键平移，加减键缩放，Home 键查看全图。')}"></div><div id="pins" class="pins"></div>
    <div class="map-tag"><span class="crosshair" aria-hidden="true"></span> ${t('Drag to explore','拖动探索')}</div>
    <div class="map-controls" role="group" aria-label="${t('Map view','地图视角')}">
      <button id="zoom-out" type="button" aria-label="${t('Zoom out','缩小地图')}" title="${t('Zoom out','缩小地图')}">−</button>
      <button id="zoom-in" type="button" aria-label="${t('Zoom in','放大地图')}" title="${t('Zoom in','放大地图')}">+</button>
      <button id="fit-world" type="button" title="${t('Fit the whole map','查看全图')}">${icon('expand')} ${t('Full map','全图')}</button>
    </div>
    <div class="scene-tools"><button id="audio" aria-pressed="false" aria-label="${t('Toggle engine sound','切换引擎音效')}" title="${t('Engine sound','引擎音效')}"><span class="off">${icon('mute')}</span><span class="on">${icon('sound')}</span></button><button id="reset" aria-label="${t('Reset car','小车回到起点')}" title="${t('Reset car','小车回到起点')}">${icon('reset')}</button></div>
    <div class="drive-hud" hidden><button id="overview">${icon('map')} ${t('Overview','返回全景')}</button><span id="speed">0 km/h</span></div>
    <canvas id="mini-map" width="164" height="88" aria-label="${t('Current car position on the map','车辆在地图上的位置')}"></canvas>
    <button id="enter-stop" class="interact" hidden></button>
    <div class="touch" hidden><div>${controls([['left','left',t('Turn left','左转')],['right','right',t('Turn right','右转')]])}</div><div>${controls([['back','down',t('Reverse','倒车')],['forward','up',t('Accelerate','前进')]])}</div></div>
    <div id="status" class="sr" role="status"></div>
  </section>
</div>
<section id="destinations" class="dock" aria-labelledby="dock-title">
<header><span class="route-line" aria-hidden="true"></span><h2 id="dock-title">${t('Stop directory','站点索引')}</h2><span class="dock-hint">${t('Choose a stop to see the work','选一站，看看作品和互动演示')}</span></header>
<div class="tickets">${stops.map(s=>{
  const info = s[lang];
  return `<button class="ticket d-${s.district}" data-stop="${s.id}" title="${info.name}"><span class="station-number">${s.number}</span><span class="ticket-info"><small>${info.short}</small><b>${info.name}</b><span class="artifact">${info.artifact}</span></span><span class="ticket-arrow">${icon('arrow')}</span></button>`;
}).join('')}</div></section></main>
<footer><span>© Chenxu Wang <i>/</i> wcx12</span><span class="key-help"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> ${t('or arrow keys to drive','或方向键驾驶')} <i>·</i> <kbd>E</kbd> ${t('visit a stop','参观站点')}</span><a href="${portfolioUrl(cn ? 'zh/research/' : 'research/')}">${t('Research index','研究索引')} ↗</a></footer>
<dialog id="panel" aria-labelledby="panel-title"><div class="panel-head"><div class="eyebrow"><span class="signal"></span> FIELD ATLAS</div><button id="close" aria-label="${t('Close','关闭')}">${icon('close')}</button></div><div id="panel-body"></div></dialog>
<noscript><style>.intro button,.tickets,.scene-tools,.map-tag,.map-controls,.dock-hint,.district-nav,.dock{display:none}</style><nav class="no-script" aria-label="${t('Work and sources','作品与来源')}">${stops.map(s=>`<a href="${portfolioUrl(s[lang].items[0].href)}">${s.number} · ${s[lang].name} ↗</a>`).join('')}</nav></noscript>
<script src="${base}assets/harbor/play.js" defer></script></body></html>`;
}
