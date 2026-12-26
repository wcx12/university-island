import {createLaneArt} from './evening-lane-art.js';
import {loadPrint} from './campus-post-art.js';
import {textFor} from './campus-post-data.js';

// The selector is on the paved wedge inside the gate. The printer faces the
// crossing between the gate and home, leaving both the pavement and road open.
export const lanePlots={
  gate:{x:-64,z:34,yaw:-2.92},
  kiosk:{x:-82.7,z:41.8,yaw:.38},
};
function approach(plot,offset) {
  return {x:plot.x+Math.sin(plot.yaw)*offset,z:plot.z+Math.cos(plot.yaw)*offset};
}
export function laneObstacles() {
  const {gate,kiosk}=lanePlots;
  const c=Math.abs(Math.cos(kiosk.yaw)), s=Math.abs(Math.sin(kiosk.yaw));
  return [
    {x:gate.x,z:gate.z,halfX:.32,halfZ:.32},
    {x:kiosk.x,z:kiosk.z,halfX:1.09*c+.59*s,halfZ:1.09*s+.59*c},
  ];
}

const routes=[
  ['home','home','Head home','回小窝'],
  ['lake','north-lake','Visit North Lake','去北湖'],
  ['food','fish','Eat at Mala Yufu','去麻辣渔夫吃鱼'],
  ['center','center','Drop by the Innovation Center','去学创中心'],
];

export function createEveningLane({scene,world,lang,activities,evening,post}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const local=textFor(lang);
  const art=createLaneArt(scene,lang,lanePlots,world.heightAt);
  const {gate,kiosk}=lanePlots;
  const sign={id:'evening-gate',site:'evening-gate',...approach(gate,1.65),radius:1.45,
    pinX:gate.x,pinZ:gate.z,pinY:2.94,pinRange:14,mesh:art.sign,
    title:t('The fork at the gate','校门岔路牌')};
  const counter={id:'evening-print',site:'evening-print',...approach(kiosk,1.85),radius:1.26,
    pinX:kiosk.x,pinZ:kiosk.z,pinY:2.82,pinRange:12,
    title:t('Crosswalk print kiosk','斑马线旁的打印亭')};
  const printView={x:kiosk.x,y:1.22,z:kiosk.z+.26,width:3.65,height:3.05};
  const side=Math.sin(kiosk.yaw),front=Math.cos(kiosk.yaw);
  const tray={x:kiosk.x-.23*front+.78*side,y:1.19+(world.heightAt?.(kiosk.x,kiosk.z)||0),
    z:kiosk.z+.23*side+.78*front,width:2.35,height:1.82,nearDepth:.86,
    cameraOffset:{x:side*196,y:129,z:front*196}};
  let reading=false, sheet='', copiedPath='', progress=0, lastTurn;
  let ticket=null;
  function startEvening() {
    if (!evening.get().active) evening.start();
  }
  function chooseRoute(route) {
    const [id,stop]=route;
    startEvening();
    evening.set({turn:id});
    art.select(id); lastTurn=id; reading=false;
    activities.openHash('#to-'+stop);
  }
  const options=routes.map(route=>({
    id:'gate-'+route[0],label:t(route[2],route[3]),act:()=>chooseRoute(route),
  }));
  function openSign() {reading=true;}
  function print(kind) {
    const state=evening.get();
    if (sheet || (kind==='graph' && (!state.active || state.draft==='none'))) return;
    startEvening();
    copiedPath=kind==='graph' && state.draft==='annotated' ? state.draftPath : '';
    sheet=kind; progress=.015; art.showPrint(sheet,progress,copiedPath);
  }
  function collect() {
    if (!sheet || progress<1) return;
    startEvening();
    evening.set(sheet==='graph'?{souvenir:'graphCopy',copyPath:copiedPath}:{souvenir:'routeSlip',routeMark:evening.get().turn});
    const result=sheet==='graph'
      ? t('You pocket the copy. The original stays with you.','复印件收好了，原稿也还在包里。')
      : t('You pocket the route slip. It can go on your desk at home.','路条收好了，回小窝可以把它放在书桌上。');
    sheet=''; progress=0; art.showPrint('route',0);
    return result;
  }
  function develop(item){
    const record=post.save.get().entries[item.id];
    if(sheet||record?.step!=='ready')return;
    const order={item,record,picture:null};
    ticket=order;sheet='photo';progress=.015;
    art.showPrint(sheet,progress,'',ticket);
    // A late image must not repaint a second order or a disposed printer.
    loadPrint(item,record).then(image=>{
      if(ticket!==order)return;
      ticket.picture=image;
      art.showPrint(sheet,progress,'',ticket);
    }).catch(()=>{/* A missing ground image leaves the stamped paper usable. */});
  }
  function takePhoto(){
    if(!ticket||progress<1)return;
    const id=ticket.item.id;
    sheet='';progress=0;ticket=null;
    art.showPrint('route',0);
    post.collect(id);
  }
  const printRoute=()=>print('route'), printGraph=()=>print('graph');
  function kioskSite(hasGraph){
    const ready=progress>=1;
    const variants=hasGraph?[{id:'copy-graph',label:t('Copy my graph','复印随身草稿'),act:printGraph}]:[];
    if(ticket){
      return {...counter,postAction:true,mesh:ready?art.paper:art.printer,view:tray,
        label:ready?t('Turn the print over','取片，翻到背面'):undefined,
        act:ready?takePhoto:undefined,
        hint:ready?local(ticket.item.letter.name)+t(' left a reply on the back.','在相片背后写了回信。'):
          t('The print is sliding out of the rollers.','相片正从滚轮里滑出来。')};
    }
    const prints=sheet?[]:post?.waiting()||[];
    const selected=prints.find(item=>item.id===post.requested);
    const routeLabel=t('Print a route slip','打印放学路条');
    const printLabel=item=>t('Print · ','冲印 · ')+local(item.title);
    if(selected)variants.unshift({id:'post-route-slip',label:routeLabel,act:printRoute,postAction:false});
    for(const item of prints){
      if(item===selected)continue;
      variants.push({id:'print-'+item.id,label:printLabel(item),act:()=>develop(item),postAction:true});
    }
    return {...counter,mesh:ready?art.paper:art.printer,view:sheet?printView:undefined,
      label:sheet?(ready?t('Tear off the slip','撕下纸票'):undefined):selected?printLabel(selected):routeLabel,
      hint:sheet?(ready?t('The edge is clear of the rollers.','纸边已经越过滚轮，可以取走了。'):
          t('The paper is feeding out of the slot.','纸张正从出纸口缓缓滑出。')):
        selected?t('A photo is ready for ','有一张相片要留给')+local(selected.letter.name)+t('.','。'):
        hasGraph?t('Print your route or make a copy of the graph you are carrying.','可以印今晚的路条，也可以把随身草稿复印一份。'):
          t('Print a slip to take home. A sketch from the teaching building can be copied here too.','印一张带回家的路条。从教学楼带来的草稿也能在这里复印。'),
      act:sheet?(ready?collect:undefined):selected?()=>develop(selected):printRoute,
      postAction:Boolean(selected),choices:sheet?[]:variants};
  }
  function syncTurn() {
    const {turn}=evening.get();
    if (turn!==lastTurn) {art.select(turn);lastTurn=turn;}
  }
  return {
    interactions() {
      const state=evening.get();
      const hasGraph=state.active && ['sketch','annotated'].includes(state.draft);
      return [
        {...sign,label:reading?options[0].label:t('Read the sign','看看路牌'),
          hint:reading?t('Pick a destination, then follow the arrows on the road.','选一个方向，跟着路面上的箭头自己走。'):
            t('The campus gate is behind the sign. The zebra crossing on the way home has a printing kiosk.','穿过校门，回小窝路上的斑马线旁有个打印亭。'),
          act:reading?options[0].act:openSign,choices:reading?options:[]},
        kioskSite(hasGraph),
      ];
    },
    update(elapsed,dt,player) {
      syncTurn();
      if (reading && (!player.active || player.mode!=='walk' ||
          Math.hypot(player.x-sign.x,player.z-sign.z)>sign.radius+.25)) reading=false;
      if (sheet && progress<1 && player.active && !player.paused) {
        progress=player.reduced?1:Math.min(1,progress+dt*1.12);
        art.showPrint(sheet,progress,copiedPath,ticket);
      }
    },
    dispose(){ticket=null;art.dispose();},
  };
}
