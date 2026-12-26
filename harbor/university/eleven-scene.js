import * as THREE from 'three';
import {createBumpActor} from './bump-actor.js';
import {createElevenModel} from './eleven-model.js';
import {setCampusScene} from './campus-company.js';
import {createElevenPlaces, elevenPlots} from './eleven-places.js';
import {createElevenPickup} from './eleven-pickup.js';
import {createElevenPendulum} from './eleven-world-pendulum.js';
import {elevenMeetingPlaces} from './content.js';
import {createRounds,visitRemark} from './campus-rounds.js';

const center = {
  stand:{x:-43.4,z:1.72}, host:{x:-45.40,z:1.12,y:-.013,yaw:1.23},
  pin:{x:-43.40,y:2.74,z:.10},
};
const locations = {...elevenPlots,center};
const point = ({x,z}) => [x,z];
const gap = (a,b) => Math.hypot(a.x-b.x,a.z-b.z);
const radius = 1.55;

// Both props share the same hand socket. Their local X axis crosses the palm.
function createProps(hand) {
  const weight=new THREE.Group(), skewer=new THREE.Group();
  const material=new THREE.MeshStandardMaterial({roughness:.78,flatShading:true});
  const shapes=[], paints=[];
  function cylinder(root,x,r,len,color) {
    const geometry=new THREE.CylinderGeometry(r,r,len,10);
    const paint=material.clone(); paint.color.set(color);
    const piece=new THREE.Mesh(geometry,paint);
    piece.rotation.z=Math.PI/2; piece.position.x=x;
    piece.castShadow=true; root.add(piece); shapes.push(geometry); paints.push(paint);
  }
  cylinder(weight,0,.024,.37,0xbac6b8);
  for (const s of [-1,1]) {
    cylinder(weight,s*.16,.105,.088,0x435151);
    cylinder(weight,s*.207,.084,.026,0x718079);
  }
  cylinder(skewer,0,.009,.38,0xe0b981);
  for (const x of [-.026,.051,.124]) cylinder(skewer,x,.041,.057,0xab5836);
  for (const prop of [weight,skewer]) {
    prop.position.set(0,-.071,.024); prop.visible=false; hand.add(prop);
  }
  return {weight,skewer,dispose() {
    weight.removeFromParent(); skewer.removeFromParent(); material.dispose();
    for (const shape of shapes) shape.dispose();
    for (const paint of paints) paint.dispose();
  }};
}

export function createElevenScene({scene,lang,traveler,world,activities,openEleven,evening}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const titles=Object.fromEntries(elevenMeetingPlaces.map(place=>[place.id,place[lang]]));
  const art=createElevenPlaces(scene,lang);
  // The fence is built after the static campus and has its own batch.
  world.setSightline?.include?.(art.yard);
  const board=createElevenPendulum({lang});
  board.root.position.set(center.pin.x,world.heightAt?.(center.pin.x,center.pin.z)??-.013,center.pin.z);
  scene.add(board.root);
  const rounds=createRounds(scene.userData.campusPeriod);
  let place=rounds.first, destination=null, path=[], next=0;
  const host=createElevenModel(scene,locations[place].host);
  const props=createProps(host.hand);
  const game=createElevenPickup({scene,host,traveler,hoop:art.hoop,lang,onPalmTap:()=>{
    if (evening?.get().active) evening.set({friend:'eleven'});
  }});
  const closeViews={
    canteen:{x:-23.7,y:1.07,z:24.1,width:7.2,height:5.6},
    center:{x:-43.65,y:1.21,z:.46,width:6.8,height:5.0},
    court:{x:-37.15,y:1.46,z:19.6,width:11.2,height:8.6},
    gym:{x:-45.05,y:.95,z:20.7,width:6.4,height:5.0},
  };
  let meal=false,mealTime=0,experiment=false,gymStarted=false,playing=false;
  const carryPoint=new THREE.Vector3(), trayTarget=new THREE.Vector3();
  const setDown=art.lunchSeat.clone(); setDown.x-=.25;
  const smooth=THREE.MathUtils.smoothstep;
  let gesture='idle',age=0,duration=0,courtGesture='',courtGestureTime=0;
  const bump=createBumpActor(host.root,{id:'eleven',radius:.34,groundAt:world.heightAt,
    available:()=>!destination && !playing && !duration && !meal});
  function placeLunch(dt,player) {
    const carrying=place==='canteen' && !destination;
    art.lunchTray.visible=carrying;
    if (!meal) mealTime=0;
    else mealTime=player.reduced?2.1:Math.min(2.1,mealTime+dt);
    art.updateMeal(smooth(mealTime,0,.70));
    if (!carrying) return null;
    // A short step brings his hands to the near table edge. Once the base
    // contacts the wood, the tray slides the last quarter-unit across it.
    const step=smooth(mealTime,.30,.89)*(1-smooth(mealTime,1.54,2.06));
    if (!bump.active) host.root.position.x=locations.canteen.host.x+.20*step;
    host.root.localToWorld(carryPoint.set(0,1.16,.36));
    const putDown=smooth(mealTime,.52,1.38);
    const tray=art.lunchTray.position;
    tray.lerpVectors(carryPoint,setDown,putDown);
    tray.y+=.052*Math.sin(putDown*Math.PI);
    tray.lerp(art.lunchSeat,smooth(mealTime,1.38,1.72));
    if (mealTime>=1.48) return null;
    host.root.worldToLocal(trayTarget.copy(tray));
    trayTarget.z-=.03+.16*putDown;
    return trayTarget;
  }
  function act(kind,seconds) {gesture=kind;age=0;duration=seconds;}
  function invite(key,scheduled=false) {
    if (!locations[key] || bump.active) return false;
    if (key===destination || (!destination && key===place)) {
      if(!scheduled) rounds.reserve();
      return true;
    }
    const route=activities.planFootpath(point(game.returnSpot??host.root.position),point(locations[key].host));
    if (!route) return false;
    if(!scheduled) rounds.reserve();
    playing=false; game.reset(); experiment=false; gymStarted=false; meal=false;
    duration=0; destination=key; path=route.points; next=1;
    return true;
  }
  function rendezvous(key) {
    if (!locations[key]) return false;
    if (!activities.walkTo(point(locations[key].stand),titles[key]+t(' · Eleven',' · 找十一号'))) return false;
    return invite(key);
  }
  function walk(dt) {
    if (!destination) return;
    let remaining=dt*2.24;
    const p=host.root.position;
    while (remaining>0 && next<path.length) {
      const [x,z]=path[next], dx=x-p.x,dz=z-p.z,dist=Math.hypot(dx,dz);
      if (dist>.001) {
        host.root.rotation.y=Math.atan2(dx,dz);
        const step=Math.min(remaining,dist)/dist;
        p.x+=dx*step; p.z+=dz*step; remaining-=dist*step;
      }
      if (dist<=.001 || Math.hypot(x-p.x,z-p.z)<.0001) next++;
    }
    p.y=world.heightAt?.(p.x,p.z)??-.013;
    if (next>=path.length) {
      place=destination; destination=null; path=[];
      host.root.rotation.y=locations[place].host.yaw;
      act('greet',.92);
    }
  }
  function chat(key,view='chat') { openEleven?.({place:key,view}); }
  function activity(key) {
    if (key==='court') {
      const gameUI=game.describe();
      return {...gameUI,view:playing?closeViews.court:null,act:gameUI.act && (()=>{playing=true;return gameUI.act();})};
    }
    if (key==='center') return {hint:board.caption(),view:experiment?closeViews.center:null,
      mesh:board.root,label:t('Release it from the side','从一侧松手'),
      act:()=>{experiment=true; board.release('swing'); act('greet',.80);},
      choices:[
        {id:'eleven-rotate',label:t('Push from the bottom','从最低点推一把'),act:()=>{experiment=true;board.release('rotate');}},
        {id:'eleven-step',label:t('Show the next instant','看下一刻'),act:()=>{experiment=true;board.step();}},
        {id:'eleven-detail',label:t('Study the phase portrait','细看相图'),act:()=>chat('center','pendulum')},
      ]};
    if (key==='gym') return {view:gymStarted?closeViews.gym:null,
      hint:gymStarted?t('He curls the dumbbell. “Let me finish this set, then show me that page.”','他举起哑铃。「等我做完这组。那页推导你先留着啊。」'):
        t('No half-court game today. He brought his trainers anyway.','没约到半场球，他就来这儿练一组。'),
      label:t('Count a set with him','帮他数一组'),act:()=>{gymStarted=true;act('lift',7.2);}};
    if (meal && mealTime<1.73) return {view:closeViews.canteen,
      hint:t('Chenxu slides his skewers aside. Eleven steps up with his tray.','晨旭把烤串挪向自己，十一号端着饭菜凑到桌边。')};
    return {mesh:art.tray,view:meal?closeViews.canteen:null,
      hint:meal?t('He sets down his tray across from Chenxu. “All right, finish the part you skipped.”',
        '十一号把餐盘往对面一放。「刚才只说了一半吧？剩下的慢慢讲。」'):
        t('He spots the plate of skewers before he spots you. Make room across the table.',
          '十一号先认出了那一大盘烤串。把盘子挪一挪，给他腾个位置。'),
      label:meal?t('Share a skewer','分他一串'):t('Make room for Eleven','挪开烤串，给他腾个位'),
      act:()=>{if (meal) act('eat',3.3); else {meal=true;mealTime=0;}}};
  }
  function station(key) {
    const plot=locations[key], here=place===key&&!destination;
    const base={id:'eleven-'+key,site:'center',fieldUI:'eleven',...plot.stand,radius,pinRange:here?14:9,
      pinX:plot.pin.x,pinY:plot.pin.y,pinZ:plot.pin.z, title:titles[key]+(here?' · '+t('Eleven','十一号'):'')};
    if (!here) {
      if (destination===key) return {...base,hint:t('Eleven is walking over. Follow the orange basketball on the minimap.',
        '十一号正往这边走。小地图上的橙色篮球就是他。')};
      return {...base,hint:t('Meet Eleven here for a '+({court:'half-court game',center:'pendulum experiment',gym:'workout',canteen:'meal'})[key]+'.',
        '叫十一号来'+({court:'打一会儿球',center:'一起看单摆',gym:'练一组',canteen:'一起吃饭'})[key]+'。'),
        label:t('Invite Eleven here','约十一号过来'),act:()=>invite(key)?undefined:t('He cannot get through just now. Try again in a moment.','他那边暂时过不来，等一下再叫他。')};
    }
    const state=activity(key);
    const choices=[...(state.choices||[])];
    if(!playing && !experiment && !gymStarted && !meal && !duration){
      const next=rounds.next(place);
      state.meta=visitRemark(key,lang);
      choices.push({id:'eleven-walk-'+next,label:t('Go together · ','一起去 · ')+titles[next],
        act:()=>rendezvous(next)?undefined:t('Let’s try that path again in a moment.','等一下，我们再试试那条路。')});
    }
    choices.push({id:'eleven-chat',label:t('Talk with Eleven','和十一号聊聊'),act:()=>chat(key)});
    return {...base,mesh:host.root,...state,choices};
  }
  return {
    get position(){return host.root.position;}, getPlace:()=>destination||place,
    itinerary:()=>({place:destination||place,moving:Boolean(destination),next:rounds.next(destination||place)}),
    interactions:()=>Object.keys(locations).map(station), rendezvous, invite, bumpTargets:[bump],
    update(elapsed,dt,player) {
      const delta=player.paused?0:Math.max(0,dt);
      if (!bump.active) walk(delta);
      const near=player.mode==='walk' && player.active && !destination && gap(player,locations[place].stand)<=radius+.75;
      if(player.active && !player.paused) rounds.update(scene.userData.campusPeriod,delta,place,
        near || destination || bump.active || playing || meal || duration || experiment || gymStarted,
        step=>invite(step,true));
      setCampusScene('eleven',destination?null:place==='canteen'?'lunch':place);
      if (!near && !player.paused) {
        if (playing) game.reset();
        playing=false; experiment=false; gymStarted=false; meal=false;
      }
      if (duration>0) {age+=delta; if (age>=duration) duration=0;}
      const displayBall=place==='court'&&!destination;
      if (displayBall && game.gesture===courtGesture) courtGestureTime+=delta;
      else {courtGesture=displayBall?game.gesture:'';courtGestureTime=0;}
      const tray=placeLunch(delta,player);
      host.update(elapsed,delta,{...player,reducedMotion:player.reduced,speed:destination?2.24:game.walkSpeed,
        available:!destination && !bump.active && !duration && !playing && !experiment && !gymStarted && !meal,
        gesture:duration>0?gesture:displayBall?courtGesture:'idle',
        gestureTime:duration>0?age:displayBall?courtGestureTime:undefined,
        ballVisible:displayBall && game.ballVisible,trayTarget:tray,palmTap:game.palmTarget});
      props.weight.visible=place==='gym'&&!destination;
      props.skewer.visible=meal && gesture==='eat' && duration>0;
      if (displayBall && !player.paused) game.update(delta,player);
      board.update(delta,experiment && near);
    },
    dispose(){setCampusScene('eleven',null);game.dispose();props.dispose();host.dispose();board.dispose();art.dispose();},
  };
}
