import {profileEditions,firstYearMemory,stops} from './content.js';
import {sampleReaders,samplePapers} from './recommendation-study.js';
import {entryIds} from './memory-book-data.js';
import {capturedFrame,hasLakePhoto} from './lake-observation.js';
import {hasStamp} from './dining-state.js';
import {chimeRecording} from './lake-chime.js';

export function createMemoryBook({host,lang,evening}) {
  const t=(cn,en)=>lang==='zh'?cn:en, doc=host.ownerDocument;
  const el=(tag,text)=>{const n=doc.createElement(tag);if(text)n.textContent=text;return n;};
  const controls=host.querySelector('[data-book-entries]'), pages=host.querySelector('[data-book-pages]'),save=host.querySelector('[data-book-export]');
  const lakeNames={ducks:t('鸭群','Ducks'),fish:t('游鱼','Koi'),alpaca:t('羊驼','Alpaca')};
  const titles={
    study:t('大一 · 自习的那一页','First year · at the desk'),graph:t('组合数学 · 四个点','Combinatorics · four vertices'),
    postcard:t('两家餐馆的明信片','One postcard, two restaurants'),bells:t('北湖 · 三声风铃','North Lake · three chimes'),
    'table-visit':t('学创中心 · 围观一手牌','At the center · watching a hand'),
  };
  for(const [id,name] of Object.entries(lakeNames)) titles['lake-'+id]=t('北湖 · ','North Lake · ')+name;
  for(const p of profileEditions) titles['profile-'+p.date]=p.date+' · '+p[lang].term;
  for(const r of sampleReaders) titles['lab-'+r.id]=t('推荐实验 · ','Reading desk · ')+r.name[lang==='zh'?1:0];
  const paperName=id=>samplePapers.find(p=>p.id===id)?.title[lang==='zh'?1:0];
  function available(state) {
    return entryIds.filter(id=>state.album.found.includes(id) ||
      (id.startsWith('lake-') && hasLakePhoto(id.slice(5))) ||
      (id==='postcard' && (hasStamp('grill')||hasStamp('fish'))));
  }
  function pageFor(id,state) {
    const a=el('article');a.className='island-memory-page';a.append(el('h4',titles[id]));
    const add=s=>a.append(el('p',s));
    if(id==='study') add(firstYearMemory[lang]);
    if(id==='graph') add(t('A、B、C 构成三角形，D 只和 C 相连。要把四个点各走一遍，你会从哪里起步？','A, B and C form a triangle. Only C touches D. Where would you start to visit every vertex once?'));
    if(id==='graph' && state.album.graphPath) add(t('我在学创中心画的路线：','My chalk route at the center: ')+state.album.graphPath.split('').join(' → '));
    if(id==='table-visit') add(t('这一局，我和狼二夏一起看 sun123zxy 摆了牌。','On this visit I watched sun123zxy lay out tiles with Lang Erxia.'));
    if(id==='bells') {const sound=el('audio');sound.controls=true;sound.preload='none';sound.src=chimeRecording();a.append(sound);}
    if(id==='postcard') for(const [key,name] of [['grill',t('火炉火','Huo Lu Huo')],['fish',t('麻辣渔夫','Mala Yufu')]]) {
      const stamp=el('span',name+' · '+(hasStamp(key)?t('已盖章','Stamped'):t('待盖章','Unstamped')));
      stamp.className=hasStamp(key)?'book-stamp stamped':'book-stamp';a.append(stamp);
    }
    if(id.startsWith('lake-')) {
      const src=capturedFrame(id.slice(5));
      if(src){const img=el('img');img.src=src;img.alt=titles[id];a.append(img);}
      else add(t('已记录这次观察。','This sighting was recorded.'));
    }
    const archive=profileEditions.find(p=>'profile-'+p.date===id);
    if(archive){add(archive[lang].title);add(archive[lang].note);const link=el('a',t('当时的主页 ↗','Original profile ↗'));link.href=archive.href;link.target='_blank';link.rel='noopener noreferrer';a.append(link);}
    const record=id.startsWith('lab-')&&state.album.experiments[id.slice(4)];
    if(record){
      const lists=el('div');lists.className='book-rankings';
      for(const [key,title] of [['topic',t('按主题','By subject')],['interest',t('按读者兴趣','By interest')]]) {
        const column=el('div'),ol=el('ol');column.append(el('strong',title),ol);
        for(const row of record[key]) ol.append(el('li',paperName(row.id)+' · '+row.score));
        lists.append(column);
      }
      a.append(lists);add(t('我递给读者的论文：','My pick for this reader: ')+paperName(record.paper));
      add(stops.find(s=>s.id==='library')[lang].intro);
    }
    return a;
  }
  let signature='',frames=[];
  function render(){
    const state=evening.get(),ids=available(state), chosen=state.album.selected;
    const key=JSON.stringify([ids,chosen,state.album.experiments,state.album.graphPath,hasStamp('grill'),hasStamp('fish')]);
    const nextFrames=Object.keys(lakeNames).map(capturedFrame);
    if(signature===key && nextFrames.every((frame,i)=>frame===frames[i])) return;
    signature=key;frames=nextFrames;
    const focused=doc.activeElement?.dataset?.bookItem;
    controls.replaceChildren();pages.replaceChildren();
    for(const id of ids) {
      const button=el('button',(chosen.includes(id)?'✓ ':'＋ ')+titles[id]);
      button.type='button';button.dataset.bookItem=id;button.setAttribute('aria-pressed',String(chosen.includes(id)));
      button.onclick=()=>evening.remember(id,evening.get().album.selected.includes(id)?'remove':'keep');
      controls.append(button);if(focused===id) button.focus({preventScroll:true});
    }
    if(!ids.length) controls.append(el('p',t('在图书馆收好一次实验、在北湖拍张照片，或去教学楼翻开自习页，回来就能选入手册。','File a library experiment, photograph North Lake or open the study page in class. Your finds will appear here.')));
    for(const id of chosen) pages.append(pageFor(id,state));
    if(ids.length && !chosen.length) pages.append(el('p',t('点选上面的一件东西，作为你的第一页。','Pick one of your finds to start the book.')));
    save.disabled=!chosen.length;
  }
  save.onclick=()=>{
    const copy=doc.implementation.createHTMLDocument(t('我的大学岛手册','My University Island book'));
    copy.documentElement.lang=lang;copy.body.append(copy.createElement('h1'));copy.body.firstChild.textContent=copy.title;
    const meta=copy.createElement('meta');meta.setAttribute('charset','utf-8');copy.head.prepend(meta);
    const viewport=copy.createElement('meta');viewport.name='viewport';viewport.content='width=device-width, initial-scale=1';copy.head.append(viewport);
    const css=copy.createElement('style');css.textContent='body{max-width:760px;margin:auto;padding:24px;color:#263e37;background:#f9f5e8;font:16px/1.7 system-ui}article{border-top:1px solid #aa9b7d;padding:1em 0;break-inside:avoid}h4{font-size:1.3em}img,audio{max-width:100%}.book-rankings{display:flex;flex-wrap:wrap;gap:2em}.book-stamp{padding:.4em;margin:.4em;display:inline-block;border:1px dashed}.stamped{color:#95503c;border:2px solid}';copy.head.append(css);
    for(const page of pages.children)copy.body.append(copy.importNode(page,true));
    const url=URL.createObjectURL(new Blob(['<!doctype html>',copy.documentElement.outerHTML],{type:'text/html;charset=utf-8'}));
    const link=el('a');link.href=url;link.download='university-island.html';link.click();setTimeout(()=>URL.revokeObjectURL(url),3000);
  };
  return {render};
}