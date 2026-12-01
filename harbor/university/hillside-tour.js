import {Group,Vector3} from 'three';
import {hillsideHome,insideHillsideLot,insideHome,setHomeStorey} from './hillside-layout.js';
import {createHillsideSocial,socialStops} from './hillside-social.js';
import {buildHillsidePrivate,upperStops} from './hillside-private.js';
import {buildHillsideEntertainment,lowerStops} from './hillside-entertainment.js';
import {terraceStops} from './hillside-terrace.js';
import {createHillsideLighting} from './hillside-lighting.js';
import {createHillsideEveningLight} from './hillside-evening-light.js';
import {hillsideLightMode} from './daylight.js';
import {createHillsideActivities} from './hillside-activities.js';
import {createHillsideComfort} from './hillside-comfort.js';
import {createBedroomMorning} from './hillside-bedroom-morning.js';
import {createPoolsideSky} from './hillside-blue-hour.js';
import {visibleHousePin} from './hillside-sightlines.js';
import {arrivalCourt} from './hillside-arrival.js';

const court={id:'hillside-courtyard',...arrivalCourt,
  zh:'树庭',en:'Tree court',detailZh:'顺着石地上的铜线看过去，枝叶伸进两翼之间的天井，右边是三盏高低错落的吊灯。',
  detailEn:'Follow the brass joints toward the tree in the open court between the wings. Three pendant drops hang high on the right.'};
const stopsByFloor={main:[...socialStops,court,...terraceStops],upper:upperStops,lower:lowerStops};

function disposeFurnishings(root) {
  const geometries=new Set(),materials=new Set(),maps=new Set();
  root.traverse(node=>{
    if(!node.isMesh) return;
    geometries.add(node.geometry);
    for(const material of [].concat(node.material)) {
      materials.add(material);
      for(const texture of Object.values(material)) if(texture?.isTexture) maps.add(texture);
    }
  });
  for(const g of geometries) g.dispose();
  for(const m of materials) m.dispose();
  for(const texture of maps) texture.dispose();
  root.removeFromParent();
}

export function createHillsideTour({scene,world,home,lang,traveler,activities,evening,stage,getCamera,art}) {
  const t=(en,zh)=>lang==='zh'?zh:en;
  const floorName={main:t('Main · Living and pool','一楼 · 起居与泳池'),
    upper:t('Upper · Bedroom suites','二楼 · 卧室套房'),lower:t('Lower · Cinema and spa','下层 · 影院与康体')};
  const root=new Group();root.position.set(home.x,0,home.z);scene.add(root);
  const main=createHillsideSocial();root.add(main);
  const upper=buildHillsidePrivate(root);upper.position.y+=hillsideHome.upperRise;
  const lower=buildHillsideEntertainment(root);
  const groups=Object.fromEntries(['roof','upper','upper slab','ground fixed','main shell','terrace']
    .map(name=>[name,scene.getObjectByName('Hillside · '+name)]));
  const planCuts=[];
  root.traverse(node=>{if(node.userData.hideInPlan) planCuts.push(node);});
  const lighting=createHillsideLighting();
  lighting.apply(root,art.root,...Object.values(groups));
  const lamplight=createHillsideEveningLight(home,main,upper,groups['ground fixed'],groups['main shell'],groups['upper slab'],groups.upper,groups.roof);
  const actions=createHillsideActivities({scene,lang});
  const comfort=createHillsideComfort({home,lang,traveler,activities,world,scene});
  const bedroom=createBedroomMorning({scene,home,world,upper,traveler,activities,lang,getCamera});
  const poolSky=createPoolsideSky(scene,lang);
  const lift={x:home.x+hillsideHome.lift.x,z:home.z+hillsideHome.lift.z};
  let level='main',selected=null,near=false,drawFurniture=true;
  const center=new Vector3(home.x,2,home.z-12),projected=new Vector3();
  function furnitureInView(player) {
    const camera=getCamera?.();
    if(!camera) return true;
    if(player.active && Math.hypot(player.x-center.x,player.z-center.z)<48) return true;
    if(camera.isPerspectiveCamera) return camera.position.distanceToSquared(center)<48*48;
    const width=(camera.right-camera.left)/camera.zoom, height=(camera.top-camera.bottom)/camera.zoom;
    // On the island overview an entire armchair occupies only a few pixels.
    // Keep its silhouette and terrace visible, and redraw the furnishings when
    // the visitor zooms in on the house, even with the car parked elsewhere.
    const maxSpan=(stage?.clientHeight || 600)*(drawFurniture ? .16 : .125);
    if(height>maxSpan) return false;
    projected.copy(center).project(camera);
    return Math.abs(projected.x)<1+56/width && Math.abs(projected.y)<1+40/height && Math.abs(projected.z)<=1;
  }
  function show(name,visible) { if(groups[name]) groups[name].visible=visible; }
  function paint(cut=false,first=false,displayedFloor=level) {
    const above=displayedFloor!=='lower', top=displayedFloor==='upper' || !cut || first;
    show('roof',above && (!cut || first));
    show('upper',above && (!cut || first));
    show('upper slab',above && top);
    show('ground fixed',above);
    show('main shell',above && (!cut || first || displayedFloor==='upper'));
    show('terrace',above);
    main.visible=above && drawFurniture;art.study.visible=above && drawFurniture;art.door.visible=above;
    upper.visible=above && top && drawFurniture;
    lower.visible=!above;
    for(const group of planCuts) group.visible=!cut || first;
  }
  function enable(next) {
    level=next;setHomeStorey(scene,level);
    for(const o of world.obstacles) if(o.homeStorey) o.enabled=o.homeStorey===level;
  }
  function place(next,x,z,yaw) {
    if(traveler.mode!=='walk') return false;
    activities.stopMouse?.();
    traveler.stop?.();
    if(traveler.isSeated && !traveler.standUp()) return false;
    enable(next);
    if(!traveler.canWalkAt(x,z)) {x=lift.x;z=lift.z;}
    traveler.reset(x,z,yaw);
    traveler.setStorey(next==='main'?null:next==='upper'?hillsideHome.upperRise:0);
    bedroom.checkLocation(next,true,x,z);
    near=true;selected=null;drawFurniture=true;
    paint(true,stage?.dataset.cameraView==='first');
    evening.set({door:true,homeFloor:next,checkpoint:[x,z,yaw]});
    return true;
  }
  function moveLift(next) {
    if(!place(next,lift.x,lift.z,Math.PI/2)) return;
    return floorName[next];
  }
  function station(s) {
    const rise=level==='upper'?hillsideHome.upperRise:0;
    const x=home.x+s.x,z=home.z+s.z;
    const looking=selected===s.id;
    return {id:s.id,site:'home',x,z,radius:1.15,pinRange:8,pinY:1.58+rise,
      title:t(s.en,s.zh),hint:t(s.detailEn,s.detailZh),label:looking?t('Return to exploring','继续走走'):t('Take a closer look','走近看看'),
      act(){selected=looking?null:s.id;},choices:[...actions.choices(s.id),...comfort.roomChoices(s.id),
        ...(s.id==='hillside-primary-suite'?[bedroom.roomChoice()]:[]),
        ...(s.id==='hillside-sundeck'?[poolSky.choice()]:[])],
      view:looking?{x:home.x+s.target[0],z:home.z+s.target[1],y:1.05+rise,width:9.8,height:7.4}:undefined};
  }
  function interfaces() {
    if(!near) return [];
    const rise=level==='upper'?hillsideHome.upperRise:0;
    return [{id:'home-lift',site:'home',...lift,pinY:2.1+rise,pinRange:10,radius:1.4,
      title:t('House lift','住宅电梯'),label:t('Choose a floor','选择楼层'),hint:floorName[level],act:()=>floorName[level],
      choices:Object.keys(floorName).filter(id=>id!==level).map(id=>({id:'home-level-'+id,label:floorName[id],act:()=>moveLift(id)}))},
      ...stopsByFloor[level].map(station),
      ...(level==='upper'?bedroom.stations():[]),
      ...(level==='main'?comfort.stations(actions.choices('hillside-living'),poolSky.choice()):[])];
  }
  paint();
  return {
    get level(){return level;},interactions:interfaces,
    homePinVisible(eye,site) {
      if(bedroom.isResting && stage?.dataset.cameraView==='first') return false;
      return visibleHousePin(level,eye.x-home.x,eye.z-home.z,(site.pinX??site.x)-home.x,(site.pinZ??site.z)-home.z);
    },
    update(elapsed,dt,player,atDoor) {
      const lightMode=hillsideLightMode(scene,evening.get().active);
      lamplight.update(lightMode,main.userData.isSocialLightOn('pendants'),main.userData.isSocialLightOn('hearth'),
        upper.userData.bedroomCurtainAperture?.()??1);
      const x=player.x-home.x,z=player.z-home.z, walking=player.active && player.mode==='walk';
      if(level!=='main' && (player.mode!=='walk' || !insideHillsideLot(x,z) || traveler.walkingStoreyHeight===null)) {
        enable('main');traveler.setStorey();selected=null;
      }
      near=Boolean(walking && insideHillsideLot(x,z) && (level!=='main' || evening.get().door));
      poolSky.update(near);
      const cut=near && (level!=='main' || insideHome(x,z) || atDoor || terraceStops.some(s=>Math.hypot(x-s.x,z-s.z)<3));
      drawFurniture=furnitureInView(player);
      lighting.update(drawFurniture,lightMode);
      paint(cut,stage?.dataset.cameraView==='first',player.active?level:'main');
      if(selected) {
        const stop=stopsByFloor[level].find(s=>s.id===selected);
        if(!near || !stop || Math.hypot(x-stop.x,z-stop.z)>1.4) selected=null;
      }
      actions.update(elapsed,dt,level,player);
      comfort.update(level,player);
      bedroom.update(level,player,dt);
    },
    restoreHomeCheckpoint(point,savedFloor) {
      if(point && savedFloor==='main') {
        const safe=comfort.resume(point);
        if(safe) return place('main',...safe);
      }
      if(!point || !['upper','lower'].includes(savedFloor) || !insideHillsideLot(point[0]-home.x,point[1]-home.z)) return false;
      return place(savedFloor,...(savedFloor==='upper'?bedroom.safeCheckpoint(point):point));
    },
    visitHillsideRoom(id) {
      const bedside=bedroom.arrival(id);
      if(bedside) return place('upper',...bedside);
      const seat=comfort.arrival(id);
      if(seat) return place('main',...seat);
      for(const [floor,stations] of Object.entries(stopsByFloor)) {
        const s=stations.find(s=>s.id===id);
        if(s) {
          const [lookX,lookZ]=s.arrivalTarget??s.target;
          return place(floor,home.x+s.x,home.z+s.z,Math.atan2(s.z-lookZ,lookX-s.x));
        }
      }
      return false;
    },
    dispose() {
      bedroom.dispose();comfort.dispose();poolSky.dispose();actions.dispose();lamplight.dispose();lighting.dispose();
      enable('main');traveler.setStorey();paint();disposeFurnishings(root);
    },
  };
}
