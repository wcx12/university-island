import {BoxGeometry,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {hillsideHome} from './hillside-layout.js';
import {ownerBed} from './hillside-private.js';

// The +Z end carries the headboard. The right pillow sits .526 m off centre.
const pillowSide=.526, hipsZ=-.08, beddingHeight=.61;
const front={x:ownerBed.x+1.68,z:ownerBed.z-.30};
const byWindow={x:-11.26,z:-13.03};
const yaw=Math.PI/2;
const viewOffset=new Vector3(21,27,-35).normalize().multiplyScalar(235);

export function createBedroomMorning({scene,home,world,upper,traveler,activities,lang,getCamera}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const floor=hillsideHome.upperRise+.18;
  const bedX=home.x+ownerBed.x+pillowSide, bedZ=home.z+ownerBed.z+hipsZ;
  const aisle={x:home.x+front.x,z:home.z+front.z};
  const windowSpot={x:home.x+byWindow.x,z:home.z+byWindow.z};
  const support=world.obstacles.find(o=>o.homeStorey==='upper' &&
    Math.abs(o.x-home.x-ownerBed.x)<.015 && Math.abs(o.z-home.z-ownerBed.z)<.015);
  const hit=new Mesh(new BoxGeometry(2.26,.46,2.42),new MeshBasicMaterial({visible:false}));
  hit.position.set(home.x+ownerBed.x,floor+.40,home.z+ownerBed.z);
  hit.name='Hillside · suite mattress interaction';hit.visible=false;scene.add(hit);
  const curtains=upper.userData;
  let onBed=false;
  const getPhase=()=>scene.userData.hillsideMorningPhase;
  const distance=point=>Math.hypot(traveler.root.position.x-point.x,traveler.root.position.z-point.z);
  function reset() {
    onBed=false;delete scene.userData.hillsideMorningPhase;
    if(!curtains.bedroomCurtainsOpen()) curtains.setBedroomCurtains(true);
  }
  function sleep() {
    if(traveler.mode!=='walk' || traveler.isSeated) return;
    if(distance(aisle)>.85) {activities.walkTo([aisle.x,aisle.z]);return;}
    if(!traveler.lieDownAt(bedX,bedZ,yaw,beddingHeight,{support,exit:aisle})) return;
    onBed=true;scene.userData.hillsideMorningPhase='night';
    curtains.setBedroomCurtains(false);
  }
  function wake() {
    if(onBed && traveler.wakeInBed()) scene.userData.hillsideMorningPhase='dawn';
  }
  function rise() {
    if(!onBed || !traveler.standUp()) return;
    onBed=false;
    if(getPhase()==='night') reset();
  }
  const curtainLabel=()=>curtains.bedroomCurtainsOpen()?t('Close the curtains','合上窗帘'):t('Open the curtains','拉开窗帘');
  const changeCurtains=()=>curtains.setBedroomCurtains(!curtains.bedroomCurtainsOpen());
  const curtainChoice=()=>({id:'house-bed-curtains',label:curtainLabel(),act:changeCurtains});
  function checkLocation(level,active,x,z) {
    const dx=x-home.x,dz=z-home.z;
    const inSuite=level==='upper' && active && dx>=-15.49 && dx<=-4.77 && dz>=-14.08 && dz<=-7.85;
    if(!inSuite) {
      if(onBed) traveler.standUp();
      if(onBed || getPhase() || !curtains.bedroomCurtainsOpen()) reset();
    } else if(onBed && !traveler.isLyingDown) {
      onBed=false;
      if(getPhase()==='night') reset();
    }
  }
  function bedStation() {
    const asleep=onBed && getPhase()==='night';
    const choices=asleep?[{id:'house-bed-rise',label:t('Get out of bed','起床'),act:rise}]:
      [curtainChoice()];
    return {id:'hillside-bed',site:'home',x:onBed?bedX:aisle.x,z:onBed?bedZ:aisle.z,
      radius:.85,pinX:bedX,pinY:floor+1.05,pinZ:bedZ,pinRange:5.5,mesh:hit,
      title:t('Primary bedroom','主卧床边'),
      hint:asleep?t('Rest awhile. Wake up whenever you like.','夜里很静。想看天亮时，就醒来吧。'):
        onBed?t('Light is coming through the curtains. You can open them from your pillow.','窗帘后透进天光。躺着也可以拉开窗帘。'):
        t('From the pillows you can see the windows overlooking the pool.','从枕边看过去，是临池的一整面窗。'),
      label:asleep?t('Wake up','醒来'):onBed?t('Get out of bed','起床'):t('Lie down to rest','上床休息'),
      choices,act:asleep?wake:onBed?rise:sleep,
      view:onBed?{x:bedX,y:floor+.90,z:bedZ,width:5.8,height:4.4,cameraOffset:viewOffset}:undefined};
  }
  function windowStation() {
    return {id:'hillside-bedroom-window',site:'home',...windowSpot,radius:.85,
      pinX:windowSpot.x,pinY:floor+1.66,pinZ:home.z-13.76,pinRange:4.3,
      title:t('Bedroom window','主卧窗边'),label:curtainLabel(),act:changeCurtains,
      hint:t('From here the glass looks straight across the pool terrace.','站在窗前，可以俯看池畔的露台。')};
  }
  return {
    get isResting() {return onBed && traveler.isLyingDown;},
    stations:()=>[bedStation(),windowStation()],
    roomChoice:()=>({id:'house-to-bed',label:distance(aisle)<=.85?t('Lie down to rest','上床休息'):t('Walk to the bedside','走到床边'),act:sleep}),
    arrival(id) {
      if(id==='hillside-bed') return [aisle.x,aisle.z,Math.atan2(aisle.z-bedZ,bedX-aisle.x)];
      if(id==='hillside-bedroom-window') return [windowSpot.x,windowSpot.z,yaw];
      return null;
    },
    safeCheckpoint(point) {
      if(Math.hypot(point[0]-bedX,point[1]-bedZ)>=.06) return point;
      if(onBed) rise();
      reset();
      return [aisle.x,aisle.z,point[2]];
    },
    checkLocation,
    update(level,player,dt) {
      checkLocation(level,player.active && player.mode==='walk',player.x,player.z);
      curtains.updateBedroomCurtains(dt,player.reduced,getCamera?.());
    },
    dispose() {
      if(onBed) traveler.standUp();
      reset();hit.removeFromParent();hit.geometry.dispose();hit.material.dispose();
    },
  };
}
