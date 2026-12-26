import {Vector3} from 'three';
import {createEveningRoomArt} from './evening-room-art.js';
import {homeMementos, packingMementos} from './evening-home-items.js';
import {insideHome,hillsideHome} from './hillside-layout.js';
import {createHillsideTour} from './hillside-tour.js';
import {arrivalCourt} from './hillside-arrival.js';

export function createEveningHome({scene,world,stops,lang,traveler,activities,evening,stage,getCamera}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const home=stops.find(stop=>stop.id==='home');
  const names={
    routeSlip:t('route slip','放学路条'),graphCopy:t('sketch copy','草稿复印件'),
    wolf:t('walking note from Lang Erxia','狼二夏的散步留言'),sun:t('signed tile from sun123zxy','sun123zxy 的牌桌签名'),eleven:t('snapshot with Eleven','十一号的合影'),
    sketch:t('graph sketch','图论草稿'),annotated:t('annotated sketch','带批注的草稿'),
    ticket:t('paper slip','票根'),leaf:t('fallen leaf','落叶'),key:t('house key','小窝钥匙'),
  };
  const art=createEveningRoomArt(scene,home,lang);
  const tour=createHillsideTour({scene,world,home,lang,traveler,activities,evening,stage,getCamera,art});
  const threshold=world.obstacles.find(box=>box.name==='Home · doorway');
  const support=world.obstacles.find(box=>box.name==='Home · study chair');
  const chair={x:home.x+hillsideHome.chair.x,z:home.z+hillsideHome.chair.z};
  const roomView={x:home.x-4.57,y:1.26,z:home.z-1.72,width:8.4,height:6.20};
  // Look below the canopy from the street. A short offset also keeps the
  // houses across the road behind the camera, with the car and door in frame.
  const entranceView={allowFollow:true,x:home.x-4.1,y:1.5,z:home.z+3.05,width:10.4,height:5.9,
    cameraOffset:new Vector3(7.55,.85,3.85)};
  const door={id:'home-evening-door',site:'home',x:home.x-2.42,z:home.z+2.13,radius:1.02,
    pinX:home.x-2.42,pinY:2.67,pinZ:home.z+1.25,mesh:art.door,
    view:entranceView,
    approachView() {
      const {x,z}=traveler.root.position;
      if (z<door.z-.4 || Math.hypot(x-door.x,z-door.z)>6.8) return null;
      return traveler.mode==='walk' || Math.abs(traveler.speed)<.35 ? entranceView : null;
    },
    dismountLabel:t('Get out at the front door','在正门下车'),approachLabel:t('Walk to the front door','走到正门'),
    dismountHint:t('The timber door is under the canopy. Leave the car here to try your key.',
      '木门就在雨棚下。把车停在这里，下车试试你的钥匙。'),
    title:t('Residence entrance','住宅正门')};
  const desk={id:'home-evening-desk',site:'home',x:home.x+hillsideHome.deskApproach.x,z:home.z+hillsideHome.deskApproach.z,radius:1.23,pinRange:7,
    pinX:home.x-4.04,pinY:1.94,pinZ:home.z-1.68,
    title:t('The writing corner','屋里的写字桌')};
  const luggage={id:'home-evening-case',site:'home',x:home.x+hillsideHome.caseApproach.x,z:home.z+hillsideHome.caseApproach.z,radius:1.01,pinRange:7,
    pinX:home.x-5.18,pinY:1.39,pinZ:home.z-3.4,mesh:art.luggage,
    title:t('Packing for graduation','毕业行李箱')};
  // Earlier saves can resume with the character centred on the chair. Until
  // they sit again, restore them to clear floor beside it.
  const initial=evening.get(),saved=initial.checkpoint;
  const oldRoom=saved && !initial.homeLayout && saved[0]>=-104.65 && saved[0]<=-98.35 && saved[1]>=38.4 && saved[1]<=45.25;
  const onChair=saved && initial.homeFloor==='main' && Math.hypot(Math.max(0,Math.abs(saved[0]-support.x)-support.halfX),
    Math.max(0,Math.abs(saved[1]-support.z)-support.halfZ))<.27;
  if(!initial.homeLayout || onChair) {
    const landing=initial.door || onChair ? desk : door;
    evening.prepareHome(oldRoom || onChair?[landing.x,landing.z,saved[2]]:saved);
  }
  const court={x:home.x+arrivalCourt.x,z:home.z+arrivalCourt.z};
  let inRoom=false, atDesk=false, packingOpen=false, entering=null;
  const paint=(dt=0,reduced=true,player)=>{
    const state=evening.get();
    const before=art.door.rotation.y;
    art.update({...state,packingOpen},dt,reduced);
    if (before!==art.door.rotation.y && player?.active && player.mode==='walk' &&
      !threshold.blocksCircle(player.x,player.z,.27) &&
      threshold.inSwing(player.x,player.z,.27,before,art.door.rotation.y)) {
      art.door.rotation.y=before;
    }
    threshold.setAngle(art.door.rotation.y);
  };
  paint();
  function enterHouse(destination) {
    if(art.door.rotation.y<hillsideHome.openAngle-.018) entering=destination;
    else {entering=null;activities.walkTo([destination.x,destination.z]);}
    return destination===desk?t('Follow the gallery to the writing desk.','沿门厅走到书房的写字桌旁。'):
      t('Follow the brass inlay to the open tree court.','沿石地的铜线走进门厅，前面就是露天树庭。');
  }
  function writingVisit(state) {
    return state.active && homeMementos(state).some(item=>item!=='key');
  }
  function useDoor() {
    const state=evening.get();
    if(state.door) return enterHouse(writingVisit(state)?desk:court);
    // A first free-roam visit can begin at home as well as outside the classroom.
    evening.set({door:true,...(!state.active && !state.shelf.length?{active:true}:{})});
    return t('The latch clicks. Push the door and come inside.','门锁咔哒一声。推开门，就可以进屋了。');
  }
  function closeDoor() {
    const {x,z}=traveler.root.position;
    if (threshold.inSwing(x,z,.33)) return t('Step back from the door before closing it.','往门外退一步，就能合上门。');
    entering=null;evening.set({door:false});
  }
  function deskLight() {
    const on=!evening.get().lamp;
    evening.set({lamp:on});
    return on?t('The lamp lights the page.','台灯亮了，光刚好落在桌面上。'):
      t('The lamp goes out.','台灯熄了。');
  }
  function sit() {
    atDesk=traveler.sitAt(chair.x,chair.z,0,hillsideHome.chair.height,{support,exit:desk});
    if (!atDesk) return t('Approach the chair from the foot of the rug.','从地毯这边走到椅子旁。');
    return t('You pull the chair up to the writing desk.','你在台灯旁坐下了。');
  }
  function stand() {
    if (atDesk && traveler.standUp()) atDesk=false;
  }
  function leaveItem(id) {
    const state=evening.get();
    if (!state.active || !atDesk || !homeMementos(state).includes(id)) return;
    evening.finish(id);
    return t('You left the '+names[id]+' here. It will be on the desk next time.',
      '收好'+names[id]+'。下次回家，它还会在这张桌上。');
  }
  function pack(id) {
    if (!packingOpen || !packingMementos(evening.get()).includes(id)) return;
    packingOpen=false;
    evening.set({packed:id,keyReturned:false});
    return t('You close the case with the '+names[id]+' inside.',
      '把'+names[id]+'放进行李，合上箱盖。');
  }
  function deskSpot(state) {
    let label,act,mesh;
    if (!state.lamp) {
      label=t('Switch on the desk lamp','打开台灯'); act=deskLight; mesh=art.lamp;
    } else if (!atDesk) {
      label=t('Take a seat','在桌边坐下'); act=sit; mesh=art.seat;
    } else if (state.active) {
      const first=homeMementos(state)[0];
      label=t('Leave the '+names[first]+' here','留下'+names[first]); act=()=>leaveItem(first);
    } else { label=t('Get up','从椅子上起来'); act=stand; mesh=art.seat; }
    const choices=[];
    if(atDesk && state.active) {
      for(const id of homeMementos(state)) choices.push({id:'stash-'+id,
        label:t('Leave '+names[id],'放好'+names[id]),act:()=>leaveItem(id)});
      choices.push({id:'home-stand',label:t('Stand up','起身'),act:stand});
    }
    if(state.lamp)choices.push({id:'desk-postcard',postAction:true,label:t('Read a postcard','读黄花园明信片'),act(){
      document.dispatchEvent(new Event('islandpostcard'));
      return t('The journal opens on the desk.','桌上的手记翻开了。');
    }});
    if(state.lamp) choices.push({id:'desk-light',mesh:art.lamp,label:t('Switch off the lamp','熄灯'),act:deskLight});
    const hint=state.active && atDesk
      ?t('Choose one thing to leave on the desk at the end of this evening.','选一件今天带回的东西留在桌上，收起这个傍晚。')
      :state.deskItem?t('On the desk from your last evening: '+names[state.deskItem]+'.','桌上还留着上次收好的'+names[state.deskItem]+'。')
      :t('A chair, a lamp and a little space of your own.','一把椅子，一盏台灯，一点属于自己的空间。');
    return {...desk,label,mesh,act,hint,choices,view:roomView};
  }
  function caseSpot(state) {
    const options=packingOpen ? packingMementos(state).map(id=>({id:'pack-'+id,
      label:t('Pack the '+names[id],'把'+names[id]+'装箱'),act:()=>pack(id)})) : [];
    if(packingOpen && options.length===1) options.push({id:'return-key',label:t('Return the key','把钥匙还回去'),act(){
      packingOpen=false;evening.set({packed:'',keyReturned:true});return t('The key stays behind.','把钥匙放在门边，空着手告别。');
    }});
    return {...luggage,view:roomView,choices:options,
      label:packingOpen?t('Put the case away','放回箱子'):t('Choose a graduation keepsake','挑一件毕业行李'),
      hint:packingOpen && state.packed?t('Only one item. Replace '+names[state.packed]+'?','只能带一件。要替换箱里的'+names[state.packed]+'吗？'):packingOpen?t('Imagine moving out on graduation day. Which one thing would you take?',
        '想象毕业搬走的那天。钥匙和你在这里留下的东西，你会带走哪一件？'):
        state.keyReturned?t('The key was returned.','钥匙已交还。'):state.packed?t('In your case: '+names[state.packed]+'.','你选进毕业行李的是'+names[state.packed]+'。'):
        t('There is a travel case on the bench by the wall.','靠墙的矮凳上放着一只行李箱。'),
      act(){packingOpen=!packingOpen;}};
  }
  return {
    restoreHomeCheckpoint:tour.restoreHomeCheckpoint,
    visitHillsideRoom:tour.visitHillsideRoom,
    homePinVisible:tour.homePinVisible,
    interactions() {
      const state=evening.get();
      const spots=tour.level==='main'?[{...door,act:useDoor,label:state.door?t('Walk inside','走进屋里'):t('Unlock the front door','用钥匙开门'),
        hint:t('From the covered drop-off, the brass lines in the hall lead toward the tree. The writing desk is just inside on the left.',
          '从雨棚下进门，地上的铜线通向树庭。左手边是书房。'),
        choices:state.door && !inRoom?[
          writingVisit(state)?{id:'home-enter-court',label:t('Walk to the tree court','去树庭'),act:()=>enterHouse(court)}:
            {id:'home-enter-study',label:t('Go to the study','去书房'),act:()=>enterHouse(desk)},
          {id:'close-front-door',label:t('Close the door','关门'),act:closeDoor}]:[]}]:[];
      if(tour.level==='main' && state.door && inRoom) {
        spots.push(deskSpot(state));
        if(!atDesk) spots.push(caseSpot(state));
      }
      return spots.concat(tour.interactions());
    },
    update(elapsed,dt,player) {
      const x=player.x-home.x,z=player.z-home.z;
      const walking=player.active && player.mode==='walk';
      tour.update(elapsed,dt,player);
      inRoom=Boolean(tour.level==='main' && walking && insideHome(x,z));
      // Keep an open exit while the player is behind the threshold (a new
      // evening or another tab can have reset the persisted door state).
      if(inRoom && !evening.get().door) evening.set({door:true});
      if (atDesk && (!inRoom || !traveler.isSeated)) atDesk=false;
      if (packingOpen && (!inRoom || Math.hypot(player.x-luggage.x,player.z-luggage.z)>luggage.radius+.15)) packingOpen=false;
      paint(dt,player.reduced,player);
      if (entering) {
        if (!walking || player.paused || Math.hypot(player.x-door.x,player.z-door.z)>door.radius+.1) entering=null;
        else if (art.door.rotation.y>=hillsideHome.openAngle-.018) {
          const next=entering;entering=null;activities.walkTo([next.x,next.z]);
        }
      }
    },
    dispose() { threshold.setAngle(0); stand(); tour.dispose(); art.dispose(); },
  };
}
