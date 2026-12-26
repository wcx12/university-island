import {nextVertices,graphPrompt} from './graph-walk.js';
import {Vector3} from 'three';
import {firstYearMemory,profileEditions,worksById} from './content.js';
import {createStudyArt} from './evening-studies-art.js';

// The paper desk and the slate fit on the level, upper tiers of the two existing
// forecourts. Their stands face the road, clear of the sculpture and six-person game.
function studyPlaces(stops) {
  const hall=stops.find(s=>s.id==='teaching'), club=stops.find(s=>s.id==='center');
  return {
    teaching:{x:hall.x+2.65,z:hall.z+1.98},
    center:{x:club.x-4.65,z:club.z+1.32},
  };
}

export function eveningStudyObstacles(stops) {
  const {teaching,center}=studyPlaces(stops);
  return [{...teaching,halfX:.74,halfZ:.43},{...center,halfX:1.1,halfZ:.31},
    {x:center.x-1.08,z:center.z+.39,halfX:.22,halfZ:.19}];
}

export function createEveningStudies({scene,lang,stops,world,evening,traveler,guideToFieldStation}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const places=studyPlaces(stops);
  for(const p of Object.values(places)) p.y=world.heightAt(p.x,p.z);
  const art=createStudyArt(scene,t,places), {teaching,center}=places;
  const desk={
    id:'teaching-evening-draft',site:'teaching',x:teaching.x,z:teaching.z+1.57,radius:1.25,
    pinX:teaching.x,pinY:teaching.y+1.7,pinZ:teaching.z,mesh:art.teaching.mesh,
    title:t('A sketch after class','下课后的草稿'),
  };
  const board={
    id:'center-evening-discussion',site:'center',x:center.x-.30,z:center.z+1.96,radius:1.30,
    pinX:center.x,pinY:center.y+2.08,pinZ:center.z,mesh:art.center.mesh,
    title:t('Host a maths discussion','主持一场数学讨论'),
  };
  const deskView={x:teaching.x,y:teaching.y+1.10,z:teaching.z+.09,width:1.94,height:1.46,table:true,nearDepth:.14,cameraOffset:new Vector3(0,Math.sin(1.06),Math.cos(1.06)).multiplyScalar(235)};
  const boardView={x:center.x,y:center.y+1.14,z:center.z,width:3.15,height:2.45,table:true,nearDepth:.48,cameraOffset:new Vector3(0,.11,1).normalize().multiplyScalar(235)};
  let deskPhase='',boardPhase='',path=[];

  const years=[
    [t('Year 1 · Pencil','大一 · 铅笔'), firstYearMemory[lang]+t(' Look for the yellow pencil clipped to the right of the page.',' 看看纸页右侧夹着的黄铅笔。')],
    [t('Year 2 · Two moons','大二 · 双月'),worksById.spectral[lang].intro],
    ...profileEditions.map(edition=>[edition[lang].term+' · '+edition[lang].title,edition[lang].note]),
  ];
  function openStudy(){
    traveler.sitAt(teaching.x,teaching.z+.94,Math.PI/2,.47,{exit:{x:desk.x,z:desk.z}});
    deskPhase='memory';evening.remember('study');evening.set({memoryYear:'1'});
  }
  function leaveSeat(){if(traveler.isSeated) traveler.standUp();}
  function beginEvening() {
    if (!evening.get().active) evening.start();
  }
  function carryDraft() {
    beginEvening();
    if(evening.get().draft!=='annotated') evening.set({draft:'sketch'});
  }
  function deskSite(state) {
    const carried=state.active && state.draft!=='none', annotated=state.draft==='annotated' && carried;
    const storedRoute=(state.draftPath||'DCAB').split('');
    const shown=deskPhase==='memory'?'first-year':deskPhase==='linked'?'sketch':deskPhase==='open'?'blank':annotated?'annotated':carried?'sketch':'blank';
    art.teaching.focus(Boolean(deskPhase));
    art.teaching.paint(shown,deskPhase==='memory'?[state.memoryYear||'1']:storedRoute);
    if (!deskPhase) return {...desk,
      label:carried?t('Unfold your paper','摊开随身草稿'):t('Unfold the graph paper','展开图论草稿'),
      hint:carried?t('Read the sheet you are carrying.','课上画的那一页还夹在书里。'):
        t('A question to take away from combinatorics class. Try it here or carry it to the club.','组合数学下课了。窗边有张图论草稿，可以带去学创中心接着想。'),
      act(){ deskPhase=carried?'read':'open'; },
      choices:[{id:'study-first-year',label:t('Chenxu’s first year','晨旭的大一'),act:openStudy}]};
    if (deskPhase==='memory') return {...desk,view:deskView,
      title:t('Chenxu’s desk · ','晨旭的课桌 · ')+years[Number(state.memoryYear||1)-1][0],hint:years[Number(state.memoryYear||1)-1][1],
      label:t('Turn to combinatorics','翻到组合数学那一页'),act(){leaveSeat();deskPhase=carried?'read':'open';},
      choices:[...years.map(([label],i)=>({id:'year-'+(i+1),label,selected:Number(state.memoryYear)===i+1,
        act(){evening.set({memoryYear:String(i+1)});if(i>=2)evening.remember('profile-'+profileEditions[i-2].date);}})),{id:'study-rise',label:t('Leave the seat','起身'),act(){leaveSeat();deskPhase='';}}]};
    if (deskPhase==='open') {
      const link=()=>{deskPhase='linked';};
      return {...desk,label:t('Connect C to D','给 C 和 D 连一条边'),act:link,view:deskView,
        hint:t('A, B and C form a triangle. Tap the loose point D to join it to C.','A、B、C 已连成三角形。点纸上单独的 D，把它和 C 连起来。'),
        mesh:art.teaching.hits.D,choices:[]};
    }
    const putAway=()=>{carryDraft();evening.remember('graph'); deskPhase=''; return t('Paper in your book. Take it to the club or leave it at home.','草稿夹进书里了。可以带去学创中心，也可以带回小窝。');};
    return {...desk,view:deskView,label:t('Put the sheet in your book','夹好草稿，带走'),act:putAway,
      hint:annotated?t('Your marked route visits each point exactly once.','你的批注留在纸上，每个顶点恰好经过一次。'):
        t('Can a path that visits all four points once start anywhere?','想一想：四个点各过一次，随便从哪个点出发都行吗？')};
  }

  function openDiscussion() {
    // A spare sheet makes the club independently visitable. Once marked, it
    // becomes exactly the same carried item as the sheet from the lecture hall.
    carryDraft(); boardPhase='trace'; path=[];
  }
  function boardSite(state) {
    const annotated=state.active && state.draft==='annotated';
    const storedRoute=(state.draftPath||'DCAB').split('');
    const phase=boardPhase || (annotated?'read':'idle');
    art.center.focus(Boolean(boardPhase));
    art.center.paint(phase==='read' || phase==='complete'?'annotated':phase==='idle'?'sketch':phase,
      phase==='read'?storedRoute:path);
    const view=boardPhase?boardView:undefined;
    if(!boardPhase) return {...board,
      label:annotated?t('Read your annotation','看草稿上的批注'):state.draft==='none'?t('Borrow a sheet and begin','借张草稿开始讨论'):t('Open the discussion','请大家一起看题'),
      hint:t('Chenxu headed a department at this center. This evening the group is yours to chair. The graph is an example for the island.',
        '晨旭在这里当过部长。这次你来主持；黑板上是为大学岛设计的例题。'),
      act:annotated?()=>{boardPhase='read';}:openDiscussion};
    if(phase==='counterexample') return {...board,view,
      label:t('Take the chalk and try D','接过粉笔，试试从 D 出发'),
      hint:t('A classmate draws C → A → B. “D is stranded. If we erase C, the triangle loses its only link to D.”',
        '同桌画了 C → A → B：“D 被落下了。擦掉 C，D 就和 A、B 分开，从 C 起笔两边不能都走完。”'),
      act(){path=['D']; boardPhase='trace';}};
    if(phase==='trace') {
      const next=nextVertices(path);
      const extend=v=>{
        path.push(v);
        if(path.length===4) boardPhase='complete';
      };
      const choices=next.map(v=>({id:'study-node-'+v,label:v,mesh:art.center.hits[v],act:()=>extend(v)}));
      if(path.length) choices.push({id:'study-erase',label:t('Erase one line','擦掉一步'),act:()=>{path.pop();}});
      if(path.length) choices.push({id:'study-reset',label:t('New start','重选起点'),act:()=>{path=[];}});
      choices.push({id:'study-tip',label:t('Ask for a hint','请同桌示范'),act:()=>{boardPhase='counterexample';}});
      return {...board,view,mesh:null,choices,hint:graphPrompt(path,t)};
    }
    if(phase==='complete') return {...board,view,label:t('Save the marked sheet','收起批注，带回家'),hint:
      t(path.join(' → ')+' visits every point once. Which endpoint you choose matters.',path.join(' → ')+'，四个点各过一次。能走完这张图，起点却不能任意选。'),
      act(){const route=path.join('');evening.set({draft:'annotated',draftPath:route});evening.remember('graph','find',route);boardPhase=''; return t('Your marked sheet is ready for the desk at home.','带批注的草稿收好了，可以带回小窝。');}};
    return {...board,view,label:t('Fold up the sheet','叠好草稿'),act(){boardPhase='';},
      hint:t('D has degree one. Starting at C leaves a whole branch out of reach.','D 的度为 1，必须是端点；从 C 起笔则会遗漏一侧。'),
      choices:[{id:'study-repeat',label:t('Host again','再主持一次'),act:openDiscussion}]};
  }

  function away(player,spot) {
    return !player.active || player.mode!=='walk' || Math.hypot(player.x-spot.x,player.z-spot.z)>spot.radius+.36;
  }
  return {
    interactions(){
      const state=evening.get();
      const paper=deskSite(state), slate=boardSite(state);
      const home={id:'study-to-home',label:t('Take it home','带回小窝'),act:()=>guideToFieldStation('home-evening-door',true)};
      if(!deskPhase && state.active && state.draft!=='none') paper.choices.push(
        {id:'study-to-center',label:t('Discuss at the center','去学创中心讨论'),act:()=>guideToFieldStation('center-evening-discussion',true)},
        home,{id:'study-to-library',label:t('Detour to the library','顺路去图书馆'),act:()=>guideToFieldStation('library-recommend',true)});
      if(!boardPhase && state.active && state.draft==='annotated') slate.choices=[home];
      // Close-ups leave room for the mobile controls and expose an exit at
      // every step, including before a visitor has put a pen to the page.
      if(deskPhase==='open') paper.choices.push({id:'study-leave-desk',label:t('Step away','离开讲桌'),act(){deskPhase='';}});
      if(boardPhase && boardPhase!=='read') slate.choices=[...(slate.choices || []),
        {id:'study-leave-board',label:t('Leave the board','先离开黑板'),act(){boardPhase='';path=[];}}];
      return [paper,slate];
    },
    update(elapsed,dt,player) {
      if(deskPhase && away(player,desk)) deskPhase='';
      if(boardPhase && away(player,board)) {boardPhase=''; path=[];}
    },
    dispose:()=>art.dispose(),
  };
}
