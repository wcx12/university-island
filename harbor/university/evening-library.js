import {comparison} from './memory-book-data.js';
import {createRecommendationDesk} from './evening-library-art.js';
import {explainRank,libraryQuery,libraryWords,rankSamplePapers,sampleReaders} from './recommendation-study.js';

export function recommendationObstacle(stops) {
  const library=stops.find(stop=>stop.id==='library');
  return {x:library.x-8.95,z:library.z+.74,halfX:1.225,halfZ:.55};
}

export function createEveningLibrary({scene,stops,world,lang,evening}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const library=stops.find(stop=>stop.id==='library');
  const {x,z}=recommendationObstacle(stops);
  const ground=world.heightAt(x,z);
  const desk=createRecommendationDesk(scene,x,z,ground,t);
  const view={x,y:ground+1.27,z:z+.18,width:4.6,height:3.3};
  const spot={id:'library-recommend',site:'library',title:t('Paper recommendation desk','论文推荐实验桌'),
    x:x-1.08,z:z+1.52,radius:1.6,pinX:x,pinY:ground+2.18,pinZ:z,mesh:desk.mesh};
  const topicLabel=t('Subject match','按主题'),interestLabel=t('Reader interest','按读者兴趣');
  let phase='idle',reader=sampleReaders[0],rule='topic',selected='',compared=false;
  let rows=rankSamplePapers(reader,rule),sites=[];

  function refresh() {
    rows=rankSamplePapers(reader,rule);
    desk.show({rows:rows.map(({paper,score})=>({id:paper.id,title:t(...paper.title),score})),
      rule:rule==='topic'?topicLabel:interestLabel,reader:t(...reader.name),selected,memory:phase==='memory'});
    let options;
    if (phase==='idle') {
      options={label:t('Draw a reader card','抽一张读者卡'),
        hint:t('Four sample papers, one search. Which would you give the reader?','四篇示例论文，同一次检索，你会把哪篇递给读者？'),
        act:pickReader,choices:[{id:'library-project',label:t('Chenxu’s lab project','晨旭的实验室项目'),act:showMemory}]};
    } else if (phase==='memory') {
      options={label:t('Try the example','试一把示例'),hint:library[lang].intro,act:pickReader,
        meta:t('Chenxu’s recollection','晨旭自述'),choices:[{id:'library-open-book',label:t('Open my island book','翻开我的离岛手册'),act(){location.hash='island-album';}}]};
    } else if (phase==='reader') {
      options={label:t('Deal by subject','按主题排出四篇'),act:deal,
        meta:t('Fictional reader and papers','模拟读者与篇目'),
        hint:t(...reader.request)+' '+t('Searching for ','检索词为')+libraryQuery(t)+t('.','。'),
        choices:sampleReaders.map(item=>({id:'reader-'+item.id,label:t(...item.name),selected:item===reader,
          act:()=>{reader=item;refresh();}}))};
    } else if (phase==='board') {
      const topic=rule==='topic';
      const features=topic?libraryQuery(t):libraryWords(reader.wants,t);
      options={label:topic?t('Reorder by reader interest','换成按读者兴趣排序'):t('Reorder by subject','换成按主题排序'),
        act:swapRule,meta:t(...reader.name)+' · '+(topic?topicLabel:interestLabel),
        hint:topic?t('One point per matching search term. ','每对上一项检索词得一分。')+features+t('. Choose a paper to hand over.','。选一篇递给读者。'):
          t('One point per preference. ','每符合一项偏好得一分。')+features+t('. Subject score breaks ties. Choose a paper.','。同分按主题分排序。选一篇递给读者。'),
        choices:rows.map(({paper,score},i)=>({id:'paper-'+paper.id,mesh:desk.cards[paper.id],
          label:(i+1)+'. '+t(...paper.title)+' · '+score+t(' pt',' 分'),act:()=>deliver(paper.id)}))};
    } else {
      const row=rows.find(({paper})=>paper.id===selected);
      const formats=libraryWords(row.paper.format,t);
      const response=row.interest===2?t('That’s the format I wanted.','这正好是我想读的形式。'):
        t('The subject fits, but I was hoping for ','主题相关，我这次更想看')+libraryWords(reader.wants,t)+t('.','。');
      options={label:compared?t('File this experiment','收好实验记录'):t('Compare the other ranking','看看另一种排序'),
        act:compared?finish:swapRule,meta:t(...row.paper.title)+' · '+t('subject ','主题 ')+row.topic+'/3 · '+t('interest ','偏好 ')+row.interest+'/2',
        hint:compared?explainRank(reader,selected,t):libraryWords(row.paper.subjects,t)+' · '+formats+t('. The reader says “','。读者说：“')+response+'”',
        choices:[{id:'pick-again',label:t('Try another paper','换篇试试'),act:()=>{phase='board';selected='';refresh();}}]};
    }
    sites=[{...spot,...options,view:phase==='idle'?undefined:view}];
  }
  function pickReader() {phase='reader';rule='topic';selected='';compared=false;refresh();}
  function showMemory() {phase='memory';selected='';refresh();}
  function deal() {phase='board';refresh();}
  function swapRule() {rule=rule==='topic'?'interest':'topic';selected='';compared=true;phase='board';refresh();}
  function deliver(id) {selected=id;phase='feedback';refresh();}
  function finish() {
    evening.remember('lab-'+reader.id,'keep',comparison(reader.id,selected));
    if(evening.get().active) evening.set({experiment:reader.id});
    phase='memory';selected='';refresh();
    return t('Both rankings and your choice are in your island book.','两份榜单和你选的论文已夹进「离岛手册」。');
  }
  refresh();
  return {
    interactions:()=>sites,
    update(elapsed,dt,player) {
      if(!player.paused)desk.update(dt,player.reduced);
      if(phase!=='idle' && (!player.active || player.mode!=='walk' || Math.hypot(player.x-spot.x,player.z-spot.z)>spot.radius+.25)) {
        phase='idle';selected='';rule='topic';compared=false;refresh();
      }
    },
    dispose:()=>desk.dispose(),
  };
}
