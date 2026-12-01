import { createExhibit as researchExhibit } from '../exhibits.js';
import { profileEditions } from './content.js';
import { lakeObservation } from './lake-observation.js';
import { createDiscussionTable } from './discussion-table.js';
import { createDining } from './dining.js';
import { hasStamp, hasUnsavedStamps, stampPrefix } from './dining-state.js';

const paper = '#f6ecd1';
const ink = '#233d36';
const orange = '#d35b36';

function element(tag, className, text) {
  const node = document.createElement(tag);
  node.className = className;
  if (text) node.textContent = text;
  return node;
}

function illustration(alt, paint) {
  const canvas = element('canvas', 'uni-print');
  canvas.width = 800;
  canvas.height = 300;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', alt);
  const ctx = canvas.getContext('2d');
  ctx.scale(2, 2);
  paint(ctx);
  return canvas;
}

function box(ctx, x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function dot(ctx, x, y, r, fill) {
  ctx.fillStyle = fill;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
}

function stroke(ctx, points, color, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineJoin = ctx.lineCap = 'round';
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.stroke();
}

function polygon(ctx, points, color) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y));
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function words(ctx, text, x, y, size, color = ink, weight = 700, font = 'sans-serif') {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(text, x, y);
}

function exhibit(title) {
  const section = element('section', 'exhibit uni-exhibit');
  section.append(element('h3', 'ex-title', title));
  return section;
}

function options(labels, change, initial=0) {
  const row = element('div', 'ex-choices uni-choices');
  const buttons = labels.map((label, i) => {
    const button = element('button', 'ex-option', label);
    button.type = 'button';
    button.setAttribute('aria-pressed', String(i === initial));
    button.onclick = () => {
      buttons.forEach((item, index) => item.setAttribute('aria-pressed', String(index === i)));
      change(i);
    };
    return button;
  });
  row.append(...buttons);
  return row;
}

function note(text = '') {
  const node = element('p', 'ex-caption uni-caption', text);
  node.setAttribute('aria-live', 'polite');
  return node;
}

function homeKey(t) {
  const section = element('details', 'uni-key');
  section.append(element('summary', '', t('My house key', '自己的那把钥匙')));
  const alt = t('A brass key on a green tag marked Off campus.', '一把黄铜色钥匙，绿钥匙牌上写着“校外”。');
  section.append(illustration(alt, ctx => {
    box(ctx, 0, 0, 400, 150, '#d9e6de');
    for (let i = -160; i < 460; i += 18) stroke(ctx, [[i,150],[i+150,0]], '#c9dcd1', .7);
    ctx.save();
    ctx.translate(129, 85);
    ctx.rotate(-.20);
    polygon(ctx, [[-53,-31],[44,-31],[61,0],[44,31],[-53,31]], '#5d8573');
    polygon(ctx, [[-55,-35],[42,-35],[59,-4],[42,27],[-55,27]], '#265549');
    stroke(ctx, [[-49,-28],[37,-28],[51,-4],[37,20],[-49,20],[-49,-28]], '#91b19c', 1);
    dot(ctx, 42, -4, 4, paper);
    words(ctx, t('HOME','校外'), -6, -7, 21, '#f4e9ca');
    ctx.restore();
    ctx.strokeStyle = '#9e7743';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(185, 62, 21, 14, -.4, 0, Math.PI * 2); ctx.stroke();
    ctx.save(); ctx.translate(204, 66); ctx.rotate(.32);
    stroke(ctx, [[12,0],[95,0]], '#a6793d', 13);
    stroke(ctx, [[57,0],[57,13]], '#a6793d', 8);
    stroke(ctx, [[74,0],[74,10]], '#a6793d', 8);
    stroke(ctx, [[87,0],[87,16]], '#a6793d', 8);
    dot(ctx, 0, 0, 18, '#a6793d'); dot(ctx, -1, -2, 16, '#e3b956');
    dot(ctx, -3, -2, 7, '#c5d8cc');
    stroke(ctx, [[18,-3],[93,-3]], '#edcf80', 4);
    ctx.restore();
  }));
  return section;
}

function houseTour(t) {
  const brochure='https://www.massbeverly.com/static/pdf/Hillside.pdf#page=';
  const views=[
    ['terrace',t('Pool terrace','泳池露台'),t('At blue hour the living room lights up beyond the pool and the teak daybeds.','蓝调时刻，从泳池和柚木日床望向亮灯的客厅。'),48],
    ['living',t('Formal living room','会客厅'),t('Brass pendants hang above the sofas, with the linear fireplace behind them.','折线铜灯下的沙发围坐区，背后是沿木格栅展开的壁炉。'),30],
    ['dining',t('Dining room','长桌餐厅'),t('Fourteen chairs surround a single veined stone table beside the pool terrace.','十四把餐椅沿一张带连续石纹的长桌排开，落地窗外就是泳池。'),24],
    ['suite',t('Owner’s suite','主卧层'),t('Morning light reaches the bed through the sheer curtains of the upper suite.','晨光透过二楼主卧的纱帘，落在床边。'),40],
    ['cinema',t('Screening room','私人影院'),t('The lower-level screening room with tiered seating.','影音层的私人放映室与分排座席。'),56],
    ['arrival',t('Arrival court','归家门廊'),t('The sheltered arrival court connects the island road to the courtyard entrance.','车道穿过落客雨棚，门内的石地通往树庭。')],
  ];
  const stations=['hillside-sundeck','hillside-living','hillside-dining','hillside-primary-suite','hillside-cinema','hillside-arrival'];
  const furniture={
    terrace:{station:'hillside-daybed',label:t('Walk to the daybed','到池边日床')},
    living:{station:'hillside-sofa',label:t('Walk to the sofa','到沙发旁')},
    suite:{station:'hillside-bed',label:t('Walk to the bedside','到主卧床边')},
  };
  const gallery=element('section','uni-home-gallery');
  gallery.setAttribute('aria-label',t('Hillside house tour','Hillside 住宅实景'));
  const figure=element('figure','');
  const photo=element('img','uni-home-photo');
  photo.width=960; photo.height=540;
  const caption=element('figcaption','');
  const description=element('span','');
  const enter=element('a','uni-archive-link',t('Stand here in first person','第一人称到这里'));
  enter.hidden=Boolean(document.querySelector('.stage.static-mode'));
  const seat=element('a','uni-archive-link');
  const curtains=element('button','uni-archive-link');
  curtains.type='button';
  const compare=element('a','uni-archive-link',t('Compare the designer’s book ↗','对照室内团队原画册 ↗'));
  compare.target='_blank'; compare.rel='noopener noreferrer';
  caption.append(description,curtains,enter,seat,compare); figure.append(photo,caption);
  function showPhoto(id,text) {
    photo.src=document.body.dataset.base+'assets/harbor/hillside-'+id+'.webp'+(document.body.dataset.assetRevision || '');
    photo.alt=text;description.textContent=text;
  }
  function select(i) {
    const [id,,text,page]=views[i];
    showPhoto(id,text);
    enter.href='#'+stations[i];
    curtains.hidden=id!=='suite';
    if(id==='suite') {
      let open=false;
      const toggleText=()=>open?t('See the curtains drawn','看合帘时的晨光'):t('See the curtains open','看拉开后的窗景');
      curtains.textContent=toggleText();
      curtains.onclick=()=>{
        open=!open;
        showPhoto(open?'suite-open':id,open?t('The same bedroom with the sheers drawn aside.','同一个机位，纱帘向两侧收起，窗外天光露出来。'):text);
        curtains.textContent=toggleText();
      };
    }
    compare.hidden=!page;
    if(page) compare.href=brochure+page;
    const spot=furniture[id];
    seat.hidden=enter.hidden || !spot;
    if(spot) {
      seat.textContent=spot.label;
      seat.href='#'+spot.station;
    }
  }
  const arrival=location.hash.slice(1);
  const selected=Math.max(0,views.findIndex(([id],i)=>stations[i]===arrival || furniture[id]?.station===arrival));
  const galleryButtons=options(views.map(v=>v[1]),select,selected);
  select(selected);
  const references=element('details','uni-key uni-home-sources');
  references.append(element('summary','',t('Drawings and scale','原作图纸与复刻尺度')));
  references.append(element('p','',t('SAOTA completed Hillside in Los Angeles in 2019. The main rooms and furnishings follow the scale on its floor plans. The island has its own covered arrival court and double-height entrance. Furniture dimensions and finishes were interpreted from project photographs.',
    '原作是 SAOTA 于 2019 年在洛杉矶建成的 Hillside。主要房间与家具按公开平面图的米制标尺定位。落客雨棚和挑空门厅为大学岛单独设计，定制家具尺寸与材料细节依据实景照片补全。')));
  for(const [label,url] of [
    [t('Architect’s project','建筑师项目页'),'https://www.saota.com/hillside/'],
    [t('Scaled main floor plan','带比例尺的主层平面图'),'https://www.archdaily.com/938650/hillside-house-saota/5eaa19afb357650484000066-hillside-house-saota-first-floor-plan'],
    [t('Henge interiors','Henge 家具实景'),'https://www.henge07.com/project/hillside/'],
  ]) {
    const link=element('a','uni-archive-link',label+' ↗');
    link.href=url; link.target='_blank'; link.rel='noopener noreferrer'; references.append(link);
  }
  gallery.append(galleryButtons,figure,references);
  return gallery;
}

function home(t, lang) {
  const archive = exhibit(t('My GitHub profiles', '书桌上的两版 GitHub 主页'));
  const page = element('article', 'uni-profile-page');
  page.setAttribute('aria-live', 'polite');
  const choices = profileEditions.map(edition => edition.date.slice(0,7).replace('-','.')+' · '+edition[lang].term);
  function open(index) {
    const edition = profileEditions[index];
    const info = edition[lang];
    const header = element('div', 'uni-profile-heading');
    const date = element('time', '', edition.date);
    date.dateTime = edition.date;
    header.append(element('span', '', 'wcx12 / README.md'),date);
    const excerpt = element('blockquote', '', edition.quote);
    excerpt.lang = 'en';
    excerpt.cite = edition.href;
    const original = element('a', 'uni-archive-link', t('Original profile ↗','查看当年的完整主页 ↗'));
    original.href = edition.href;
    original.target = '_blank';
    original.rel = 'noopener';
    page.replaceChildren(header,element('h4','',info.title),excerpt,element('p','',info.note),original);
  }
  open(0);
  archive.append(options(choices, open),page);
  const desk = element('div', 'uni-desk');
  desk.append(houseTour(t),archive,postcard(t),homeKey(t));
  return desk;
}

function discussion(t, lang) {
  const section = exhibit(t('Around the discussion table', '围着一张桌子'));
  section.append(illustration(t('An illustrated overhead view of a table with an open notebook and a graph, surrounded by chairs.', '讨论桌的俯视插画。椅子围着摊开的笔记本，纸上画着点和连线。'), ctx => {
    box(ctx, 0, 0, 400, 150, '#bad1bb');
    for (let x = 0; x < 400; x += 19) stroke(ctx, [[x,0],[x,150]], '#9ebda5', .65);
    for (let y = 0; y < 150; y += 19) stroke(ctx, [[0,y],[400,y]], '#9ebda5', .65);
    const chairs = [[103,37,-.7],[196,15,0],[291,36,.7],[274,123,2.5],[138,126,3.5]];
    for (const [x, y, angle] of chairs) {
      ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
      box(ctx,-13,-5,26,15,'#466763');
      box(ctx,-12,-9,24,6,'#304b43');
      ctx.restore();
    }
    ctx.fillStyle = '#a48d62'; ctx.beginPath(); ctx.ellipse(200,80,103,49,0,0,Math.PI*2); ctx.fill();
    ctx.fillStyle = '#d9b57f'; ctx.beginPath(); ctx.ellipse(200,75,103,49,0,0,Math.PI*2); ctx.fill();
    ctx.save(); ctx.translate(199,74); ctx.rotate(-.08);
    polygon(ctx,[[-48,-27],[-1,-23],[0,29],[-49,24]],'#f3e4c3');
    polygon(ctx,[[0,-23],[45,-29],[44,23],[0,29]],'#fbf4dc');
    const graph = [[-40,7],[-31,-13],[-14,-4],[-16,16]];
    stroke(ctx,[graph[0],graph[1],graph[2],graph[0],graph[3],graph[2]],'#3c7564',1.8);
    graph.forEach(([x,y])=>dot(ctx,x,y,2.4,ink));
    for(let y=-13;y<=14;y+=7) stroke(ctx,[[8,y],[34,y-4]],'#91a391',1.2);
    ctx.restore();
    stroke(ctx, [[247,53],[264,75]], orange,4);
    dot(ctx, 133,71,7, '#eee7c8'); dot(ctx,133,71,4.4,'#695d47');
  }));
  section.append(createDiscussionTable(lang));
  return section;
}

function stampIcon(ctx, fire, x, y, scale, color) {
  ctx.save(); ctx.translate(x,y); ctx.scale(scale,scale);
  if (fire) {
    polygon(ctx, [[-21,15],[-25,3],[-17,-13],[-14,-3],[-3,-20],[0,-33],[12,-17],[11,-6],[20,-13],[24,0],[20,14],[9,23],[-9,23]],color);
    polygon(ctx, [[-7,16],[-5,5],[2,-5],[4,6],[9,1],[12,10],[8,17],[0,20]],'#fae4af');
  } else {
    polygon(ctx,[[-27,0],[-18,-11],[-4,-15],[11,-12],[20,-5],[29,-15],[27,0],[30,13],[19,7],[7,14],[-8,14],[-21,8]],color);
    dot(ctx,-13,-3,3,'#fae4af');
    stroke(ctx,[[-24,23],[-16,25],[-8,22],[0,25],[9,22],[17,25],[24,23]],color,2);
  }
  ctx.restore();
}

const stampPlaces = [
  { id: 'grill', zh: '火炉火', en: 'Huo Lu Huo', color: '#a8462b' },
  { id: 'fish', zh: '麻辣渔夫', en: 'Mala Yufu', color: '#246362' },
];
function refreshPostcards(event) {
  if (event.key && !event.key.startsWith(stampPrefix)) return;
  const stampAdded = event.type === 'islanddiningchange' && event.detail.stampAdded;
  if (event.type === 'islanddiningchange' && !stampAdded) return;
  for (const card of document.querySelectorAll('.uni-postcard')) {
    card.dispatchEvent(new Event('postcardrefresh'));
    if (stampAdded && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      card.querySelector('.uni-art')?.animate?.([{transform:'scale(1)'},{transform:'scale(.98)'},{transform:'scale(1)'}], {duration:210});
    }
  }
}

function postcard(t) {
  const section = exhibit(t('My island postcard', '我的大学岛明信片'));
  section.classList.add('uni-postcard');
  const holder = element('div', 'uni-art');
  const status = note();
  function show() {
    const collected = stampPlaces.filter(venue => hasStamp(venue.id));
    const count = collected.length;
    const labels = stampPlaces.map(venue => t(venue.en,venue.zh)+' '+
      (collected.includes(venue) ? t('stamped','已盖章') : t('empty','待盖章')));
    section.dataset.stamps = collected.map(venue => venue.id).join(' ');
    holder.replaceChildren(illustration(labels.join(' · '), ctx => {
      box(ctx,0,0,400,150,'#e0d5b7');
      box(ctx,4,4,392,142,'#f7ecd2');
      for(let x=10;x<389;x+=20) polygon(ctx,[[x,6],[x+8,6],[x+2,10],[x-4,10]],
        Math.round((x-10)/20)%2 ? '#42786c':'#bd7355');
      stroke(ctx,[[30,47],[370,47]],'#ccbc99',.65);
      words(ctx,t('UNIVERSITY ISLAND','大学岛'),72,33,14,ink,700,'serif');
      words(ctx,t('POSTCARD','明信片'),344,33,11,'#6f715b',600);
      stampPlaces.forEach((venue,i) => {
        const stamped = collected.includes(venue);
        const cx = i ? 275 : 124;
        const color = stamped ? venue.color : '#8d8b74';
        ctx.save(); ctx.translate(cx,84); ctx.rotate(stamped ? (i ? .10 : -.13) : 0);
        ctx.setLineDash(stamped ? [] : [2.5,3.4]);
        ctx.strokeStyle=color; ctx.lineWidth=stamped ? 2.3 : 1;
        ctx.beginPath(); ctx.arc(0,0,28,0,Math.PI*2); ctx.stroke();
        if (stamped) {
          ctx.beginPath(); ctx.arc(0,0,24,0,Math.PI*2); ctx.lineWidth=.8; ctx.stroke();
          stampIcon(ctx,venue.id==='grill',0,0,.59,color);
        } else {
          words(ctx,t('OPEN','待盖'),0,2,9,color,500);
        }
        ctx.restore();
        words(ctx,t(venue.en,venue.zh),cx,130,13,stamped?color:ink,700,'serif');
      });
    }));
    const next = stampPlaces.find(venue => !collected.includes(venue));
    const message = count===2 ? t('Both restaurants have stamped your card.','两家餐馆的印章集齐了。') :
      count===1 ? t('One stamp collected. Your next stamp is at '+next.en+'.','已经盖了一枚章，还差'+next.zh+'的一枚。') :
      t('Eat at each restaurant to collect its stamp. You can see the same postcard at home.',
        '在两家餐馆各吃一顿，就能各收一枚章。回到小窝也能翻看这张明信片。');
    status.textContent = message + (hasUnsavedStamps() ? t(' Stamps are available for this visit only.',' 当前浏览器仅能在本次游玩中保留印章。') : '');
  }
  section.addEventListener('postcardrefresh',show);
  window.addEventListener('storage',refreshPostcards);
  window.addEventListener('islanddiningchange',refreshPostcards);
  show();
  section.append(holder);
  section.append(status);
  return section;
}

function library(t) {
  const section = exhibit(t('Which paper would you read next?', '读完一篇，接下来读什么？'));
  const visual = element('div','uni-art');
  const status = note();
  const topics = [t('Graph methods','图模型'),t('Matrix factorization','矩阵分解')];
  function show(index) {
    const topic = topics[index];
    const alt = t('Reading cards matched by topic, an illustration of recommendation.', '按主题关联的两张阅读卡片，示意论文推荐问题。');
    visual.replaceChildren(illustration(alt, ctx => {
      box(ctx,0,0,400,150,'#e5d9bb');
      for (const [x, width] of [[18,150],[231,150]]) {
        box(ctx,x+3,28,width,100,'#c3b99e'); box(ctx,x,24,width,100,'#fcf2d5');
        box(ctx,x,24,width,5,x===18?'#4e7968':'#b6583a');
        for(let y=47;y<106;y+=15) stroke(ctx,[[x+10,y],[x+width-10,y]],'#d5cdb0',.8);
        dot(ctx,x+width/2,114,3,'#b8ad91');
      }
      words(ctx,t('Currently reading','正在读'),93,48,10,'#687a63');
      words(ctx,t('Next paper','下一篇'),306,48,10,'#986844');
      words(ctx,topic,93,78,index===1?13:15);
      words(ctx,index===0?t('Graph embeddings','图嵌入'):t('Latent factors','隐因子模型'),306,78,14);
      stroke(ctx,[[177,73],[215,73],[208,66]],orange,2);
      stroke(ctx,[[209,80],[215,73]],orange,2);
    }));
    status.textContent = index===0
      ? t('In this example, graph embeddings continue the graph-methods thread.','这个例子按主题接续阅读，把图模型连到图嵌入。')
      : t('In this example, latent-factor models continue the matrix-factorization thread.','换一个主题，矩阵分解就连到了隐因子模型。这是为地图画的推荐示意。');
  }
  show(0);
  section.append(visual,options(topics,show),status);
  return section;
}

function graphWalk(t) {
  const section = exhibit(t('Draw every edge once', '一笔走完每一条边'));
  const picture = element('div','uni-art');
  const choices = element('div','ex-choices uni-choices');
  const status = note();
  const undo = element('button','ex-option',t('Step back','退一步'));
  undo.type = 'button';
  const nodes = {A:[83,103],B:[206,110],C:[231,39],D:[118,31]};
  const edges = ['AB','BC','CD','AD','AC'];
  const edgeKey = (a,b) => [a,b].sort().join('');
  const path = ['A'];
  const buttons = Object.keys(nodes).map(label => {
    const button = element('button','ex-option',label);
    button.type='button';
    button.setAttribute('aria-label',t('Walk to '+label,'走到 '+label));
    button.onclick = () => { path.push(label); show(); };
    return button;
  });
  undo.onclick = () => { path.pop(); show(); };
  choices.append(...buttons,undo);
  function show() {
    const current = path.at(-1);
    const used = path.slice(1).map((p,i) => edgeKey(path[i],p));
    const live = buttons.filter(button => {
      const edge = edgeKey(current,button.textContent);
      button.disabled = !edges.includes(edge) || used.includes(edge);
      return !button.disabled;
    });
    undo.disabled = path.length === 1;
    picture.replaceChildren(illustration(t('A graph with edges AB, BC, CD, DA and AC. Your walk: ','图有 AB、BC、CD、DA、AC 五条边。已走过：')+path.join(' → '),ctx => {
      box(ctx,0,0,400,150,'#f4ecd3');
      for(let x=8;x<400;x+=14) for(let y=8;y<150;y+=14) dot(ctx,x,y,.7,'#d6ceb4');
      for(const edge of edges) stroke(ctx,edge.split('').map(p=>nodes[p]),used.includes(edge)?orange:'#79978a',used.includes(edge)?5:2.5);
      for(const [label,[x,y]] of Object.entries(nodes)) {
        dot(ctx,x,y,14,label===current?orange:'#315b4e');
        words(ctx,label,x,y+.5,15,'#fff5d9',700,'monospace');
      }
      words(ctx,used.length+' / 5',328,73,21,ink,700,'monospace');
    }));
    const route = path.join(' → ');
    if (used.length === edges.length) status.textContent=t('Every edge exactly once. ','五条边各走过一次。')+route;
    else if (!live.length) status.textContent=t('No unused edge leads on. Take a step back. ','这里没有还没走过的边了。可以退一步。')+route;
    else status.textContent=path.length===1?t('Start at A. Choose a neighboring letter and use each edge only once.','从 A 出发，选一个相邻的点。试试每条边只走一次。'):t('Your walk so far: ','已经走过：')+route;
  }
  show(); section.append(picture,choices,status); return section;
}

function moons(t) {
  const section = exhibit(t('One point cloud, two partitions', '同一对月牙，两种分法'));
  const picture = element('div','uni-art');
  const status = note();
  // Two idealized arcs. The centroid partition is computed on these same samples.
  const points = [];
  for(let i=0;i<25;i++){
    const a=Math.PI*i/24;
    for(let ring=0;ring<2;ring++){
      const jitter=Math.sin(13*i+ring)*.025;
      points.push([Math.cos(a)+jitter,Math.sin(a)+jitter,0]);
      points.push([1-Math.cos(a)+jitter,.48-Math.sin(a)+jitter,1]);
    }
  }
  let centers=[[-.55,.6],[1.55,-.1]];
  let groups=[];
  for(let pass=0;pass<30;pass++){
    groups=points.map(([x,y])=> Math.hypot(x-centers[0][0],y-centers[0][1])<=Math.hypot(x-centers[1][0],y-centers[1][1])?0:1);
    centers=centers.map((_,g)=>{
      const members=points.filter((p,i)=>groups[i]===g);
      return [0,1].map(dim=>members.reduce((sum,p)=>sum+p[dim],0)/members.length);
    });
  }
  function show(index) {
    const text=index===0?t('Neighboring points on one arc can lie on opposite sides of the centroid boundary.','K-means 按离哪个质心更近给点着色，一弯月牙可能落进两组。'):t('Here the colors follow the connected arcs. The coursework linked below contains the measured results.','按点之间的连接来读，每弯月牙各成一组。下方的原报告保留了当时的实验结果。');
    picture.replaceChildren(illustration(text, ctx=>{
      box(ctx,0,0,400,150,'#e3eada');
      for(let x=25;x<400;x+=24) stroke(ctx,[[x,15],[x,135]],'#d2ddce',.6);
      for(let y=18;y<140;y+=24) stroke(ctx,[[23,y],[377,y]],'#d2ddce',.6);
      points.forEach(([x,y,g],i)=>{
        const px=151+x*91, py=91-y*64;
        dot(ctx,px,py,3.4,(index?g:groups[i])===0?'#24695d':'#bd5737');
      });
      if(index===0) for(const [x,y] of centers){
        const px=151+x*91,py=91-y*64;
        stroke(ctx,[[px-3.5,py-3.5],[px+3.5,py+3.5]],ink,1.7);
        stroke(ctx,[[px-3.5,py+3.5],[px+3.5,py-3.5]],ink,1.7);
      }
    }));
    status.textContent=text;
  }
  show(0);
  section.append(picture,options([t('K-means centroids','K-means 质心'),t('Connected arcs','月牙的连接')],show),status);
  return section;
}

export function createExhibit(id,lang) {
  if (['fusion','vpr','medical'].includes(id)) return researchExhibit(id,lang);
  const t=(en,zh)=>lang==='zh'?zh:en;
  if (id === 'north-lake') return lakeObservation(lang);
  if (id === 'grill' || id === 'fish') {
    const card = postcard(t);
    const meal = createDining(id, t);
    const table = document.createDocumentFragment();
    table.append(meal, card);
    return table;
  }
  const make={home,center:discussion,combinatorics:graphWalk,spectral:moons,library}[id];
  return make ? make(t,lang) : document.createDocumentFragment();
}
