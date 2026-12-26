import {textFor,prints,replyText} from './campus-post-data.js';
import {sourceCaption} from './campus-post-art.js';
import {availableGroup,groupWords} from './print-group.js';
import {chalkWords} from './chalk-print.js';
import {partingNote} from './parting-note.js';
import {orangeBookmark} from './orange-story.js';

const leaves={
  green:['青叶','Green leaf'],gold:['金叶','Gold leaf'],umber:['褐叶','Umber leaf'],
};

// Build the contact sheet only from fixed story text and records the player
// can see. The mailbox hands us one enum, never the body of a letter.
export function rollDeck({lang,state={},post={},leaf,lake=[],chalk=[],peels={}}){
  const t=textFor(lang),scene=t(['校景','Campus view']);
  const shot=(id,file,title,line)=>({id,file,title:t(title),line:t(line),source:scene});
  const first=[
    shot('gate','roll/gate-dawn',['清晨的校门','The gate at dawn'],
      ['那天来早了。校门底下的影子一直伸到我的箱子边。','I was early. The gate cast a shadow all the way to my suitcase.']),
    shot('island','university-view',['岛的全景','The whole island'],
      ['报到前在地图上找了很久，才找到宿舍在哪儿。','Before moving in I spent ages trying to spot my room on the map.']),
  ];
  if(leaf===null||Object.hasOwn(leaves,leaf)){
    const title=t(['黄花园','Huanghuayuan'])+(leaf?' · '+t(leaves[leaf]):'');
    first.push({id:leaf?'leaf-'+leaf:'letter',leaf,title,source:t(['明信片封面','Postcard cover']),
      line:leaf?t(['从黄花园寄来的叶子，刚好盖住地图上的校门。','The leaf from Huanghuayuan fits over the gate on my map.']):
        t(['带来的明信片比校园卡大一圈，夹不进卡套。','The postcard I brought was a little too wide for my student ID sleeve.'])});
  }
  const middle=[
    shot('books','roll/books-blue',['书店打烊前','Before closing'],
      ['站在书架前读完了一章。第二天，接着往下看。','I read a chapter standing at the shelf. The next day I picked up where I left off.']),
    shot('science','roll/science-day',['理学楼的树影','Science Hall in autumn'],
      ['树影走到台阶最右边，差不多就该下课了。','When the shadow reached the far end of the steps, class was nearly over.']),
    shot('residence','roll/residence-sunset',['一舍楼下','Below our windows'],
      ['车筐里放着半袋橘子。楼上的人探头问，要不要带一份饭？','Half a bag of oranges in a bike basket. Someone called down to ask if I needed dinner.']),
    shot('lake','north-lake',['北湖岸边','North Lake'],
      ['近路只要五分钟。我总说走湖边也差不多。','The shortcut took five minutes. I always said the lake path was just as quick.']),
  ];
  const last=[
    shot('return','roll/gate-blue',['回头看一眼','One last look'],
      ['出门后又回头看了一眼。天还没黑，路灯已经亮了。','I turned around outside the gate. The lamps were on before it got dark.']),
    shot('home','hillside-living',['收拾好房间','A room in order'],
      ['书架空了。原来靠墙那块的颜色比别处浅。','With the shelf empty I could see a pale square against the wall.']),
    shot('terrace','hillside-terrace',['露台的风','On the terrace'],
      ['临走前又去露台站了一会儿。楼下有人喊我，我应了一声。','I stepped out on the terrace. Someone called my name from below, and I called back.']),
  ];
  if(state.deskPath){
    const path=state.deskPath.split('').join(' → ');
    middle.push({id:'path',file:'photo-hunt/center',title:path,source:t(['桌上的批注','A marked sketch']),
      line:t(['把 '+path+' 再画一遍，粉笔在最后一点断了。','I traced '+path+' once more. The chalk snapped on the last dot.'])});
  }
  for(const print of lake){
    const {id,label,shot,crop}=print;
    middle.push({id:'north-'+id,lake:{shot,crop},title:t(['北湖 · ','Lake · '])+label,
      source:shot?t(['现场拍摄','Island camera']):t(['湖边取景','Lake viewfinder']),
      line:t({ducks:['小鸭在岸边排了一队。数到最后一只，又得从头数。','The ducklings lined up by the shore. By the time I counted the last, I had to start again.'],
        fish:['水面一闪，鱼尾巴一甩，整座桥就碎了。','A flick of a tail and the reflection of the bridge broke into pieces.'],
        alpaca:['我一直等它回头。旁边的人说，它也在等你呢。','I waited for it to turn around. Someone said it was waiting for me too.']}[id])});
  }
  for(const page of chalk){
    const words=chalkWords(page,lang);
    middle.push({id:'chalk-'+page.style,page,title:words.heading,line:words.note,
      source:t(['黑板拓片','Chalk rubbing'])+' · '+page.a+' + '+page.b});
  }
  for(const stop of ['library','court']){
    const record=peels[stop];
    if(record)middle.push({id:'peel-'+stop,peel:stop,record,...orangeBookmark(stop,record,lang)});
  }
  const {entries={},group}=post;
  for(const item of prints){
    const record=entries[item.id];
    if(record?.step!=='printed')continue;
    middle.push({id:'photo-'+item.id,item,record,title:t(item.title),
      source:t(item.letter.name)+' · '+sourceCaption(record,lang),line:replyText(item,record.echo,lang)});
  }
  if(availableGroup(group,entries)){
    const words=groupWords(group,entries,lang);
    last.push({id:'group',group,entries,title:words.title,
      source:t(['书店合影','Group portrait']),line:words.line,inscription:words.note});
  }
  return [first,middle,last];
}

// A different pair of bookends changes the closing sentence. Only the fixed
// packing vignette can be typeset. A visitor's personal note stays in the book.
export function rollCoda([first,middle,last],state,lang){
  const t=textFor(lang);
  if(last.group&&middle.item&&middle.id==='photo-'+last.group.front)return last.inscription;
  if(first.id==='gate'&&last.id==='return')return t([
    '两张校门照叠在一起，门柱正好对齐。中间隔了四年。',
    'I held the two prints up to the light. The gateposts lined up, four years apart.']);
  if(first.leaf&&state.packed==='leaf')return t([
    '一片来自黄花园，一片来自北湖。两片叶子夹在同一页。',
    'One leaf from Huanghuayuan, one from North Lake. I pressed them on the same page.']);
  return partingNote(state,lang)||last.inscription||t([
    '还没到交钥匙的日子。这一页先不封口。',
    'It’s too soon to hand back the key. I’ll leave the envelope open.']);
}
