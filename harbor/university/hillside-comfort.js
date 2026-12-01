import {BoxGeometry,Mesh,MeshBasicMaterial,Vector3} from 'three';
import {livingSofa} from './hillside-social.js';
import {poolDaybed} from './hillside-terrace.js';
import {createHillsideStereo} from './hillside-stereo.js';

export function createHillsideComfort({home,lang,traveler,activities,world,scene}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const stereo=createHillsideStereo();
  const hiddenMaterial=new MeshBasicMaterial({visible:false});
  function spot(id,furniture,details) {
    const [cx,cz]=furniture.center;
    const x=home.x+cx, z=home.z+cz;
    const support=world.obstacles.find(o=>o.homeStorey==='main' && Math.abs(o.x-x)<.015 && Math.abs(o.z-z)<.015);
    const mesh=new Mesh(new BoxGeometry(support.halfX*2,.50,support.halfZ*2),hiddenMaterial);
    mesh.name='Hillside · '+id+' interaction';
    mesh.position.set(x,.62,z);mesh.visible=false;scene.add(mesh);
    return {
      id,support,mesh,yaw:furniture.yaw,height:furniture.height,
      x:x+furniture.approachOffset[0],z:z+furniture.approachOffset[1],
      seatX:x+furniture.seatOffset[0],seatZ:z+furniture.seatOffset[1],...details,
    };
  }
  const sofa=spot('hillside-sofa',livingSofa,{
    cameraOffset:new Vector3(-14,27,-42).normalize().multiplyScalar(235),
    title:t('Pool-facing sofa','临池沙发'),
    label:t('Sit on the sofa','坐到沙发上'),walkLabel:t('Walk to the sofa','走到沙发旁'),
    hint:t('Sit on the middle cushion. The two walnut speakers sit on the brass side tables.','坐在中间的沙发垫上。两只胡桃木音箱摆在黄铜边桌上。'),
    occupiedHint:t('From the sofa you can see the pool through the glass and listen to the stereo.','透过落地玻璃可以看见泳池。打开边桌音响，坐一会儿。'),
  });
  const daybed=spot('hillside-daybed',poolDaybed,{
    cameraOffset:new Vector3(-34,23,-24).normalize().multiplyScalar(235),
    title:t('Teak daybed','池边日床'),
    label:t('Recline by the pool','躺下看泳池'),walkLabel:t('Walk to the daybed','走到日床旁'),
    hint:t('Step onto the teak deck and settle against the roll cushion.','走到柚木日床边，枕上靠垫就能看到水面。'),
    occupiedHint:t('Look out over the water from the headrest, or drag to look around.','枕着靠垫看向水面，拖动画面可以环顾。'),
  });
  const seats=[sofa,daybed];
  let occupied=null;
  const within=(s,r)=>Math.hypot(traveler.root.position.x-s.x,traveler.root.position.z-s.z)<=r;
  const resting=s=>occupied===s && traveler.isSeated;
  function stand() {
    if(traveler.standUp()) occupied=null;
  }
  function settle(s) {
    if(resting(s)) {stand();return;}
    if(traveler.mode!=='walk' || traveler.isSeated) return;
    if(!within(s,.86)) {
      if(!activities.walkTo([s.x,s.z])) return t('Try the open aisle beside the furniture.','从家具旁的过道靠近一点。');
      return;
    }
    const take=s===daybed?traveler.reclineAt:traveler.sitAt;
    if(take(s.seatX,s.seatZ,s.yaw,s.height,{support:s.support,exit:{x:s.x,z:s.z}})) occupied=s;
    else return t('Step back into the aisle and try again.','退到旁边的过道，再试一次。');
  }
  function stereoChoice() {
    const state=stereo.state;
    const label={
      off:t('Play the stereo','打开音响'),starting:t('Starting the stereo…','音响启动中…'),
      playing:t('Pause the music','暂停音乐'),paused:t('Resume the music','继续播放音乐'),
      error:t('Retry the stereo','重试播放音乐'),unavailable:t('Audio unavailable in this browser','此浏览器不支持播放音乐'),
    }[state];
    return {id:'house-stereo',label,disabled:state==='unavailable',pressed:state==='playing',
      act:()=>{stereo.toggle();}};
  }
  function station(s,extraChoices) {
    const onSeat=resting(s);
    return {id:s.id,site:'home',x:onSeat?s.seatX:s.x,z:onSeat?s.seatZ:s.z,radius:.86,
      pinX:s.seatX,pinY:1.04,pinZ:s.seatZ,pinRange:5.5,mesh:s.mesh,title:s.title,
      label:onSeat?t('Stand up','起身'):s.label,hint:onSeat?s.occupiedHint:s.hint,
      act:()=>settle(s),choices:s===sofa?[stereoChoice(),...extraChoices]:extraChoices,
      view:onSeat?{x:s.seatX,y:1.04,z:s.seatZ,width:6.5,height:5.1,cameraOffset:s.cameraOffset}:undefined};
  }
  return {
    stations(hearth,sky) {return [station(sofa,hearth),station(daybed,[sky])];},
    roomChoices(id) {
      const seat=id==='hillside-living'?sofa:id==='hillside-sundeck'?daybed:null;
      if(!seat) return [];
      const choice={id:seat===sofa?'house-to-sofa':'house-to-daybed',
        label:within(seat,.86)?seat.label:seat.walkLabel,act:()=>settle(seat)};
      return seat===sofa?[choice,stereoChoice()]:[choice];
    },
    arrival(id) {
      const s=seats.find(item=>item.id===id);
      return s && [s.x,s.z,Math.atan2(s.z-s.seatZ,s.seatX-s.x)];
    },
    resume(point) {
      const s=seats.find(item=>Math.hypot(point[0]-item.seatX,point[1]-item.seatZ)<.035);
      return s && [s.x,s.z,point[2]];
    },
    update(level,player) {
      if(occupied && !traveler.isSeated) occupied=null;
      // The divider separates the formal salon from the dining room and glass
      // doors open onto the terrace. Music stays with its room and is opt-in.
      const x=player.x-home.x,z=player.z-home.z;
      if(level!=='main'||!player.active||player.mode!=='walk'||player.paused||
        x< -14.5 || x> -4.55 || z< -12.65 || z> -4.35) stereo.pause();
    },
    dispose() {
      if(occupied) stand();
      stereo.dispose();
      for(const s of seats) {s.mesh.removeFromParent();s.mesh.geometry.dispose();}
      hiddenMaterial.dispose();
    },
  };
}
