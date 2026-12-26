import { profileEditions } from './content.js';
import { getHomeStorey, hillsideHome, insideHome } from './hillside-layout.js';
import { hasStamp, stampPrefix } from './dining-state.js';
import { createDesk, createCatalogue, createStudioCamera, disposeKeepsake, furniturePlots } from './keepsake-art.js';

// The traveller builds its spatial index at startup. Add the desks alongside
// the buildings, before constructing the traveller.
export function keepsakeObstacles(stops) {
  return furniturePlots.map(plot => {
    const stop=stops.find(item=>item.id===plot.site);
    const bounds={x:stop.x+plot.x,z:stop.z+plot.z,halfX:plot.halfX,halfZ:plot.halfZ};
    if(plot.site==='home') bounds.homeStorey='main';
    return bounds;
  });
}

export function createWorldKeepsakes({scene,lang,stops,activities,evening}) {
  const t = (en,zh) => lang==='zh' ? zh : en;
  const home=stops.find(stop=>stop.id==='home'), library=stops.find(stop=>stop.id==='library');
  const studio=stops.find(stop=>stop.id==='studio');
  const desk=createDesk(scene,home,t);
  const topics=[t('Graph methods','图模型'),t('Matrix factorization','矩阵分解')];
  const results=[t('Graph embeddings','图嵌入'),t('Latent factors','隐因子模型')];
  const catalogue=createCatalogue(scene,library,t,topics);
  const camera=createStudioCamera(scene,studio);
  const deskSpot={
    id:'home-desk',site:'home',mode:'walk',x:desk.group.position.x,z:desk.group.position.z+1.23,radius:1.08,
    pinX:desk.group.position.x,pinY:2.65,pinZ:desk.group.position.z-.07,mesh:desk.screen,
    title:t('Office gallery · profile archive','书房内廊 · 主页档案'),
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
  const deskView={x:deskSpot.pinX,y:1.54,z:desk.group.position.z+.12,width:5.4,height:3.80};
  const catalogueView={x:cabinetSpot.pinX,y:1.48,z:catalogue.group.position.z+.40,width:6.65,height:4.85};
  const cardView={x:cabinetSpot.pinX,y:2.00,z:catalogue.group.position.z-.1,width:4.15,height:3.4};
  const memory=library[lang];
  const source=memory.items.find(item=>item.href.includes('/issues/'));
  let reading='',editionIndex=0,cardOpen=false,topicIndex=0,raise=0,slipStarted=false;
  let memoryUp=false;
  let stamps=[hasStamp('grill'),hasStamp('fish')];
  let available=[], awayFromArchive=[], atArchiveStorey=false;

  function updateDesk() {
    if (cardOpen) desk.showCard(stamps);
    else desk.showEdition(profileEditions[editionIndex],lang);
  }
  function selectEdition(index) {
    editionIndex=index; cardOpen=false; evening.remember('profile-'+profileEditions[index].date); updateDesk(); refresh();
    const edition=profileEditions[index];
    return edition.date+' · '+edition[lang].title;
  }
  function selectCard() {
    cardOpen=true; updateDesk(); refresh();
    return t('Restaurant stamps','餐馆印章')+' '+stamps.filter(Boolean).length+' / 2';
  }
  function drawSlip(index) {
    topicIndex=index; slipStarted=true; raise=0;
    memoryUp=false; catalogue.slip.rotation.y=0;
    catalogue.show(topics[index],results[index]);
    catalogue.slip.position.y=1.20;
    refresh();
    return topics[index]+' → '+results[index];
  }
  function toggleDesk() {
    reading=reading==='home'?'':'home';
    if(reading==='home' && !cardOpen) evening.remember('profile-'+profileEditions[editionIndex].date);
    refresh();
  }
  function returnSlip() {
    reading=''; memoryUp=false; refresh();
  }
  function useCatalogue() {
    if(reading!=='library') { reading='library'; drawSlip(0); }
    else if(topicIndex===0) { memoryUp=!memoryUp; refresh(); }
    else returnSlip();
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
      if(cardOpen)homeChoices.push({id:'home-to-lamp',postAction:true,
        label:t('Walk to the writing lamp','去写字台读黄花园来信'),act(){
          const {x,z}=hillsideHome.deskApproach;
          return activities.walkTo([home.x+x,home.z+z],t('Writing lamp','写字台灯'))
            ? t('Read your letter by the lamp.','到台灯下，可以翻开黄花园的来信。')
            : t('The journal also keeps your letters.','也可以在手记的物件页翻信。');
        }});
      if(!cardOpen) homeChoices.push({id:'home-keep-edition',label:t('File this edition','把这一版夹进手册'),act(){
        evening.remember('profile-'+edition.date,'keep');return t('Edition filed in your island book.','这一版已夹进离岛手册。');
      }});
      if(!cardOpen) homeChoices.push({id:'home-original',label:t('Original on GitHub ↗','GitHub 原版 ↗'),act:openEdition});
    }
    const stampHint=stamps.filter(Boolean).length+' / 2';
    const libraryChoices=[];
    if(atLibrary && !memoryUp) {
      topics.forEach((topic,i)=>libraryChoices.push({
        id:'library-topic-'+i,label:topic,selected:topicIndex===i,mesh:catalogue.tabs[i],act:()=>drawSlip(i),
      }));
    }
    if(atLibrary && memoryUp && source) {
      libraryChoices.push({id:'library-source',label:t('My evaluation question ↗','当时的评测提问 ↗'),
        act:()=>{ window.open(source.href,'_blank','noopener,noreferrer'); }});
    }
    if(atLibrary && topicIndex===0) libraryChoices.push({
      id:'library-return',label:t('Return the card','放回荐读卡'),act:returnSlip,
    });
    available=[
      {...deskSpot,label:atHome?t('Close the archive','收起档案'):t('Browse old profiles','翻看旧主页'),
        hint:atHome ? (cardOpen?t('Restaurant stamps · ','餐馆印章 · ')+stampHint:edition.date+' · '+edition[lang].title) :
          t('The wall display holds two old profiles. Your postcard rests on the credenza.','墙面的屏幕里存着两版旧主页，屏幕下方的矮柜上放着餐馆明信片。'),
        view:atHome?deskView:undefined,choices:homeChoices,act:toggleDesk},
      {...cabinetSpot,pinY:atLibrary ? 3.05 : cabinetSpot.pinY,title:atLibrary && memoryUp?memory.category:cabinetSpot.title,
        label:!atLibrary ? t('Draw a reading card','抽一张荐读卡') : topicIndex!==0 ? t('Return the card','放回荐读卡')
          : memoryUp ? t('Turn to the front','翻回正面') : t('Turn to the back','翻到背面'),
        hint:atLibrary && memoryUp ? memory.intro : atLibrary ? t('Topic match','按主题荐读')+' · '+topics[topicIndex]+' → '+results[topicIndex] :
          t('Choose a subject to see a related reading topic.','拉开一个主题抽屉，看看可以接着读什么。'),
        view:atLibrary?(memoryUp?cardView:catalogueView):undefined,choices:libraryChoices,act:useCatalogue},
      cameraSpot,
    ];
    awayFromArchive=available.filter(site=>site.id!==deskSpot.id);
  }
  function readStamps(event) {
    if (event.type==='storage' && event.key && !event.key.startsWith(stampPrefix)) return;
    if (event.type==='islanddiningchange' && !event.detail?.stampAdded) return;
    stamps=[hasStamp('grill'),hasStamp('fish')];
    desk.paintCard(stamps);
    if(cardOpen) updateDesk();
    refresh();
  }
  window.addEventListener('storage',readStamps);
  window.addEventListener('islanddiningchange',readStamps);
  desk.paintCard(stamps); updateDesk(); catalogue.show(topics[0],results[0]); refresh();
  return {
    archiveSpot:deskSpot,
    interactions() { return atArchiveStorey ? available : awayFromArchive; },
    update(elapsed,dt,player) {
      desk.group.visible=getHomeStorey(scene)==='main';
      atArchiveStorey=desk.group.visible && player.active && player.mode==='walk' && insideHome(player.x-home.x,player.z-home.z);
      if(reading) {
        const spot=reading==='home'?deskSpot:cabinetSpot;
        if(!player.active || player.mode!=='walk' || (reading==='home' && !atArchiveStorey) ||
          Math.hypot(player.x-spot.x,player.z-spot.z)>spot.radius+.08) {
          reading=''; memoryUp=false; refresh();
        }
      }
      if(!slipStarted || player.paused) return;
      const target=reading==='library'?1:0;
      raise=player.reduced?target:raise+Math.sign(target-raise)*Math.min(Math.abs(target-raise),dt*2.7);
      catalogue.slip.position.y=1.20+(.87*raise*(2-raise));
      const turn=(memoryUp ? Math.PI : 0)-catalogue.slip.rotation.y;
      catalogue.slip.rotation.y+=player.reduced?turn:Math.sign(turn)*Math.min(Math.abs(turn),dt*8);
      if(target===0 && raise===0) slipStarted=false;
    },
    dispose() {
      window.removeEventListener('storage',readStamps);window.removeEventListener('islanddiningchange',readStamps);
      for(const model of [desk,catalogue,camera]) disposeKeepsake(model.group);
    },
  };
}
