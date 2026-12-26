import {createLocalDraft} from './local-draft.js';

// Four fixed-size line selectors only. No free text, mail, coordinates or
// author names enter persistence. Every page can be revisited independently.
export const gardenKey='university-island.garden-page.v1';
const blank=()=>({v:1,lines:'----'});
export function isPage(page){
  return !!page&&page.v===1&&Object.keys(page).length===2&&Object.hasOwn(page,'v')&&
    Object.hasOwn(page,'lines')&&typeof page.lines==='string'&&/^[01-]{4}$/.test(page.lines);
}
export function writeLine(page,index,choice){
  if(!isPage(page)||!Number.isInteger(index)||index<0||index>=4||
    (choice!==0&&choice!==1)||page.lines[index]===String(choice))return null;
  return {v:1,lines:page.lines.slice(0,index)+choice+page.lines.slice(index+1)};
}
export function createGardenPage(host=window){
  return createLocalDraft(host,{key:gardenKey,limit:56,blank,valid:isPage,move:writeLine});
}
export function written(page){return page.lines.replaceAll('-','').length;}
export function nextBench(page,index=-1){
  for(let n=1;n<=4;n++){
    const i=(index+n)%4;
    if(page.lines[i]==='-')return i;
  }
  return (index+1)%4;
}

const names=[
  ['图书馆东椅','Library east seat'],['跑道边','By the track'],
  ['学创西侧','West of the Center'],['东边的柳树','East willow'],
];
const lines=[
  [['借书条上，铅笔写着星期三。','Wednesday, pencilled on a lending slip.'],
   ['我把一片秋天夹进了书里。','I pressed a bit of autumn in a book.']],
  [['一声哨响，麻雀换了棵树。','One whistle. The sparrows change trees.'],
   ['跑道上，两个影子并了排。','Two shadows run abreast on the track.']],
  [['你在等号后面画了张长椅。','You drew a bench after the equals sign.'],
   ['一道题，讲过了三盏路灯。','One proof took us past three streetlights.']],
  [['铃响了。我还替你占着座。','The bell rings. I still save you a seat.'],
   ['书合上。我们绕远路回家。','Book shut, we take the long way home.']],
];
const replies=[
  [['日期旁边，有人补了句「那就周三见」。','Someone added “See you Wednesday” beside the date.'],
   ['叶脉压在纸上，细得像手心的纹路。','The veins left lines as fine as a palm print.']],
  [['最后一只迟了一拍，落在了这边。','The last bird hesitated and landed here.'],
   ['外圈的那一个，偷偷放慢了脚步。','The one on the outside quietly slowed down.']],
  [['铅笔印还在，旁边刚好能再添一个人。','The pencil mark leaves room for one more.'],
   ['第三盏下面，终于有人说了声「懂了」。','Under the third lamp came a quiet “I get it.”']],
  [['椅子那头微微一沉。有人放下了书包。','The seat dips as someone sets down a bag.'],
   ['走到岔路口，两个人都没提抄近道的事。','At the fork neither of us mentions the shortcut.']],
];
const weather={
  dawn:['露水沿着椅背，正好空出一个座。','A dry seat between beads of dew.'],
  day:['一小块树影，刚够遮住摊开的书。','Just enough shade for an open book.'],
  sunset:['斜阳把书页的边染成了杏色。','Low sun gilds the edges of the pages.'],
  blue:['暮色里，白纸比小路亮一点。','At dusk the paper outshines the path.'],
  night:['路灯下，柳叶在纸上写写停停。','Willow shadows write by lamplight.'],
};
export const benchName=(id,lang)=>names[id][lang==='zh'?0:1];
export const poemLines=(page,lang)=>Array.from(page.lines,(v,id)=>
  v==='-'?'':lines[id][Number(v)][lang==='zh'?0:1]);
export function gardenPassage(page,id,period,lang,kept){
  const l=lang==='zh'?0:1;
  const next=nextBench(page,id);
  const value=page.lines[id];
  const ink=value!=='-'?Number(value):null;
  const smell=id===0&&kept?.library;
  const clue=smell?['翻到有橘皮书签的这一页。','Your peel bookmark opens to this page.'][l]:(weather[period]||weather.day)[l];
  const name=benchName(id,lang);
  const choices=lines[id].map(row=>row[l]);
  return {name,next,ink,choices,clue,progress:written(page)+' / 4',
    lead:ink===null?['有本没写完的诗集。坐下来，给这张椅子留一句。','An unfinished book. Sit and leave a line.'][l]:choices[ink],
    reply:ink===null?'':replies[id][ink][l],nextName:benchName(next,lang)};
}
export function gardenWarning(issue,lang){
  const note={
    unavailable:['本页暂存，重载会丢失。','Temporary page. Reloading loses it.'],
    protected:['已保留未知版本，本页仅本次可读。','Unknown save kept. This page is temporary.'],
    conflict:['其他窗口已修改本页。当前选择仅本次有效。','Saved page changed elsewhere. Local edits are temporary.'],
  }[issue];
  return note?.[lang==='zh'?0:1]||'';
}
