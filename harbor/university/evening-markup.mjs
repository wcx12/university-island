import {icon} from '../home.mjs';

const eveningSymbol = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 15h18M5 19h14M7 15a5 5 0 0 1 10 0M12 3v3M4.3 6.8l2.2 2.1m13.2-2.1-2.2 2.1"/></svg>';
const bookSymbol = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="M5 3.5h13a1 1 0 0 1 1 1V21H6a2.5 2.5 0 0 1-2.5-2.5V5A1.5 1.5 0 0 1 5 3.5Zm-1.5 15A2.5 2.5 0 0 1 6 16h13M8 4v12"/></svg>';

export function eveningStart(t) {
  return `<a class="evening-start" data-evening-start href="#after-class">${eveningSymbol}<span>${t('After class','下课以后')}</span><small data-story-caption>${t('Sketch to keepsake · saved','带草稿回家 · 自动存档')}</small></a>`;
}

export function eveningPocketButton(t) {
  return `<button type="button" class="evening-pocket" data-evening-open aria-haspopup="dialog" aria-label="${t('Open the evening journal','翻开放学手记')}" title="${t('Evening journal','放学手记')}">${bookSymbol}<span>${t('Journal','手记')}</span></button>`;
}

export const eveningDestinations = [
  {group:['教室和实验桌','Classrooms & study'], sites:[
    ['teaching','教学楼','Teaching building','拿张图论草稿','Pick up a graph sketch'],
    ['center','学创中心','Innovation Center','在黑板前接着想','Continue the discussion'],
    ['library','图书馆','Library','可选 · 为读者挑论文','Optional · recommend a paper'],
    ['garden','长椅四行诗','Four benches','坐在柳树下，给校园留一句','Leave a line beneath the willows'],
  ]},
  {group:['回家路上','Along the way'], sites:[
    ['gate','校门路口','Campus gate','选接下来走的路','Choose your next turn'],
    ['print','路边打印铺','Print kiosk','带走一张纸','Take a printout'],
    ['canteen','学校食堂','Canteen','打饭，找个位子','Choose a meal and a seat'],
    ['north-lake','北湖长椅','North Lake bench','在湖边歇一会儿','Rest by the water'],
    ['grill','火炉火','Huo Lu Huo','排队吃烤肉','Get in line for barbecue'],
    ['fish','麻辣渔夫','Mala Yufu','点一桌鱼','Stop for fish'],
  ]},
  {group:['找个朋友','Meet a friend'], sites:[
    ['oranges','一袋橘子','A bag of oranges','给同学捎两个橘子','Take two oranges to friends'],
    ['wolf','狼二夏','Lang Erxia','沿小路结伴走','Take a walk together'],
    ['sun','sun123zxy','sun123zxy','学创中心 · 牌桌','Innovation Center · Nine Gates'],
    ['eleven','十一号','Eleven','到篮球半场击掌','High five at the court'],
  ]},
  {group:['校外的小窝','Back at home'], sites:[
    ['home','回到小窝','Turn in for the evening','开门、开灯，坐到桌前','Open the door, turn on the lamp and sit down'],
    ['graduation','毕业行李','Packing up','选一件想带走的东西','Pick a keepsake to take with you'],
  ]},
];

export const eveningItems = {
  sketch:['图论草稿','Graph sketch'], annotated:['带批注的草稿','Annotated sketch'],
  routeSlip:['放学路条','Route slip'],graphCopy:['草稿复印件','Sketch copy'],
  wolf:['狼二夏的散步留言','Lang Erxia’s walking note'],sun:['sun123zxy 的牌桌签名','Signed tile from sun123zxy'],eleven:['十一号的合影','Snapshot with Eleven'],
  ticket:['纸票','Paper slip'], leaf:['湖边的落叶','Leaf from the lake'], key:['小窝的钥匙','House key'],
};

export function eveningDialog({lang,base,revision}) {
  const zh=lang==='zh', t=(cn,en)=>zh?cn:en;
  const button=(id,cn,en,cnHint,enHint)=>`<button type="button" class="evening-destination" data-evening-dest="${id}">
    <span><b>${t(cn,en)}</b><small data-route-hint>${t(cnHint,enHint)}</small></span><span aria-hidden="true" class="evening-route-arrow">↗</span></button>`;
  const groups=eveningDestinations.map(({group,sites},i)=>`<details class="evening-group"${i===0?' open':''}><summary>${t(...group)}<span aria-hidden="true">+</span></summary><div>${sites.map(site=>button(...site)).join('')}</div></details>`).join('');
  return `<dialog id="evening-dialog" aria-labelledby="evening-title">
    <header class="evening-cover">
      <img src="${base}assets/harbor/north-lake.webp${revision}" loading="lazy" alt="" width="1404" height="738">
      <div><h2 id="evening-title">${t('放学手记','After-class journal')}</h2>
        <p>${t('今晚的路线、留下的物件，以及毕业时带走的一件。','Tonight’s route, the desk collection and one graduation keepsake.')}</p></div>
      <button type="button" data-evening-close aria-label="${t('合上手记','Close journal')}">${icon('close')}</button>
    </header>
    <div class="save-warning" role="status" hidden data-save-warning></div>
    <nav class="evening-tabs" role="tablist" aria-label="${t('翻页','Journal pages')}">
      <button type="button" role="tab" id="evening-route-tab" aria-controls="evening-route-page" aria-selected="true" data-evening-tab="route">${t('今晚去哪儿','Where to go')}</button>
      <button type="button" role="tab" id="evening-shelf-tab" aria-controls="evening-shelf-page" tabindex="-1" aria-selected="false" data-evening-tab="shelf">${t('物件与手记','Keepsakes & notes')}</button>
      <button type="button" role="tab" id="evening-album-tab" aria-controls="evening-album-page" tabindex="-1" aria-selected="false" data-evening-tab="album">${t('离岛手册','Island book')}</button>
    </nav>
    <section id="evening-route-page" role="tabpanel" aria-labelledby="evening-route-tab">
      <p class="journal-progress" data-progress></p>
      <div data-evening-picker>
        <div class="evening-lede"><p data-evening-route-hint></p><button type="button" class="evening-ink" data-evening-begin>${t('从教学楼出发','Start from class')} ↗</button></div>
        <section class="book-walks"><h3>${t('今天想怎么逛？','Choose a walk')}</h3><div data-interest-buttons></div><p data-interest-stops></p></section>
        <button type="button" class="post-invite" data-post-open aria-haspopup="dialog"><strong>${t('留一张给我','Save me a print')}</strong><span data-post-progress></span><span aria-hidden="true">↗</span></button>
        <div class="evening-groups">${groups}</div>
      </div>
      <div data-evening-text hidden>
        <button type="button" class="evening-back" data-evening-back>← ${t('重选地点','Choose a different spot')}</button>
        <div data-evening-walk tabindex="-1"></div>
      </div>
    </section>
    <section id="evening-shelf-page" role="tabpanel" aria-labelledby="evening-shelf-tab" hidden>
      <div data-farewell hidden></div>
      <details class="evening-group last-roll" data-last-roll>
        <summary tabindex="0">${t('给毕业留三帧','Three frames for graduation')}<span aria-hidden="true">+</span></summary>
        <div data-roll-editor></div>
      </details>
      <div data-post-keepsake hidden></div>
      <div data-chalk-pages hidden></div>
      <div data-orange-book hidden tabindex="-1"></div>
      <section data-garden-book hidden tabindex="-1"></section>
      <details class="evening-group hy-receiver" data-hy-details>
        <summary>${t('从黄花园寄来的明信片','Postcard from Huanghuayuan')}<span aria-hidden="true">+</span></summary>
        <div data-hy-receiver></div>
      </details>
      <p class="evening-note-hint">${t('本浏览器保留手记、照片和印章。订单只在此标签页保留，聊天刷新后重开。','This browser keeps notes, photos and stamps. Orders last in this tab. Chats reset on reload.')}</p>
      <h3>${t('桌上留下的东西','Left on the desk')}</h3><p data-evening-empty></p><ul class="evening-shelf" data-evening-shelf></ul>
      <p><a tabindex="0" href="#campus-archive">${t('去书房翻两版旧主页','Visit the two archived profiles in the study')} ↗</a></p>
      <p><a tabindex="0" href="#chalk-circle">${t('去学创中心和同桌接力，拓一张黑板画','Pass the chalk at the Innovation Center and keep a rubbing')} ↗</a></p>
      <h3>${t('我的校园片段','My own campus memories')}</h3>
      <p class="evening-note-hint">${t('写一小段自己的回忆，保存在这个浏览器。','Jot down a memory of your own in this browser.')}</p>
      <form class="evening-note-form" data-evening-form>
        <label for="evening-note-topic">${t('想记下','A memory of')}</label>
        <select id="evening-note-topic" data-evening-note-key>
          <option value="turn">${t('回家路上的一个转弯','A turn on the way home')}</option>
          <option value="meal">${t('食堂里常点的一顿饭','A usual canteen meal')}</option>
          <option value="object">${t('房间里常用的一件物品','Something I used at home')}</option>
          <option value="graduation">${t('毕业那天带走了什么','Something I took at graduation')}</option>
        </select>
        <label class="sr" for="evening-note">${t('我的回忆','My memory')}</label>
        <textarea id="evening-note" data-evening-note maxlength="180" rows="3"></textarea>
        <fieldset class="evening-note-conflict" data-note-conflict hidden>
          <legend>${t('其他页面保存的版本','Version saved in another tab')}</legend>
          <p data-note-other></p>
          <div><button type="button" data-note-use-other>${t('采用这个版本','Use this version')}</button><button type="button" data-note-use-mine>${t('用我的草稿替换','Replace with my draft')}</button></div>
        </fieldset>
        <div><button type="submit" class="evening-ink" data-evening-save disabled>${t('记下','Save note')}</button><button type="button" data-evening-copy hidden>${t('复制草稿','Copy draft')}</button><span role="status" data-evening-saved></span></div>
      </form>
    </section>
    <section id="evening-album-page" role="tabpanel" aria-labelledby="evening-album-tab" hidden>
      <h3>${t('选进这一册','Choose your pages')}</h3><div data-book-entries></div>
      <div data-book-pages></div><button type="button" class="evening-ink" data-book-export>${t('下载我的手册','Download my book')}</button>
    </section>
  </dialog>`;
}
