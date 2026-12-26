import {graduationPage} from './last-roll.js';
import {orangeScene,orangeWarning} from './orange-story.js';
import {orangeStop} from './orange-trip.js';
import {gardenPassage,gardenWarning,written,nextBench} from './garden-page.js';
import {readingPeriod} from './campus-time.js';
import {nextVertices,graphPrompt} from './graph-walk.js';
import {eveningItems} from './evening-markup.mjs';
import {comparison} from './memory-book-data.js';
import {createExhibit} from './exhibits.js';
import {profileEditions,firstYearMemory,stops,worksById} from './content.js';
import {homeMementos, packingMementos} from './evening-home-items.js';
import {explainRank,libraryQuery, libraryWords, rankSamplePapers, sampleReaders} from './recommendation-study.js';

const names={
  oranges:['A bag of oranges','一袋橘子'],
  garden:['Four benches','长椅四行诗'],
  teaching:['The teaching building','教学楼'],center:['The discussion table','学创中心讨论桌'],
  library:['The library workbench','图书馆实验桌'],gate:['The gate signpost','校门路牌'],
  print:['The print window','街角打印亭'],canteen:['The canteen window','食堂窗口'],
  'north-lake':['The lakeside bench','北湖长椅'],home:['The room off campus','校外的小窝'],
  graduation:['The graduation suitcase','毕业行李箱'],grill:['Huo Lu Huo','火炉火'],fish:['Mala Yufu','麻辣渔夫'],
  wolf:['Lang Erxia','狼二夏'],sun:['sun123zxy','sun123zxy'],eleven:['Eleven at the court','半场的十一号'],
};
const meals={rice:['Tomato and egg rice','番茄炒蛋饭'],noodles:['Mushroom noodle soup','香菇汤面'],dumplings:['Chive dumplings','韭菜饺子']};
const objects=Object.fromEntries(Object.entries(eveningItems).map(([key,[zh,en]])=>[key,[en,zh]]));

// This is the text counterpart to walking up to a prop. Persistent discoveries
// share the same evening store and restaurant recipes as the 3D campus.
export function createTextWalk({host,lang,evening,post,oranges,openOrangeBook,garden,openGarden,onChange}) {
  let bench=0,editing=false;
  let errandAt;
  const t=(en,zh)=>lang==='zh'?zh:en;
  let place='teaching', route=[], sceneStep=0, feedback='', reader='', rule='', compared=false, delivered='';
  let deskOccupied=false, printed='', stampView;
  const doc=host.ownerDocument;

  function clearLocal() {
    route=[]; sceneStep=0; feedback=''; reader=''; rule=''; compared=false; delivered='';
    deskOccupied=false; printed=''; stampView=null;
  }
  function select(id) {
    if (!Object.hasOwn(names,id)) return false;
    if(id==='oranges')errandAt=orangeStop(oranges.get());
    if(id==='garden'){bench=nextBench(garden.get());editing=false;}
    if (place!==id) { clearLocal(); place=id; }
    render();
    return true;
  }
  function go(id) {
    select(id);
    onChange?.(id);
    host.querySelector('h3')?.focus({preventScroll:true});
  }
  function patch(changes) {
    if (!evening.get().active) evening.start();
    evening.set(changes);
  }
  function render() {
    const state=evening.get();
    host.dataset.textLocation=place;
    host.classList.add('evening-walk');
    const previous=host.contains(doc.activeElement) ? doc.activeElement.dataset.textAction : null;
    const fragment=doc.createDocumentFragment();
    function line(tag,content,cls='') {
      const el=doc.createElement(tag); el.textContent=content;
      if (cls) el.className=cls;
      fragment.append(el);
      return el;
    }
    const title=line('h3',t(...names[place])); title.tabIndex=-1;
    const say=content=>line('p',content);
    const actions=doc.createElement('div'); actions.className='evening-walk-actions';
    function button(id,label,action,selected) {
      const b=doc.createElement('button'); b.type='button'; b.dataset.textAction=id; b.textContent=label;
      if(selected!==undefined) b.setAttribute('aria-pressed',String(selected));
      b.addEventListener('click',()=>{
        const before=place;
        feedback=''; action();
        if (before===place) render();
      });
      actions.append(b);
    }
    const visit=(id,label)=>button('go-'+id,label,()=>go(id));
    function center() {
      if (state.draft==='none') {
        say(t('Bring your own paper or borrow one here.','可以拿自己的草稿，也可以借一张。'));
        button('borrow',t('Borrow a sheet','借张草稿'),()=>{patch({draft:'sketch'});});
        visit('teaching',t('Get my paper','去拿草稿'));return;
      }
      if (state.draft==='annotated' && !sceneStep) {
        say((state.draftPath||'DCAB').split('').join(' → ')+t(' visits all four. C joins D to the triangle and cannot be the start.',' 经过所有顶点。C 连着 D 和三角形的另两点，不能当起点。'));
        button('another-trace',t('Try another route','换条路线'),()=>{sceneStep=1;route=[];});
        visit('home',t('Carry the sheet home','带着批注回家'));return;
      }
      say(t('A–B–C form a triangle. D only connects to C.','A、B、C 围成三角形，D 只连着 C。'));
      if (route.length===4) {
        say(route.join(' → ')+t(' visits every point once.','，每个点各走一次。'));
        button('annotate',t('Keep the annotated sheet','收好批注'),()=>{const drawn=route.join('');evening.remember('graph','find',drawn);sceneStep=0;route=[];patch({draft:'annotated',draftPath:drawn});});return;
      }
      say(graphPrompt(route,t));
      for(const v of nextVertices(route)) button('vertex-'+v,v,()=>{route.push(v);});
      if(route.length) {
        button('erase',t('Undo','撤销'),()=>route.pop());
        button('restart',t('New start','重选起点'),()=>{route=[];});
      }
      button('hint',t('Ask for a hint','请同桌示范'),()=>{feedback=t('C → A → B strands D. Try D first.','C → A → B 会漏掉 D。试试把 D 当起点。');});
    }
    function library() {
      const picked=sampleReaders.find(item=>item.id===reader);
      if(!picked) {
        say(t('Example catalogue. The same four papers answer a subject query for '+libraryQuery(t)+'. Choose a reader to try another ranking.','示例目录。同样四篇文章，都用“'+libraryQuery(t)+'”检索。挑一位读者，对照两种排法。'));
        for(const sample of sampleReaders) button('reader-'+sample.id,t(...sample.name),()=>{
          reader=sample.id; rule='topic'; compared=false; delivered='';
        });
        return;
      }
      say(t(...picked.request));
      const ranked=rankSamplePapers(picked,rule);
      if (delivered==='filed') {
        say(t('The comparison is filed with tonight’s notes.','两次排序的对照已经收进今晚的手记。'));
        const details=doc.createElement('details'), summary=doc.createElement('summary'), memory=doc.createElement('p');
        summary.textContent=t('Chenxu’s first lab project','晨旭的第一个实验室项目');
        memory.textContent=stops.find(stop=>stop.id==='library')[lang].intro;
        details.append(summary,memory);fragment.append(details);
        button('more-readers',t('Try another reader','换一位读者'),()=>{reader='';});return;
      }
      if(delivered) {
        const row=ranked.find(({paper})=>paper.id===delivered);
        say(t(...row.paper.title)+' · '+libraryWords(row.paper.format,t));
        if(compared) say(explainRank(picked,delivered,t));
        else say(row.interest===2 ? t('“That is the sort of paper I wanted.”','“这正是我想读的形式。”')
          :t('“Same subject, but I was hoping for '+libraryWords(picked.wants,t)+'.”','“主题是相关的，但我想看的是'+libraryWords(picked.wants,t)+'。”'));
        if(compared) button('file',t('File the comparison','收好实验记录'),()=>{evening.remember('lab-'+reader,'keep',comparison(reader,delivered));delivered='filed';patch({experiment:reader});});
        button('try-again',t('Try another paper','换篇试试'),()=>{delivered='';});
      } else {
        say(rule==='topic'?t('Sorted by subject matches. Hand one paper to the reader.','已按主题命中数排行。挑一篇递给读者。'):t('Sorted by reader preference. Hand one paper to the reader.','已按偏好命中数排行。挑一篇递给读者。'));
        for (const {paper,score} of ranked) button('offer-'+paper.id,t(...paper.title)+' · '+t(score+' pts',score+' 分'),()=>{delivered=paper.id;});
      }
      const other=rule==='topic'?'interest':'topic';
      button(other,other==='interest'?t('Compare reader interest','对照读者兴趣'):t('Compare subject matches','对照主题排法'),()=>{rule=other; delivered=''; compared=true;});
    }
    function home() {
      if(!state.active && state.deskItem) {
        say(t('On your desk from last time: '+t(...objects[state.deskItem])+'.','上次留下的'+t(...objects[state.deskItem])+'还在桌上。'));
        visit('graduation',t('Open the suitcase','打开毕业行李箱'));
        button('another',t('Start another evening','再过一个傍晚'),()=>{
          clearLocal();evening.start();go('teaching');
        });
      } else if(!state.door) {
        say(t('You turn your key under the deep timber canopy. The courtyard comes into view.','你站在深木色的挑檐下转动钥匙。门推开后，可以望见庭院。'));
        button('unlock',t('Open your door','打开房门'),()=>patch({door:true}));
      } else if(!state.lamp) {
        say(t('In the study, a lamp stands at the end of a broad executive desk.','书房里摆着一张宽大的办公桌，台灯立在桌子的一端。'));
        button('lamp',t('Turn on the lamp','打开台灯'),()=>patch({lamp:true}));
      } else if(!deskOccupied) {
        say(t('In the pool of light, the chair is waiting at the desk.','灯光落在桌面，桌前留着一把椅子。'));
        button('sit',t('Pull up the chair','拉开椅子坐下'),()=>{deskOccupied=true;});
      } else {
        say(t('Empty your pockets. What will still be on the desk when you return?','把口袋里的东西摊开。等你再回来，哪件还要留在桌上？'));
        for(const item of homeMementos(state)) button('keep-'+item,t(...objects[item]),()=>{
          deskOccupied=false;evening.finish(item);
        });
      }
    }
    function friends() {
      if (place==='wolf') {
        say(sceneStep?t('He stops, adjusts his sunglasses and nods back.','他收住脚步，扶了扶墨镜，朝你点头。'):t('Lang Erxia is crossing the path within waving distance.','狼二夏从前面的小径走过，抬手就能看见你。'));
        if(!sceneStep) button('wave',t('Raise a hand','抬手打招呼'),()=>{sceneStep=1;patch({friend:'wolf'});});
        else {
          if(sceneStep===1) button('stroll',t('Walk a little together','并肩走一段'),()=>{sceneStep=2;});
          else {
            say(t('At the fork he asks, “Lake or barbecue?”','走到岔路，他停下来问：“去北湖，还是去烤肉？”'));
            visit('north-lake',t('Take the lakeside path','沿湖散步'));visit('grill',t('Barbecue','一起去烤肉'));
          }
          button('bye',t('Wave goodbye','挥手道别'),()=>go('gate'));
        }
      } else if(place==='sun') {
        if(sceneStep) {
          say(t('He turns over the tiles. Two, three, four mirror eight, seven, six.','他把牌翻过来。二三四对应八七六，正好成镜像。'));
          button('again',t('Turn the tiles back','把牌翻回去'),()=>{sceneStep=0;});
        } else {
          say(t('sun123zxy holds up the three tile. Reflect the ranks about five. Which tile faces it?','sun123zxy 举起三万。把点数沿五万对折，哪张正好在另一侧？'));
          for(const [v,en,zh] of [[6,'Six','六万'],[7,'Seven','七万'],[8,'Eight','八万']]) button('tile-'+v,t(en,zh),()=>{
            if(v===7){sceneStep=1;patch({friend:'sun'});}
            else feedback=t('Count two steps away from five.','从五万往另一侧数两步。');
          });
        }
      } else {
        const prompts=[['The ball bounces towards you at the half court.','半场边，球往你这边弹来。'],['Eleven shows his hands for the last pass.','十一号张开双手，等你回传。'],['He tucks the ball under his arm and raises his hand.','他把球夹在臂弯里，抬起一只手。'],['Your palms meet beside the court.','球场边，两个人的掌心碰在一起。']];
        say(t(...prompts[sceneStep]));
        const moves=[['Catch','接住球'],['Pass it back','传回给十一号'],['High five','击掌']];
        if(sceneStep<moves.length) button('pass-'+sceneStep,t(...moves[sceneStep]),()=>{sceneStep++;if(sceneStep===3)patch({friend:'eleven'});});
      }
    }
    switch(place) {
      case 'garden':{
        const page=garden.get();
        const part=gardenPassage(page,bench,readingPeriod(),lang,oranges.get().kept);
        const done=written(page)===4;
        line('h4',part.name+' · '+part.progress).setAttribute('aria-live','polite');
        say(part.lead);
        if(part.ink===null||editing){
          say(part.clue);
          part.choices.forEach((label,i)=>button('garden-line-'+i,label,()=>{
            editing=false;
            if(i!==part.ink)garden.act(bench,i,page);
          }));
        }else{
          say(part.reply);
          if(done)button('garden-proof',t('Read the poem','翻看四行诗'),openGarden);
          button('garden-next',t('Next · ','走到')+part.nextName,()=>{bench=part.next;});
          button('garden-revise',t('Revise this line','改这一行'),()=>{editing=true;});
        }
        if(garden.issue){
          say(gardenWarning(garden.issue,lang));
          if(garden.issue==='unavailable')button('garden-retry',t('Retry saving','重试保存'),()=>garden.retry());
          if(garden.issue==='conflict')button('garden-load',t('Discard edits and reload','放弃修改，读本机诗页'),()=>{
            if(garden.load()){bench=nextBench(garden.get());editing=false;}
          });
        }
        break;
      }
      case 'oranges':{
        const current=oranges.get(),light=readingPeriod();
        const scene=orangeScene(current,errandAt,light,lang);
        title.textContent=scene.title+' · '+scene.progress;
        line('p',scene.hint).setAttribute('role','status');
        for(const {id,label} of scene.choices)button('orange-'+id,label,()=>{
          if(id==='go')errandAt=orangeStop(oranges.get());
          else if(id==='journal')openOrangeBook();
          else oranges.act(id,light,current);
        });
        if(oranges.issue){
          say(orangeWarning(oranges.issue,lang));
          if(oranges.issue==='unavailable')button('orange-retry',t('Retry saving','重试保存'),()=>oranges.retry());
          if(oranges.issue==='conflict')button('orange-read',t('Use saved trip','改用本机进度'),()=>{
            if(oranges.load())errandAt=orangeStop(oranges.get());
          });
        }
        break;
      }
      case 'teaching':
        button('study-memory',t('Sit at the first-year desk','坐到大一自习的位置'),()=>{sceneStep=1;evening.remember('study');});
        if(sceneStep){
          const chapters=[firstYearMemory[lang],worksById.spectral[lang].intro,...profileEditions.map(p=>p[lang].note)];
          say(chapters[sceneStep-1]);
          chapters.forEach((_,i)=>button('year-'+i,t('Year '+(i+1),['大一','大二','大三','大四'][i]),()=>{sceneStep=i+1;evening.set({memoryYear:String(sceneStep)});},sceneStep===i+1));
        }
        if(state.draft==='none') {
          say(t('A, B and C form a triangle on a loose sheet. D stands outside it. Add the edge C—D before you go.','课桌上摊着张草稿，A、B、C 围成三角形，D 孤零零落在外边。下课前还差一笔 C—D。'));
          button('draw',t('Draw C—D and take the sheet','补上 C—D，夹走草稿'),()=>{evening.remember('graph');patch({draft:'sketch'});});
        } else {
          say(state.draft==='annotated'?t('Your route is on the sheet · ','纸上留下了你的路线 · ')+(state.draftPath||'DCAB').split('').join(' → '):t('The four-point sketch is in your pocket. There is still room in the margin.','四点图已经收进衣袋，页边还留着空白。'));
          visit('center',t('Take it to the discussion table','去学创中心继续画'));visit('home',t('Take it home','直接带回小窝'));
        }break;
      case 'center':center();break;
      case 'library':library();break;
      case 'gate': {
        say(t('The road sign turns towards four paths. Choose where this evening goes.','校门旁的路牌指向四条路。站在这个路口，由你来选今晚的方向。'));
        for(const [turn,id,en,zh] of [['home','home','Back home','回小窝'],['lake','north-lake','By the lake','去北湖'],['food','fish','Grilled fish','去麻辣渔夫'],['center','center','Talk maths','去学创中心']]) button('turn-'+turn,t(en,zh),()=>{patch({turn});go(id);});
        visit('print',t('Stop at the print window','到打印亭停一下'));break;
      }
      case 'print':
        if(printed) {
          say(t('The slip is in the output tray.','打印好的纸从出口伸出来。'));
          button('pickup',t('Take the slip','取走纸票'),()=>{const copy=printed==='graph';printed='';
            patch(copy?{souvenir:'graphCopy',copyPath:state.draftPath}:{souvenir:'routeSlip',routeMark:state.turn});
            feedback=copy?t('You pocket the sketch copy.','草稿复印件收好了。'):t('You pocket the route slip.','放学路条收好了。');});
        } else {
          say(t('The small printer by the crossing is ready.','斑马线边的打印机亮着灯。'));
          button('print-route',t('Print a route slip','打印放学路条'),()=>{printed='route';});
          if(state.draft!=='none') button('print-graph',t('Copy your graph','复印草稿'),()=>{printed='graph';});
          for(const item of post?.waiting()||[]){
            button('post-'+item.id,t('Collect a print · ','取相片 · ')+t(item.title[1],item.title[0]),()=>post.collect(item.id));
          }
        }break;
      case 'canteen':
        say(state.meal ? (state.mealEaten?t('Your empty tray is back at the window.','吃空的餐盘已经送回窗口。'):t('The tray holds your '+t(...meals[state.meal])+'. The window table is free.','餐盘上是你点的'+t(...meals[state.meal])+'，窗边小桌正空着。')):t('The steam clears for a moment. What will you have tonight?','窗口的热气散开一点。今晚你想吃哪样？'));
        if(state.meal && !state.mealEaten) button('eat',t('Eat at the window table','到窗边小桌吃饭'),()=>patch({mealEaten:true}));
        for(const [id,name] of Object.entries(meals)) button('order-'+id,t(...name),()=>patch({meal:id,mealEaten:false}));
        break;
      case 'north-lake':
        button('keep-bells',t('File the chimes in your island book','把听风栏的铃声夹进手册'),()=>evening.remember('bells','keep'));
        say(state.pause==='lake'?t('From the bench, ducks circle their little house. There is a fallen leaf beside your shoe.','坐在岸边，能看见鸭子绕着湖中的小屋游。一片落叶停在你鞋边。'):t('There is an empty seat by the water.','水边空着一个座位。'));
        if(state.pause!=='lake')button('rest',t('Sit for a while','坐一会儿'),()=>patch({pause:'lake'}));
        else if(!state.souvenirs?.includes('leaf') && state.souvenir!=='leaf')button('leaf',t('Pick up the leaf','拾起落叶'),()=>patch({souvenir:'leaf'}));
        else say(t('The leaf is tucked in your pocket.','落叶已经收进衣袋。'));
        break;
      case 'home':
        home();
        for(const edition of profileEditions) button('archive-'+edition.date,edition.date+' · '+edition[lang].term,()=>{
          evening.remember('profile-'+edition.date);feedback=edition[lang].title+' · '+edition[lang].note;
        });
        break;
      case 'graduation':
        if(state.packed||state.keyReturned) fragment.append(graduationPage(state,lang,post,{oranges}));
        if(post)post.attach(line('div',''));
        say(state.packed||state.keyReturned?t('Choose again to change your decision.','还想改主意的话，可以重新选一次。'):
          t('The suitcase holds one keepsake. You can change it later.','行李箱开着。只能带一件，选好后可以更换。'));
        for(const item of packingMementos(state)) button('pack-'+item,t(...objects[item]),()=>evening.set({packed:item,keyReturned:false}),state.packed===item);
        if(packingMementos(state).length===1) button('return-key',t('Return the key','把钥匙还回去'),()=>evening.set({packed:'',keyReturned:true}));
        break;
      case 'grill':case 'fish':
        // Reuse the original playable restaurant and its persistent postcard.
        stampView=stampView || doc.createElement('div');
        if(!stampView.hasChildNodes()) stampView.append(createExhibit(place,lang));
        fragment.append(stampView);break;
      default:friends();
    }
    if(feedback) line('p',feedback,'evening-walk-result').setAttribute('role','status');
    if(actions.childElementCount) fragment.append(actions);
    host.replaceChildren(fragment);
    if(previous) {
      const buttons=Array.from(host.querySelectorAll('[data-text-action]'));
      (buttons.find(el=>el.dataset.textAction===previous) || buttons[0] || title).focus({preventScroll:true});
    }
  }
  return {select,render,get location(){return place;}};
}
