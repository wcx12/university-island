import {Vector3} from 'three';
import {createLapBook} from './lap-book.js';
import {gardenPassage,gardenWarning,written,nextBench} from './garden-page.js';

// The supports are the actual, already reserved bench colliders from scenery.
// The walker may ignore just the seat in use. The bed and the other three
// benches stay solid, including when a route starts or gets interrupted.
export function gardenSeats(world,traveler){
  return [-36,-46,-50,111].map((coordinate,index)=>{
    const support=world.obstacles.find(o=>o.readingGarden===coordinate);
    if(!support)return null;
    const {x,z}=support;
    const stand=[[1.39,0],[1.33,-.49],[1.33,.49],[1.61,0]].map(([dx,dz])=>({x:x+dx,z:z+dz}))
      .find(p=>traveler.canWalkAt(p.x,p.z,.035));
    if(!stand)return null;
    const y=world.heightAt(x,z);
    if(!Number.isFinite(y)||y>=.579)return null;
    const [angle,lift,width,height]=[
      [-.72,.94,3.48,2.60],[.95,.73,3.72,2.83],
      [-1.14,1.04,3.36,2.63],[.66,.97,3.82,2.96],
    ][index];
    return {index,id:'garden-'+index,support,stand,top:.579-y,
      view:{x:x-.12,y:.88,z,width,height,nearDepth:3.6,
        cameraOffset:new Vector3(1,lift,angle).setLength(235),showPlayer:true,streetMeeting:true}};
  });
}
export function createGardenWalk({world,scene,traveler,garden,oranges,lang,openGarden,visitGarden}){
  if(!garden)return {interactions:()=>[]};
  const t=(zh,en)=>lang==='zh'?zh:en;
  const places=gardenSeats(world,traveler),touch=new Vector3();
  let occupied=null,book=null,revising=false;
  function up(){
    if(occupied&&traveler.isSeated&&!traveler.standUp())return false;
    book?.show(false);
    occupied=null;revising=false;
    return true;
  }
  function sit(place){
    const {support,stand,top}=place;
    if(!traveler.sitAt(support.x,support.z,0,top,{support,exit:stand,reading:true})){
      return t('从长椅正面的小路走过来。','Approach from the path in front.');
    }
    occupied=place;
    book??=createLapBook(traveler.root);
    book.place(top);
    revising=false;
  }
  function describe(place){
    const {index,id,support,stand,view}=place;
    const reading=place===occupied;
    const page=garden.get();
    const part=gardenPassage(page,index,scene.userData.campusPeriod,lang,oranges?.get().kept);
    const done=written(page)===4,choosing=part.ink===null||revising;
    const actions=[];
    const add=(key,label,act)=>actions.push({id:'garden-'+key,label,act});
    const follow=quick=>{
      if(up())visitGarden(quick,part.next,'jog');
    };
    let hint=part.lead;
    if(reading){
      hint=choosing?part.clue:part.reply;
      if(choosing){
        part.choices.forEach((label,i)=>add('line-'+i,label,()=>{
          if(i!==part.ink&&garden.act(index,i,page))book.turn();
          revising=false;
        }));
      }else{
        if(done)add('proof',t('翻看四行诗','Read the poem'),openGarden);
        else add('jog',t('小跑到','Jog · ')+part.nextName,()=>follow(false));
        add('skip',done?t('回看下一页','Revisit next seat'):t('直接到下一处','Go there now'),()=>follow(true));
        add('revise',t('改这一行','Revise line'),()=>{revising=true;});
      }
      if(garden.issue==='unavailable')add('retry',t('重试保存','Retry saving'),()=>{garden.retry();});
      if(garden.issue==='conflict')add('load',t('放弃修改，读本机诗页','Discard edits and reload'),()=>{
        if(garden.load())revising=false;
      });
      book.mark(part.ink);
    }
    const warning=gardenWarning(garden.issue,lang);
    const note=t('长椅四行诗','Four benches')+' · '+part.progress;
    return {id,fieldUI:'garden',site:id,mode:'walk',skipCheckpoint:true,passive:true,
      ...stand,radius:1.55,pinRange:8.4,pinX:support.x,pinZ:support.z,pinY:1.44,
      title:part.name,meta:note+(warning?' · '+warning:''),hint,choices:actions,
      label:reading?t('起身','Stand up'):t('坐下翻书','Sit and read'),
      act:reading?up:()=>sit(place),view:reading?view:undefined,
      handKind:'page',handPoint:()=>touch.set(support.x+.453,.998,support.z+.10)};
  }
  return {
    interactions:()=>places.filter(Boolean).map(describe),
    current:()=>places[nextBench(garden.get())]?.id,
    update(_elapsed,dt,player){
      if(!occupied)return;
      if(!player.active){up();return;}
      if(player.mode!=='walk'||!traveler.isSeated||
        Math.hypot(player.x-occupied.support.x,player.z-occupied.support.z)>.08){
        // Never stand a different activity's seated reader back up.
        occupied=null;book.show(false);revising=false;return;
      }
      book.update(dt,player.reduced);
    },
    dispose(){up();book?.dispose();},
  };
}
