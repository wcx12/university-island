import {firstYearMemory} from './content.js';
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

const neighbors={A:['B','C'],B:['A','C'],C:['A','B','D'],D:['C']};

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
  const deskView={x:teaching.x,y:teaching.y+1.03,z:teaching.z,width:3.55,height:3.15,table:true};
  const boardView={x:center.x,y:center.y+1.14,z:center.z,width:4.75,height:3.8,table:true};
  let deskPhase='',boardPhase='',path=[];

  function openStudy(){
    traveler.sitAt(teaching.x,teaching.z+.94,Math.PI/2,.47,{exit:{x:desk.x,z:desk.z}});
    deskPhase='memory';evening.remember('study');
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
    const storedRoute=state.draftPath==='DCBA'?['D','C','B','A']:['D','C','A','B'];
    const shown=deskPhase==='memory'?'first-year':deskPhase==='linked'?'sketch':deskPhase==='open'?'blank':annotated?'annotated':carried?'sketch':'blank';
    art.teaching.paint(shown,storedRoute);
    if (!deskPhase) return {...desk,
      label:carried?t('Unfold your paper','摊开随身草稿'):t('Unfold the graph paper','展开图论草稿'),
      hint:carried?t('Read the sheet you are carrying.','课上画的那一页还夹在书里。'):
        t('A question to take away from combinatorics class. Try it here or carry it to the club.','组合数学下课了。窗边有张图论草稿，可以带去学创中心接着想。'),
      act(){ deskPhase=carried?'read':'open'; },
      choices:[{id:'study-first-year',label:t('Chenxu’s first year','晨旭的大一'),act:openStudy}]};
    if (deskPhase==='memory') return {...desk,view:deskView,
      title:t('Chenxu remembers his first year','晨旭回忆大一'),hint:firstYearMemory[lang],
      label:t('Turn to combinatorics','翻到组合数学那一页'),act(){leaveSeat();deskPhase='open';},
      choices:[{id:'study-rise',label:t('Leave the seat','起身'),act(){leaveSeat();deskPhase='';}}]};
    if (deskPhase==='open') {
      const link=()=>{deskPhase='linked';};
      return {...desk,label:t('Connect C to D','给 C 和 D 连一条边'),act:link,view:deskView,
        hint:t('A, B and C form a triangle. Tap the loose point D to join it to C.','A、B、C 已连成三角形。点纸上单独的 D，把它和 C 连起来。'),
        choices:[{id:'study-link-D',label:t('Draw C–D','画 C—D'),mesh:art.teaching.hits.D,act:link}]};
    }
    const putAway=()=>{carryDraft();evening.remember('graph'); deskPhase=''; return t('Paper in your book. Take it to the club or leave it at home.','草稿夹进书里了。可以带去学创中心，也可以带回小窝。');};
    return {...desk,view:deskView,label:t('Put the sheet in your book','夹好草稿，带走'),act:putAway,
      hint:annotated?t('Your marked route visits each point exactly once.','你的批注留在纸上，每个顶点恰好经过一次。'):
        t('Can a path that visits all four points once start anywhere?','想一想：四个点各过一次，随便从哪个点出发都行吗？')};
  }

  function openDiscussion() {
    // A spare sheet makes the club independently visitable. Once marked, it
    // becomes exactly the same carried item as the sheet from the lecture hall.
    carryDraft(); boardPhase='candidate'; path=[];
  }
  function boardSite(state) {
    const annotated=state.active && state.draft==='annotated';
    const storedRoute=state.draftPath==='DCBA'?['D','C','B','A']:['D','C','A','B'];
    const phase=boardPhase || (annotated?'read':'idle');
    art.center.paint(phase==='read' || phase==='complete'?'annotated':phase==='idle'?'sketch':phase,
      phase==='read'?storedRoute:path);
    const view=boardPhase?boardView:undefined;
    if(!boardPhase) return {...board,
      label:annotated?t('Read your annotation','看草稿上的批注'):t('Open the discussion','请大家一起看题'),
      hint:t('Chenxu headed a department at this center. This evening the group is yours to chair. The graph is an example for the island.',
        '晨旭在这里当过部长。这次你来主持；黑板上是为大学岛设计的例题。'),
      act:annotated?()=>{boardPhase='read';}:openDiscussion};
    if(phase==='candidate') return {...board,view,
      label:t('Invite someone to try C','请同桌从 C 起笔'),
      hint:t('You circle C. “If one route exists, can we start at any point? Who wants to try?”',
        '你圈出 C，向同桌抛出问题：“既然存在一条路，第一笔可以随便选吗？”'),
      act(){boardPhase='counterexample';}};
    if(phase==='counterexample') return {...board,view,
      label:t('Take the chalk and try D','接过粉笔，试试从 D 出发'),
      hint:t('A classmate draws C → A → B. “D is stranded. If we erase C, the triangle loses its only link to D.”',
        '同桌画了 C → A → B：“D 被落下了。擦掉 C，D 就和 A、B 分开，从 C 起笔两边不能都走完。”'),
      act(){path=[]; boardPhase='trace';}};
    if(phase==='trace') {
      const next=path.length?neighbors[path.at(-1)].filter(v=>!path.includes(v)):['D'];
      const extend=v=>{
        path.push(v);
        if(path.length===4) boardPhase='complete';
      };
      const choices=next.map(v=>({id:'study-node-'+v,label:v,mesh:art.center.hits[v],act:()=>extend(v)}));
      if(path.length) choices.push({id:'study-erase',label:t('Erase one line','擦掉一步'),act:()=>{path.pop();}});
      const trace=path.join(' → ');
      return {...board,view,label:t('Draw to ','点亮 ')+next[0],act:choices[0].act,choices,
        hint:trace?t(trace+' · Pick an adjacent point you have not visited.',trace+' · 选一个相邻而且还没走过的点。'):
          t('D has only one neighbour. Tap D first, then draw your own route.','D 只有一个邻点。先点 D，然后自己把剩下三点连起来。')};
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
      if(!deskPhase && state.album.found.includes('graph')) paper.choices.push({id:'study-to-library',
        label:t('Take this question to the library','带着图的问题去图书馆'),act:()=>guideToFieldStation('library-recommend')});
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
