import { profileEditions } from './content.js';
import { hasStamp, stampPrefix } from './dining-state.js';
import { createDesk, createCatalogue, createStudioCamera, disposeKeepsake, furniturePlots } from './keepsake-art.js';

// The traveller builds its spatial index at startup. Add the desks alongside
// the buildings, before constructing the traveller.
export function keepsakeObstacles(stops) {
  return furniturePlots.map(plot => {
    const stop=stops.find(item=>item.id===plot.site);
    return {x:stop.x+plot.x,z:stop.z+plot.z,halfX:plot.halfX,halfZ:plot.halfZ};
  });
}

export function createWorldKeepsakes({scene,lang,stops,activities}) {
  const t = (en,zh) => lang==='zh' ? zh : en;
  const home=stops.find(stop=>stop.id==='home'), library=stops.find(stop=>stop.id==='library');
  const studio=stops.find(stop=>stop.id==='studio');
  const desk=createDesk(scene,home,t);
  const topics=[t('Graph methods','图模型'),t('Matrix factorization','矩阵分解')];
  const results=[t('Graph embeddings','图嵌入'),t('Latent factors','隐因子模型')];
  const catalogue=createCatalogue(scene,library,t,topics);
  const camera=createStudioCamera(scene,studio);
  const deskSpot={
    id:'home-desk',site:'home',mode:'walk',x:desk.group.position.x,z:desk.group.position.z+1.47,radius:1.74,
    pinX:desk.group.position.x-.24,pinY:2.70,pinZ:desk.group.position.z-.09,mesh:desk.screen,
    title:t('The desk at home','小窝书桌'),
  };
  const cabinetSpot={
    id:'library-catalogue',site:'library',mode:'walk',x:catalogue.group.position.x,z:catalogue.group.position.z+1.55,radius:1.74,
    pinX:catalogue.group.position.x,pinY:2.70,pinZ:catalogue.group.position.z-.13,mesh:catalogue.slip,
    title:t('Subject catalogue','主题目录柜'),
  };
  const cameraSpot={
    id:'studio-camera',site:'studio',mode:'walk',x:studio.x-4.8,z:studio.z+1.73,radius:1.62,
    pinX:studio.x-4.8,pinY:2.31,pinZ:studio.z+.24,mesh:camera.body,
    title:t('TF-VPR photo bench','TF-VPR 照片台'),label:t('Pick up the clue photo','拿线索照片'),
    hint:t('Find the place in the photograph from another angle.','带着照片上路，从另一个角度找回照片里的地方。'),
    act() { activities.openHunt(); },
  };
  const deskView={x:deskSpot.pinX,y:1.60,z:desk.group.position.z+.37,width:6.55,height:4.85};
  const catalogueView={x:cabinetSpot.pinX,y:1.48,z:catalogue.group.position.z+.40,width:6.65,height:4.85};
  let reading='',editionIndex=0,cardOpen=false,topicIndex=0,raise=0,slipStarted=false;
  let stamps=[hasStamp('grill'),hasStamp('fish')];
  let available=[];

  function updateDesk() {
    if (cardOpen) desk.showCard(stamps);
    else desk.showEdition(profileEditions[editionIndex],lang);
  }
  function selectEdition(index) {
    editionIndex=index; cardOpen=false; updateDesk(); refresh();
    const edition=profileEditions[index];
    return edition.date+' · '+edition[lang].title;
  }
  function selectCard() {
    cardOpen=true; updateDesk(); refresh();
    return t('Restaurant stamps','餐馆印章')+' '+stamps.filter(Boolean).length+' / 2';
  }
  function drawSlip(index) {
    topicIndex=index; slipStarted=true; raise=0;
    catalogue.show(topics[index],results[index]);
    catalogue.slip.position.y=1.20;
    refresh();
    return topics[index]+' → '+results[index];
  }
  function toggleDesk() {
    reading=reading==='home'?'':'home';
    refresh();
  }
  function toggleCatalogue() {
    if(reading==='library') {
      reading=''; refresh();
    } else {
      reading='library'; drawSlip(topicIndex);
    }
  }
  const openEdition=() => {
    window.open(profileEditions[editionIndex].href,'_blank','noopener,noreferrer');
  };
  function refresh() {
    const atHome=reading==='home', atLibrary=reading==='library';
    const edition=profileEditions[editionIndex];
    const homeChoices=atHome ? profileEditions.map((item,i)=>({
      id:'home-'+item.date,label:item.date.slice(0,4)+' · '+item[lang].term,selected:!cardOpen && editionIndex===i,
      act:()=>selectEdition(i),
    })) : [];
    if(atHome) {
      homeChoices.push({id:'home-postcard',label:t('Postcard','明信片'),mesh:desk.card,selected:cardOpen,act:selectCard});
      if(!cardOpen) homeChoices.push({id:'home-original',label:t('Original on GitHub ↗','GitHub 原版 ↗'),act:openEdition});
    }
    const stampHint=stamps.filter(Boolean).length+' / 2';
    available=[
      {...deskSpot,label:atHome?t('Step away','离开书桌'):t('Browse the desk','翻看书桌'),
        hint:atHome ? (cardOpen?t('Restaurant stamps · ','餐馆印章 · ')+stampHint:edition.date+' · '+edition[lang].title) :
          t('Two old profiles and the postcard are on the desk.','桌上留着两版旧主页和那张餐馆明信片。'),
        view:atHome?deskView:undefined,choices:homeChoices,act:toggleDesk},
      {...cabinetSpot,label:atLibrary?t('Return the card','放回荐读卡'):t('Draw a reading card','抽一张荐读卡'),
        hint:atLibrary? t('Topic match','按主题荐读')+' · '+topics[topicIndex]+' → '+results[topicIndex] :
          t('Choose a subject to see a related reading topic.','拉开一个主题抽屉，看看可以接着读什么。'),
        view:atLibrary?catalogueView:undefined,choices:atLibrary?topics.map((topic,i)=>({
          id:'library-topic-'+i,label:topic,selected:topicIndex===i,mesh:catalogue.tabs[i],act:()=>drawSlip(i),
        })):[],act:toggleCatalogue},
      cameraSpot,
    ];
  }
  function readStamps(event) {
    if (event.type==='storage' && event.key && !event.key.startsWith(stampPrefix)) return;
    if (event.type==='islanddiningchange' && !event.detail?.stampAdded) return;
    stamps=[hasStamp('grill'),hasStamp('fish')];
    if(cardOpen) updateDesk();
    refresh();
  }
  window.addEventListener('storage',readStamps);
  window.addEventListener('islanddiningchange',readStamps);
  updateDesk(); catalogue.show(topics[0],results[0]); refresh();
  return {
    interactions() { return available; },
    update(elapsed,dt,player) {
      if(reading) {
        const spot=reading==='home'?deskSpot:cabinetSpot;
        if(!player.active || player.mode!=='walk' || Math.hypot(player.x-spot.x,player.z-spot.z)>spot.radius+.08) {
          reading=''; refresh();
        }
      }
      if(!slipStarted || player.paused) return;
      const target=reading==='library'?1:0;
      raise=player.reduced?target:raise+Math.sign(target-raise)*Math.min(Math.abs(target-raise),dt*2.7);
      catalogue.slip.position.y=1.20+(.87*raise*(2-raise));
      if(target===0 && raise===0) slipStarted=false;
    },
    dispose() {
      window.removeEventListener('storage',readStamps);window.removeEventListener('islanddiningchange',readStamps);
      for(const model of [desk,catalogue,camera]) disposeKeepsake(model.group);
    },
  };
}
