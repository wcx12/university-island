import * as THREE from 'three';
import {createWaysideStations} from './wayside-stations.js';
import { createWorldGrill } from './world-grill.js';
import { createWorldDiscoveries } from './world-discoveries.js';
import { createWorldChalk } from './world-chalk.js';
import { createWorldKeepsakes } from './world-keepsakes.js';
import { createWorldTeaching } from './world-teaching.js';
import { createSunTable, sunTablePlot } from './sun-table.js';
import { createElevenScene } from './eleven-scene.js';
import { createEveningHome } from './evening-home.js';
import { getHomeStorey } from './hillside-layout.js';
import { createEveningStudies } from './evening-studies.js';
import { createEveningLane } from './evening-lane.js';
import { createEveningLibrary } from './evening-library.js';
import { createEveningOutings } from './evening-outings.js';
import { createEveningFriends } from './evening-friends.js';
import { createRockVisitor } from './rock-visitor.js';
import {createBookshopBoard} from './bookshop-board.js';
import {createOrangeWalk} from './orange-world.js';
import {createGardenWalk} from './garden-world.js';

function element(tag, cls, parent) {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (parent) parent.append(node);
  return node;
}

export function createFieldActivities(ctx) {
  const {stage, mount, traveler, activities, lang, getCamera=()=>ctx.camera, changeTransport, clearInput} = ctx;
  const t = (en,zh) => lang === 'zh' ? zh : en;
  const systems = [createWaysideStations, createWorldGrill, createWorldDiscoveries, createWorldChalk, createWorldKeepsakes, createWorldTeaching].map(build => build(ctx));
  const sunTable = createSunTable(ctx);
  const eleven=createElevenScene(ctx);
  const fruit=createOrangeWalk(ctx);
  const garden=createGardenWalk(ctx);
  systems.push(fruit,garden);
  if(ctx.post)systems.push(createBookshopBoard(ctx));
  systems.push(sunTable,eleven,createRockVisitor(ctx),...[createEveningHome,createEveningStudies,createEveningLane,
    createEveningLibrary,createEveningOutings,createEveningFriends].map(build=>build(ctx)));
  const layer = element('div','field-pins',stage);
  const house=systems.find(system=>system.homePinVisible);
  const dock = element('div','field-dock',stage);
  const card = element('section','field-card',dock);
  card.hidden = true;
  const title = element('h3','field-title',card);
  title.id='field-activity-title';
  card.setAttribute('aria-labelledby',title.id);
  const meta=element('p','field-meta',card);
  meta.hidden=true;
  const hint = element('p','field-hint',card);
  let preview = null;
  hint.setAttribute('aria-live','polite');
  const buttons = element('div','field-actions',card);
  const main = element('button','field-main',buttons);
  main.type='button'; main.dataset.fieldMain='';
  element('kbd','',main).textContent='F';
  const mainLabel=element('span','',main);
  const choices = element('div','field-choices',buttons);
  const shortcuts = element('div','field-shortcuts',dock);
  shortcuts.append(stage.querySelector('#enter-stop'),stage.querySelector('#wolf-nearby'));
  const pins = new Map();
  const projected = new THREE.Vector3();
  const actionPoint = new THREE.Vector3();
  const ray = new THREE.Raycaster();
  const cursor = new THREE.Vector2();
  let sites=[], nearby=null, active=false, lastScan=-1, message='', messageUntil=0;
  let signature='', lastChoiceIds='', pointer=null;
  let renderedChoices=[];
  let stopover=null;
  let chosenStation=null;
  const distance = s => Math.hypot(traveler.root.position.x-s.x,traveler.root.position.z-s.z);
  const inReach = s => traveler.mode==='walk' && distance(s)<=s.radius;
  const localLimit = 22;

  function showingField(site) {
    if (activities.movingToPoint) return false;
    if (!activities.trip) return true;
    return Boolean(site && stopover?.trip===activities.trip && traveler.mode==='walk' &&
      distance(stopover)<=localLimit && Math.hypot(site.x-stopover.x,site.z-stopover.z)<13);
  }

  function readSites() {
    sites=systems.flatMap(system => system.interactions());
    let best=Infinity;
    nearby=null;
    for (const site of sites) {
      if(site.passive&&!inReach(site)&&chosenStation!==site.id&&activities.trip?.field!==site.id)continue;
      const d=distance(site);
      // An actionable object takes precedence over a closer object still out of reach.
      const score=d-(inReach(site) ? localLimit : 0);
      if (d<=localLimit && score<best) { nearby=site; best=score; }
    }
    // A shared courtyard can have several objects within arm's reach. Keep
    // the one the visitor actually tapped while they are standing beside it.
    const wanted=chosenStation || activities.trip?.field;
    const chosen=wanted && sites.find(site=>site.id===wanted);
    if (chosen && inReach(chosen)) nearby=chosen;
    else if (!chosen || distance(chosen)>localLimit) chosenStation=null;
    // A prompt across the street can cover the place being visited.
    // Keep its pin usable, without auto-selecting it over a nearer landmark.
    if (nearby && !activities.trip && !chosenStation && !inReach(nearby)) {
      const range=distance(nearby);
      if (ctx.geography?.scenicStops?.some(s=>s.id && distance(s)<Math.min(range,s.radius))) nearby=null;
    }
    if (stopover && (stopover.trip!==activities.trip || traveler.mode!=='walk' || distance(stopover)>localLimit)) stopover=null;
    if (activities.trip && nearby && inReach(nearby)) {
      // An explorer can reach the actual counter or shore from a side path.
      const owner=nearby.site || nearby.id.split('-')[0];
      activities.reachSite(activities.trip.field ? nearby.id : owner);
    }
  }
  function announce(value) {
    if (typeof value!=='string' || !value) return;
    message=value; messageUntil=performance.now()+3600;
  }
  function trigger(site, choiceId, hitPoint) {
    if (!active || !site) return false;
    if (activities.trip) stopover={trip:activities.trip,x:site.x,z:site.z};
    if (traveler.mode!=='walk') {
      changeTransport('walk');
      if (traveler.mode!=='walk') return false;
      refresh(); return true;
    }
    if (!inReach(site)) {
      if (!activities.walkTo([site.x,site.z],site.title||site.label)) announce(t('Try approaching from the path.','从旁边的小路再靠近一点。'));
      refresh(); return true;
    }
    const choice = site.choices?.find(c=>c.id===choiceId && !c.disabled);
    const action = choiceId==null ? site.act : choice?.act;
    if (!action) return false;
    clearInput(); activities.stopMouse(); traveler.stop();
    // Aim directly at a picked surface. A floating pin is a label, often
    // metres above the counter or tabletop, so never use its Y as a target.
    if (hitPoint) actionPoint.copy(hitPoint);
    else if (site.handPoint) actionPoint.copy(site.handPoint());
    else if (choice?.mesh) choice.mesh.getWorldPosition(actionPoint);
    else if (site.mesh?.isMesh) site.mesh.getWorldPosition(actionPoint);
    else actionPoint.set(site.pinX??site.x,traveler.root.position.y+1.1,site.pinZ??site.z);
    const wave=site.id==='wolf-evening-hello' && (!ctx.world?.companion?.greeting || choiceId==='wolf-evening-goodbye');
    if (wave) traveler.gesture?.('wave');
    else traveler.reachToward?.(actionPoint.x,actionPoint.z,actionPoint.y,site.handPoint?(site.handKind??'pass'):undefined);
    message='';
    announce(action());
    if(site.id==='home-evening-case' && (choiceId?.startsWith('pack-') || choiceId==='return-key')){
      stage.dispatchEvent(new CustomEvent('islandfarewell',{bubbles:true}));
    }
    if (ctx.evening?.get().active && !site.skipCheckpoint && !(choice?.postAction??site.postAction)) {
      const {x,z}=traveler.root.position;
      ctx.evening.set({checkpoint:[x,z,traveler.root.rotation.y],homeFloor:getHomeStorey(ctx.scene)});
    }
    refresh();
    return true;
  }
  function press(id, choiceId, hitPoint) {
    if (!active || stage.ownerDocument.querySelector('dialog[open]')) return false;
    readSites();
    if (!id && !showingField(nearby)) return false;
    const site = id ? sites.find(s=>s.id===id && distance(s)<=localLimit) : nearby;
    return trigger(site,choiceId,hitPoint);
  }
  function refresh() {
    readSites();
    const local=showingField(nearby);
    stage.classList.toggle('route-stopover',Boolean(activities.trip && stopover && local));
    const site=active && local && nearby;
    if (preview!== (site?.preview ?? null)) {
      preview?.remove(); preview=site?.preview ?? null;
      if (preview) hint.before(preview);
    }
    card.hidden=!site;
    stage.classList.toggle('has-field',Boolean(site));
    if (!site) { signature=''; return; }
    const walk=traveler.mode==='walk', reached=inReach(site);
    const available=reached ? (site.choices || []).filter(c=>c.act!==site.act || c.mesh) : [];
    const primary = !walk ? site.dismountLabel || t('Explore on foot','下车步行') : !reached ? site.approachLabel || t('Walk here','走到这里') : site.act ? site.label : '';
    const explanation=performance.now()<messageUntil && message || (reached ? site.hint : walk ? site.hint || t('Walk to the marker to interact.','走到标记旁即可互动。') : site.dismountHint || t('Leave your vehicle here and walk over.','可以把车停在这里，走过去看看。')) || '';
    const details=JSON.stringify([site.id,site.title,site.meta,site.fieldUI,primary,explanation,available.map(c=>[c.id,c.label,c.selected??c.pressed,c.disabled,c.description])]);
    if (details===signature) return;
    signature=details;
    card.dataset.stopId=site.site||'';
    title.textContent=site.title||site.label;
    if (site.fieldUI) card.dataset.fieldUi=site.fieldUI; else delete card.dataset.fieldUi;
    meta.textContent=site.meta||''; meta.hidden=!site.meta;
    if (hint.textContent!==explanation) hint.textContent=explanation;
    hint.hidden=!explanation;
    main.hidden=!primary;
    if (primary) mainLabel.textContent=primary;
    const identity=JSON.stringify(available.map(c=>c.id));
    const previousFocus = choices.contains(document.activeElement) && document.activeElement.dataset.fieldChoice;
    if (identity!==lastChoiceIds) {
      choices.replaceChildren();
      const groups=new Map();
      renderedChoices=available.map(c=>{
        const button=element('button');
        button.type='button'; button.dataset.fieldChoice=c.id;
        const group=c.kind || (site.fieldUI==='sun-lab' ? 'tools' : null);
        if (group) {
          if (!groups.has(group)) {
            const wrapper=element('div','field-choice-group',choices);
            wrapper.dataset.group=group;
            groups.set(group,wrapper);
          }
          groups.get(group).append(button);
        } else choices.append(button);
        return button;
      });
      const rack=groups.get('rank');
      if (rack) rack.style.setProperty('--rack-columns',rack.children.length===12 ? 6 : rack.children.length);
      lastChoiceIds=identity;
    }
    available.forEach((c,i)=>{
      const b=renderedChoices[i];
      b.textContent=c.label; b.disabled=Boolean(c.disabled);
      if (c.kind) b.dataset.kind=c.kind; else delete b.dataset.kind;
      if (c.description) b.setAttribute('aria-label',c.description); else b.removeAttribute('aria-label');
      const selected=c.selected??c.pressed;
      if (selected===undefined) b.removeAttribute('aria-pressed'); else b.setAttribute('aria-pressed',String(selected));
    });
    choices.hidden=!available.length;
    if (previousFocus && !choices.contains(document.activeElement)) {
      const same=renderedChoices.find(button=>button.dataset.fieldChoice===previousFocus && !button.disabled);
      (same || (!main.hidden ? main : mount)).focus({preventScroll:true});
    }
  }
  main.onclick=()=>press(nearby?.id);
  choices.onclick=event=>{
    const button=event.target.closest('[data-field-choice]');
    if (button) press(nearby?.id,button.dataset.fieldChoice);
  };
  choices.addEventListener('keydown',event=>{
    const group=event.target.closest('.field-choice-group[data-group="rank"],.field-choice-group[data-group="family"]');
    if (!group || !['ArrowLeft','ArrowRight','Home','End'].includes(event.key)) return;
    event.preventDefault(); event.stopPropagation();
    const nodes=Array.from(group.querySelectorAll('button'));
    const direction=event.key==='ArrowRight'?1:-1;
    const index=event.key==='Home'?0:event.key==='End'?nodes.length-1:(nodes.indexOf(event.target)+direction+nodes.length)%nodes.length;
    nodes[index].focus();
  });
  function activatePin(id) {
    chosenStation=id;
    // A map marker is also a destination. Stop there before performing its action.
    if (traveler.mode!=='walk') {
      changeTransport('walk');
      if (traveler.mode!=='walk') return;
      readSites();
      const site=sites.find(s=>s.id===id);
      if (site && activities.trip) stopover={trip:activities.trip,x:site.x,z:site.z};
      if (site && !inReach(site)) trigger(site);
      else refresh();
    } else press(id);
  }
  function project(camera,w,h) {
    const visible=new Set();
    if (active) for (const site of sites) {
      // Do not put unrelated action pins under the route card or its Stop
      // button. Stopping anywhere immediately restores local discoveries.
      if(activities.followingRoute) continue;
      if((site.fieldUI==='orange'||site.fieldUI==='garden')&&site===nearby&&inReach(site))continue;
      if (distance(site)>(site.pinRange??localLimit)) continue;
      if(site.site==='home' && stage.dataset.cameraView==='first' && !house.homePinVisible(camera.position,site)) continue;
      projected.set(site.pinX??site.x,site.pinY??1.45,site.pinZ??site.z).project(camera);
      const x=(projected.x+1)*w/2, y=(1-projected.y)*h/2;
      if (x<18||x>w-18||y<76||y>h-20||Math.abs(projected.z)>1) continue;
      if ((x>w-240 && y<195) || (x<225 && y<124)) continue;
      if (nearby?.site==='home' && inReach(nearby) && site.id!==nearby.id && stage.dataset.cameraView==='first') continue;
      let pin=pins.get(site.id);
      if (!pin) {
        pin=element('button','field-pin',layer);
        pin.type='button'; pin.dataset.station=site.id;
        pin.onclick=()=>activatePin(site.id);
        pins.set(site.id,pin);
      }
      const label=site.title||site.label;
      if (pin.textContent!==label) pin.textContent=label;
      if (site.id===nearby?.id && inReach(site)) pin.setAttribute('aria-current','true');
      else pin.removeAttribute('aria-current');
      pin.style.setProperty('--pin-x',x.toFixed(1)+'px');
      pin.style.translate='var(--pin-x) '+y.toFixed(1)+'px';
      pin.hidden=false; visible.add(site.id);
    }
    for (const [id,pin] of pins) if (!visible.has(id)) {
      pin.hidden=true; pin.removeAttribute('aria-current');
    }
  }
  function onDown(event) {
    pointer=event.button===0 ? [event.clientX,event.clientY] : null;
  }
  function onUp(event) {
    const start=pointer; pointer=null;
    if (!active || !start || !nearby || !inReach(nearby) || Math.hypot(start[0]-event.clientX,start[1]-event.clientY)>6) return;
    const site=nearby;
    const targets=new Map();
    if (site.mesh && site.act) targets.set(site.mesh,null);
    for (const choice of site.choices||[]) if (choice.mesh && !choice.disabled) targets.set(choice.mesh,choice.id);
    if (!targets.size) return;
    const b=mount.getBoundingClientRect();
    cursor.set((event.clientX-b.left)/b.width*2-1,1-(event.clientY-b.top)/b.height*2);
    ray.setFromCamera(cursor,getCamera());
    const hit=ray.intersectObjects([...targets.keys()],true)[0];
    for (let obj=hit?.object; obj; obj=obj.parent) {
      if (targets.has(obj)) { press(site.id,targets.get(obj),hit.point); return; }
    }
  }
  mount.addEventListener('pointerdown',onDown);
  mount.addEventListener('pointerup',onUp);
  function hide() {
    active=false; nearby=null; message=''; signature=''; lastScan=-1;
    stopover=null;
    card.hidden=true; stage.classList.remove('has-field','route-stopover');
    for (const pin of pins.values()) pin.hidden=true;
  }
  return {
    visitHillsideRoom:house.visitHillsideRoom,
    restoreHomeCheckpoint:house.restoreHomeCheckpoint,
    station(id) { return systems.flatMap(system=>system.interactions()).find(site=>site.id===id); },
    orangeVisit:fruit.prepare,
    greet() {
      if (!active || ctx.world?.companion?.greeting) return;
      readSites();
      const hello=sites.find(s=>s.id==='wolf-evening-hello' && inReach(s));
      // The wrist is already waving. Keep the encounter's story, replies
      // and follow-up choices, without cancelling that pose to reach again.
      if (hello) { hello.act(); chosenStation=hello.id; refresh(); }
      else {
        const friend=fruit.wave?.();
        if(friend){chosenStation=friend.id;refresh();}
      }
    },
    chooseStation(id) { chosenStation=id; },
    gardenVisit:garden.current,
    bumpTargets:systems.flatMap(system=>system.bumpTargets || []),
    homeArchive:systems.find(s=>s.archiveSpot).archiveSpot,
    getSunBoard:sunTable.getContext, inviteWolfToSun:sunTable.inviteWolf,
    get elevenPosition(){return eleven.position;},
    inviteEleven:eleven.invite,
    elevenItinerary:eleven.itinerary,
    walkToEleven:eleven.rendezvous,
    getElevenPlace:eleven.getPlace,
    walkToSun:() => activities.walkTo([sunTablePlot.stand.x,sunTablePlot.stand.z],t('Nine Gates · sun123zxy','九莲牌桌 · sun123zxy')),
    walkToSunLab:() => {
      const target=sunTablePlot.stand;
      if (traveler.mode==='walk' && (distance(target)<=1.25 || activities.walkTo([target.x,target.z],t('Nine Gates lab','九莲实验桌')))) sunTable.requestLab();
    },
    update(elapsed,dt,options) {
      const p=traveler.root.position;
      const player={...options,x:p.x,z:p.z,yaw:traveler.root.rotation.y,mode:traveler.mode,speed:traveler.speed};
      for (const system of systems) system.update?.(elapsed,dt,player);
      // The modal makes the board inert. Keep its live table and panel size
      // behind the dialog so opening a conversation doesn't change cameras.
      if (options.active && options.paused && nearby?.view?.table) return;
      if (!options.active || options.paused) { if (active) hide(); return; }
      active=true;
      if (lastScan<0 || elapsed-lastScan>.09) { refresh(); lastScan=elapsed; }
    },
    get view() {
      if (!active || !nearby || !showingField(nearby)) return null;
      return inReach(nearby) ? nearby.view : nearby.approachView?.();
    },
    covers(stop) { return active && nearby && Math.hypot(stop.x-nearby.x,stop.z-nearby.z)<14; },
    act:()=>press(), project, hide,
    dispose() {
      hide(); mount.removeEventListener('pointerdown',onDown); mount.removeEventListener('pointerup',onUp);
      for (const system of systems) system.dispose?.();
      layer.remove(); stage.append(...shortcuts.children); dock.remove();
    },
  };
}
