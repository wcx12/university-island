import {icon} from '../home.mjs';
import {elevenMeetingPlaces} from './content.js';

export function elevenDirectoryCard({lang,base,revision}) {
  const zh=lang==='zh';
  return `<a class="resident-card eleven-directory-card" href="#eleven" aria-haspopup="dialog">
    <span class="resident-avatar"><img src="${base}assets/harbor/thumb-eleven.webp${revision}" alt="" loading="lazy"></span>
    <span><b>${zh?'十一号':'Eleven'}</b><small>${zh?'研究哈密顿动力系统的球友':'Basketball regular studying Hamiltonian dynamics'}</small></span><span class="resident-arrow" aria-hidden="true">↗</span>
  </a><p class="native-resident" id="eleven">${zh?'十一号和晨旭在学创中心认识，大二成了朋友。两人常在食堂碰面，一边吃烧烤，一边聊题。':'Eleven and Chenxu met at the Innovation Center and became friends in their second year. They often run into each other at the canteen and talk maths over skewers.'}</p>`;
}

export function elevenDialog({lang,base,revision}) {
  const zh=lang==='zh';
  const t=(cn,en)=>zh?cn:en;
  const portrait=`${base}assets/harbor/eleven-portrait.webp${revision}`;
  return `<dialog id="eleven-dialog" aria-labelledby="eleven-title">
    <div class="panel-head"><span class="eyebrow">${t('岛上人物','Island residents')}</span><button type="button" data-eleven-close aria-label="${t('关闭','Close')}">${icon('close')}</button></div>
    <header class="eleven-profile">
      <a class="eleven-portrait" href="${portrait}" target="_blank" rel="noopener noreferrer" aria-label="${t('查看十一号全身立绘','Open the full portrait of Eleven')}"><img data-eleven-full data-src="${portrait}" alt="${t('十一号戴着方框眼镜，穿白橙球衣，左臂夹着篮球','Eleven in square glasses and an orange-trimmed jersey, with a basketball under his arm')}" width="695" height="780" loading="lazy"></a>
      <div><h2 id="eleven-title">${t('十一号','Eleven')}</h2><p class="eleven-specialty">${t('数学专业 · 哈密顿动力系统','Mathematics · Hamiltonian dynamics')}</p>
        <p class="eleven-bio">${t('和晨旭在学创中心认识，大二成了朋友。两人最常在食堂碰见，晨旭把桌上的烤串挪一挪，他就端着餐盘坐下来。','He met Chenxu at the Innovation Center. They became friends in their second year. At the canteen, Chenxu slides his plate of skewers over to make room for Eleven’s tray.')}</p>
        <details class="eleven-news"><summary>${t('他最近在想什么？','What’s on his mind?')}</summary><p>${t('看到 AI 也开始碰自己学的纯数学问题，他和晨旭聊起了换个方向的事。下一步去哪儿，他还在想。','Seeing AI tackle problems from his own pure maths studies has got him talking to Chenxu about changing fields. He’s still figuring out where he’d go.')}</p></details>
      </div>
    </header>
    <p class="eleven-itinerary" data-eleven-itinerary hidden></p>
    <div class="eleven-tabs" role="tablist" aria-label="${t('和十一号一起','With Eleven')}">
      <button type="button" id="eleven-chat-tab" role="tab" data-eleven-view="chat" aria-controls="eleven-chat-panel" aria-selected="true">${t('聊天','Chat')}</button>
      <button type="button" id="eleven-pendulum-tab" role="tab" data-eleven-view="pendulum" aria-controls="eleven-pendulum-panel" aria-selected="false" tabindex="-1">${t('单摆手稿','Pendulum notebook')}</button>
    </div>
    <section id="eleven-chat-panel" class="eleven-panel" role="tabpanel" aria-labelledby="eleven-chat-tab" data-eleven-chat></section>
    <section id="eleven-pendulum-panel" class="eleven-panel" role="tabpanel" aria-labelledby="eleven-pendulum-tab" data-eleven-pendulum hidden></section>
    <nav class="eleven-travel" aria-label="${t('在地图上找十一号','Meet Eleven on the map')}" hidden>
      <span>${icon('map')}${t('去找他','Meet him')}</span>
      ${elevenMeetingPlaces.map(place=>`<a data-eleven-travel="${place.id}" href="#meet-eleven-${place.id}">${place[lang]}</a>`).join('')}
    </nav>
  </dialog>`;
}
