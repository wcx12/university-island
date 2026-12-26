import { portfolioUrl } from './portfolio.js';
import { createFrameClock } from './frame-clock.js';
import { createTripFocus } from './trip-focus.js';
import {createStudentActions} from './university/student-actions.js';
import {campusWalks} from './university/campus-plots.js';
import {aimAtPrint,printViewpoint} from './university/print-view.js';
import { heroShot } from './university/hero-links.js';
import { createExhibitLinks, readPhotoCheckpoint } from './university/exhibit-links.js';

export function startAtlas({ THREE, canvas, createExplorer, buildWorld, geography = {}, stops, createExhibit, createRoom, landing, campus = false, createDriveActivities, createFieldActivities, createEncounter, createSunResident, createElevenResident, createHeroView, createBumperRide, createCampusSound, createFollowCamera, createSecondPersonCamera, createFirstPersonCamera, createFirstPersonLook, bindCampusTime, createCampusDaylight, createCampusRenderScale, renderCampusFrame, createEveningState, createEveningJournal, createCampusPost, createTraveler }) {
  const { canDriveOnLand, landContours, roads, scenicStops } = geography;
  const $ = (selector) => document.querySelector(selector);
  const lang = document.body.dataset.lang;
  const cn = lang === 'zh';
  const t = (en, zh) => cn ? zh : en;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const panel = $('#panel');
  const exhibitLinks = campus ? createExhibitLinks(lang) : null;
  if (exhibitLinks) $('#close').before(exhibitLinks.nav);
  const stage = $('.stage');
  const tripFocus = campus ? createTripFocus(stage, $('#drive')) : null;
  const mount = $('#scene');
  const mapDescription = mount.getAttribute('aria-label');
  const clock = createFrameClock();
  const keys = new Set();
  const touchKeys = new Set();
  const modes = { ArrowUp:'forward', KeyW:'forward', ArrowDown:'back', KeyS:'back',
    ArrowLeft:'left', KeyA:'left', ArrowRight:'right', KeyD:'right', Space:'brake' };
  let driving = false, mapOnScreen = true;
  let nearStop = null;
  let district = 'all';
  let meetingLayer;
  let explorer, requestedView = 'landing', activePreset = 'landing';
  let car, renderer, activities, field, bumperRide;
  const student=campus ? createStudentActions(stage,()=>car,()=>field?.greet(),()=>{
    clearInput(); activities?.stopMouse();
  }) : null;
  let observer, eyeView, followView, firstView, firstLook;
  let cameraPreference='third',printLens=null;
  const viewButtons={
    third:stage.querySelector('[data-view-third]'),
    follow:stage.querySelector('[data-view-follow]'),
    first:stage.querySelector('[data-toggle-first-person]'),
    second:stage.querySelector('[data-toggle-second-person]'),
  };
  const encounterOptions = {lang, canDrive: () => Boolean(activities),
    onOpen() {
      clearInput(); activities?.stopMouse(); car?.stop();
      silence();
    },
  };
  const resident = createEncounter?.({
    ...encounterOptions,
    driveTo(id) { activities?.openHash('#to-' + id); },
    startBumperRide,
  });
  const tableResident = createSunResident?.({...encounterOptions, goPlay:startAtSunTable,
    getBoard:() => field?.getSunBoard() ?? null});
  const elevenResident = createElevenResident?.({...encounterOptions, goToEleven:startAtEleven,
    itinerary:()=>field?.elevenItinerary()});
  const heroView = createHeroView?.({...encounterOptions, getRenderer:() => car && renderer});
  const evening=createEveningState?.();
  const post=createCampusPost?.({lang,evening,canPlay:()=>Boolean(car && field),
    onOpen:encounterOptions.onOpen,travel:visitPost});
  const journal=createEveningJournal?.({lang,evening,post,canPlay:()=>Boolean(car && field),
    goTo:guideEvening,beginWalk:startAfterClass,revisit:readHash});
  function talking() { return post?.isOpen() || journal?.isOpen() || resident?.isOpen() || tableResident?.isOpen() || elevenResident?.isOpen() || heroView?.isOpen(); }
  let context, oscillator, gain, campusSound;
  function silence() {
    campusSound?.stop();
    if (gain) gain.gain.setTargetAtTime(0,context.currentTime,.04);
  }
  let sound = false;
  function driveLabel(atHome) {
    if (!campus) return;
    const label = document.querySelector('#drive span');
    if (label) label.textContent = atHome ? t('Set off from home','从小窝出发') : t('Continue exploring','继续探索');
  }

  function clearInput() { keys.clear(); touchKeys.clear(); firstLook?.cancel(); }
  function el(tag, className, value) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (value) node.textContent = value;
    return node;
  }
  function pageLink(label, href, style, description) {
    const link = el('a',style);
    link.href = portfolioUrl(href);
    link.target = '_blank';
    link.rel = 'noopener';
    if (description) link.append(el('strong','',label),el('small','',description));
    else link.textContent = label + '  →';
    return link;
  }
  let exhibitEntry = null, returningFromExhibit = false;
  const isExhibitHash = hash => hash.startsWith('#work-') ||
    (campus && (hash.startsWith('#visit-') || (!car && hash === '#photo-hunt')));
  function visitStop(stop, workId, opener) {
    if (!stop) return;
    const hash = workId ? '#work-' + workId : '#visit-' + stop.id;
    if (campus && location.hash !== hash) {
      history.pushState({islandExhibitFrom:location.href, islandExhibitInTrip:driving,
        islandExhibitOpener:opener}, '', hash);
    }
    openStop(stop, workId);
  }
  function openStop(stop, workId, sourceHash) {
    if (!stop) return;
    exhibitLinks?.update(sourceHash || location.hash || '#visit-' + stop.id, Boolean(car));
    if (campus && isExhibitHash(location.hash) && history.state?.islandExhibitInTrip === undefined) {
      history.replaceState({...history.state, islandExhibitInTrip:driving}, '');
    }
    exhibitEntry = history.state;
    // Back from “jump here” restores the directory behind a directory exhibit.
    // An exhibit entered on foot keeps the actual trip and its current position.
    if (driving && exhibitEntry?.islandExhibitInTrip === false) setDriving(false);
    clearInput();
    activities?.stopMouse();
    const info = stop[lang];
    const body = $('#panel-body');
    body.className = 's-' + stop.id;
    panel.dataset.stopId=stop.id;
    const sub = el('div','panel-sub');
    sub.append(el('span','station-number',stop.number), el('span','',info.category));
    const heading = el('h2','',info.name); heading.id = 'panel-title';
    const intro = el('p','',info.intro);
    const exhibit = stop.workIds?.length
      ? createRoom(stop, lang, workId, {
        pageLink,
        openHunt: activities?.openHunt,
        onSelectWork(id) {
          body.querySelector('.static-destination-note')?.remove();
          exhibitLinks?.update('#work-' + id, Boolean(car));
          if (location.hash !== '#work-' + id) {
            const workURL = new URL(location.href);
            workURL.searchParams.delete('photo');
            workURL.hash = '#work-' + id;
            history.replaceState(history.state, '', workURL);
          }
        },
      })
      : createExhibit(stop.id,lang);
    body.replaceChildren(sub, heading, intro, exhibit,
      ...info.items.map(item => pageLink(item.title,item.href,'stop-link',item.description)));
    if (info.all) body.append(pageLink(info.all.title,info.all.href,'all-link'));
    const visitingInPerson = campus && driving && nearStop === stop;
    if (car && !visitingInPerson) {
      const park = el('button','park-link', campus ? t('Explore this place on the map','到地图里亲自逛逛') : t('Drive from this stop','从这一站出发'));
      park.id = 'park-here';
      park.onclick = () => {
        if (campus && location.hash !== '#play-' + stop.id) location.hash = '#play-' + stop.id;
        else startAt(stop);
      };
      if (campus) intro.after(park); else body.append(park);
    }
    activities?.addPanelActions(stop,body);
    resident?.addStopAction(stop,body);
    if (campus && stop.id==='center') {
      if(car){
        const chalk=el('a','wolf-stop-link',t('Meet the three classmates at the board','去黑板前找三个同桌'));
        chalk.href='#chalk-circle';chalk.tabIndex=0;exhibit.append(chalk);
      }
      const visit=el('button','wolf-stop-link',t('Share an earbud on the front steps','去门前台阶，分一边耳机'));
      visit.type='button';
      if (car) { visit.onclick=startAtHeadphones; exhibit.append(visit); }
      else exhibit.append(el('p','',t('A rock fan from Tsinghua Mathematics visits these steps. The listening scene opens in the 3D map.','一位喜欢摇滚的清华数学系朋友坐在门前台阶上。进入 3D 地图就能和他分一边耳机。')));
    }
    if (tableResident && stop.id === 'center') {
      const meet = el('button','wolf-stop-link',car ? t('Join sun123zxy at the Nine Gates table','到东侧牌桌找 sun123zxy') : t('Meet sun123zxy','认识 sun123zxy'));
      meet.type='button'; meet.onclick=()=>startAtSunTable();
      exhibit.append(meet);
    }
    if (elevenResident && stop.id === 'center') {
      const meet = el('a','wolf-stop-link',t('Draw a pendulum with Eleven','和十一号一起画单摆'));
      meet.href = car ? '#meet-eleven-center' : '#eleven-pendulum';
      exhibit.append(meet);
    }
    if (!panel.open) panel.showModal();
    panel.scrollTop = 0;
    const selectedTab = workId && body.querySelector('[role="tab"][aria-selected="true"]');
    (selectedTab || $('#close')).focus({ preventScroll: true });
  }
  function openWork(workId) {
    openStop(stops.find(s => s.workIds?.includes(workId)), workId);
  }
  function startAt(stop) {
    if (!stop) return;
    if (!car) { openStop(stop); return; }
    if (panel.open) panel.close();
    clearInput(); activities?.resetRoute(); bumperRide?.reset();
    car.reset(stop.parkX,stop.parkZ);
    changeTransport('car');
    setDriving(true);
    stage.scrollIntoView({block:'center',behavior:'instant'});
  }
  function visitHillsideRoom(id) {
    const home=stops.find(stop=>stop.id==='home');
    startAt(home);
    if (!field || !car) return;
    changeTransport('walk');
    if(id==='hillside-arrival') {
      const {x,z,lookX,lookZ}=home.arrival;
      if(car.canWalkAt(x,z)) car.reset(x,z,Math.atan2(z-lookZ,lookX-x));
      field.chooseStation('home-evening-door');
      selectCamera('first',true);
      return;
    }
    if (field.visitHillsideRoom(id)) {
      field.chooseStation(id);
      selectCamera('first',true);
      if(id==='hillside-sofa') firstLook.turn(.57,-.75);
    }
  }
  function startBumperRide() {
    if (!car || !bumperRide) { resident?.open(); return; }
    if (panel.open) panel.close();
    if (resident?.isOpen()) resident.close();
    clearInput(); activities.resetRoute();
    if (!bumperRide.start()) {
      resident?.open();
      return;
    }
    changeTransport('car');
    stage.scrollIntoView({block:'center',behavior:'instant'});
  }
  function startAfterClass() {
    const saved=evening.start();
    if (!car || !field) { journal.open('teaching'); return; }
    journal.close();
    if (driving && saved.checkpoint) return;
    startAt(stops.find(stop=>stop.id==='teaching'));
    changeTransport('walk');
    const desk=field.station('teaching-evening-draft');
    const point=saved.checkpoint;
    if (point && field.restoreHomeCheckpoint(point,saved.homeFloor)) return;
    if (point && car.canWalkAt(point[0],point[1])) car.reset(...point);
    else if (desk && car.canWalkAt(desk.x,desk.z)) {
      car.reset(desk.x,desk.z,Math.PI/2);
      field.chooseStation(desk.id);
    }
  }
  function visitOranges(direct=false){
    if(!field || !car){journal?.open('oranges');return;}
    const site=field.orangeVisit?.();
    if(!site){journal?.open('oranges');return;}
    if(panel.open)panel.close();
    if(direct||!driving){
      startAt(campusWalks.find(p=>p.id==='residence'));
      changeTransport('walk');
      car.reset(site.x,site.z,site.yaw);
      field.chooseStation(site.id);selectCamera('third');
    }else{
      changeTransport('walk');guideToFieldStation(site.id);
      stage.scrollIntoView({block:'nearest',behavior:'instant'});
    }
  }
  function visitGarden(direct=false,index,follow=false){
    if(!field||!car){journal?.open('garden');return;}
    const id=index===undefined?field.gardenVisit?.():'garden-'+index;
    const site=id&&field.station(id);
    if(!site){journal?.open('garden');return;}
    if(panel.open)panel.close();
    if(direct||!driving){
      if(!driving)startAt(stops.find(s=>s.id==='library'));
      clearInput();activities.resetRoute();
      changeTransport('walk');
      if(car.canWalkAt(site.x,site.z))car.reset(site.x,site.z,Math.PI);
      else guideToFieldStation(site.id);
      field.chooseStation(site.id);selectCamera('third');
    }else{
      changeTransport('walk');guideToFieldStation(site.id,follow);
    }
    stage.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function guideEvening(id) {
    if (id==='garden') { visitGarden();return; }
    if (id==='oranges') { visitOranges();return; }
    if (!car || !field) { journal.open(id); return; }
    if (!evening.get().active && id!=='graduation') evening.start();
    if (panel.open) panel.close();
    if (id==='wolf') { resident.goMeet(); return; }
    // A journal visit to a friend is an invitation. Reaching the court
    // early by jogging should not leave the player alone at the hoop.
    if (id==='eleven') field.inviteEleven('court');
    const ids={
      teaching:'teaching-evening-draft',center:'center-evening-discussion',library:'library-recommend',
      gate:'evening-gate',print:'evening-print',canteen:'evening-canteen','north-lake':'evening-lake-bench',
      home:'home-evening-door',graduation:'home-evening-case',sun:'center-nine-gates',eleven:'eleven-court',
      fish:'fish-order',grill:'grill-host',
    };
    const target=id==='graduation' && !field.station(ids.graduation) ? ids.home : ids[id];
    guideToFieldStation(target);
    stage.scrollIntoView({block:'nearest',behavior:'instant'});
  }
  function guideToFieldStation(id,follow=false) {
    const site=field?.station(id);
    if (!site) return;
    field.chooseStation(site.id);
    activities.guideToStation(site,follow);
  }
  function visitPost(kind,id){
    if(!field || !car){post?.open();return;}
    journal?.close();
    if(activities?.hasModal()){
      activities.closeHunt();
      if(location.hash==='#photo-hunt')history.replaceState(null,'',location.pathname+location.search);
    }
    if(panel.open)panel.close();
    if(kind==='board'){startAtBookshop();return;}
    if(kind==='route-print'){
      changeTransport('walk');guideToFieldStation('evening-print');
      stage.scrollIntoView({block:'nearest',behavior:'instant'});return;
    }
    if(kind==='kiosk'){
      const counter=field.station('evening-print');
      if(!counter)return;
      startAt(stops.find(s=>s.id==='home'));changeTransport('walk');
      if(car.canWalkAt(counter.x,counter.z)){
        car.reset(counter.x,counter.z,Math.atan2(counter.z-counter.pinZ,counter.pinX-counter.x));
        field.chooseStation(counter.id);selectCamera('third');
      }else guideToFieldStation(counter.id);
      return;
    }
    const stop=activities.startPrint(id);
    if(!stop){post.inspect(id);return;}
    if(kind==='camera')startAt(stop);
    changeTransport('walk');
    const view=printViewpoint(stop,car.canWalkAt,id,observer?.position);
    if(kind==='walk'){
      const x=view?.x??stop.parkX,z=view?.z??stop.parkZ;
      // A narrow arrival gate keeps even the far roof view within ten
      // metres of the clue. Auto walking still brakes to its usual 18 cm.
      activities.guideToStation({id:'print-view-'+stop.id,x,z,radius:.68,
        title:t('Photo spot · ','取景点 · ')+stop[lang].short});
      stage.scrollIntoView({block:'nearest',behavior:'instant'});
    }else{
      if(view && car.mode==='walk')car.reset(view.x,view.z,view.yaw);
      aimPrint(stop,id);
    }
  }
  function aimPrint(stop,id){
    if(!car)return;
    if(car.mode!=='walk')changeTransport('walk');
    if(car.mode!=='walk')return;
    selectCamera('first',true);
    const eye=car.getEyePosition(new THREE.Vector3());
    const view=aimAtPrint(stop,eye.x,eye.z,id,eye.y);
    if(!view)return;
    printLens={id,anchor:car.root.position.clone(),aperture:view.aperture};
    firstLook?.turn(view.yaw-car.root.rotation.y,view.pitch);
    $('#photo-hunt-tab')?.focus({preventScroll:true});
  }
  function startAtBookshop(){
    const bookshop=campusWalks.find(w=>w.id==='books');
    startAt(bookshop);changeTransport('walk');
    const site=field.station('bookshop-post');
    if(site && car.canWalkAt(site.x,site.z)){
      // Leave room in the frame for the third note and the action button.
      const z=car.canWalkAt(site.x,site.z+.55)?site.z+.55:site.z;
      car.reset(site.x,z,Math.atan2(z-site.pinZ,site.pinX-site.x));
      field.chooseStation(site.id);selectCamera('first',true);
      firstLook?.turn(0,z===site.z?-.37:-.31);
    }else activities.guideToStation(site||bookshop);
  }
  function startAtSunTable(mode='play') {
    if (panel.open) panel.close();
    if (!car || !field) { tableResident?.open(); return; }
    if (tableResident?.isOpen()) tableResident.close();
    startAt(stops.find(stop=>stop.id==='center'));
    changeTransport('walk');
    if (mode==='research') field.walkToSunLab();
    else field.walkToSun();
  }
  function startAtHeadphones() {
    const stop=stops.find(s=>s.id==='center');
    startAt(stop);
    if (!car || !field) return;
    changeTransport('walk');
    const site=field.station('center-headphones');
    if (site) {
      field.chooseStation(site.id);
      if (car.canWalkAt(site.x,site.z)) car.reset(site.x,site.z,Math.PI/2);
      else activities.walkTo([site.x,site.z],site.title);
    }
  }
  function startAtEleven(place='canteen') {
    if (panel.open) panel.close();
    if (!car || !field) {
      elevenResident?.open({place,view:place==='center' ? 'pendulum' : 'chat'});
      return;
    }
    elevenResident.close();
    const centerStop=stops.find(stop=>stop.id==='center');
    const onFootNearby=driving && car.mode==='walk' &&
      Math.hypot(car.root.position.x-centerStop.parkX,car.root.position.z-centerStop.parkZ)<26;
    if (onFootNearby) {
      activities.resetRoute();
      if (field.walkToEleven(place)) {
        stage.scrollIntoView({block:'center',behavior:'instant'});
        return;
      }
    }
    startAt(centerStop);
    changeTransport('walk');
    if (!field.walkToEleven(place)) {
      $('#status').textContent=t('Approach the marked spot on foot to meet Eleven.','步行走到地点标记旁，可以约十一号过来。');
    }
  }
  function selectCamera(next, walkOnEntry=false) {
    if (!car || (next==='follow' && !followView) || (next==='first' && !firstView) || (next==='second' && !eyeView)) return;
    if (next!=='third') {
      if (!driving && walkOnEntry) changeTransport('walk');
      if (!driving) setDriving(true);
      if (next==='second' && cameraPreference!=='second' && !observer.startWatching(car)) {
        $('#status').textContent=t('Find an open spot for Lang Erxia to stand.','到开阔的路面上，让狼二夏找个位置看你。');
        return;
      }
      stage.scrollIntoView({block:'nearest',behavior:'instant'});
    }
    if (next!=='second' && cameraPreference==='second') observer.stopWatching();
    if (['#first-person','#second-person'].includes(location.hash) && location.hash!=='#'+next+'-person') {
      history.replaceState(history.state,'',location.pathname+location.search);
    }
    clearInput(); firstLook?.reset(); firstView?.reset(); followView?.reset(); eyeView?.reset();
    cameraPreference=next;
    printLens=null;
    if (mapDescription) mount.setAttribute('aria-label', next==='first' ? t(
      'First-person campus. Drag or swipe to look around. Use WASD to move, C to centre your view, or P for the overhead view.',
      '第一人称大学岛。拖动或滑动环顾，WASD 移动，C 回正视线，P 回到俯视。'
    ) : next==='follow' ? t(
      'Follow view. Drag to orbit, WASD to move, C to centre, G for overhead.',
      '跟随镜头。拖动环顾，WASD 移动，C 回正，G 回到俯视。'
    ) : mapDescription);
    for (const [view,button] of Object.entries(viewButtons)) button?.setAttribute('aria-pressed',String(view===next));
    labelTouchControls();
  }
  for (const [view,button] of Object.entries(viewButtons)) button?.addEventListener('click',()=>{
    const selected = driving && view===cameraPreference;
    if (view==='third' && !driving) setDriving(true);
    selectCamera(selected?'third':view);
  });
  function openStaticDestination(hash) {
    const local=campusWalks.find(p=>hash==='#walk-'+p.id || hash==='#to-'+p.id);
    if (local) hash='#to-'+local.from;
    const id = (hash === '#walk-campus' || followStart(hash)) ? 'teaching'
      : hash === '#chalk-circle' ? 'center'
      : hash === '#photo-hunt' ? 'vpr'
      : hash.startsWith('#to-') ? hash.slice(4) : null;
    const place = id && stops.find(stop => stop.id === id || stop.workIds.includes(id));
    if (!place) return false;
    const workId = place.id === id ? undefined : id;
    // A shared challenge in the illustrated edition still refers to the game;
    // refreshing or translating it should keep the invitation to play.
    const query = new URLSearchParams(location.search);
    const checkpoint = hash === '#photo-hunt' ? readPhotoCheckpoint(query.get('photo')) : null;
    if (!(hash === '#photo-hunt' && (query.get('view') === 'read' || checkpoint))) {
      history.replaceState(history.state, '', workId ? '#work-' + workId : '#visit-' + place.id);
    }
    openStop(place, workId, hash);
    if(hash==='#chalk-circle'){
      // Land on the playable section below the illustration. A link from
      // the journal should also lead the keyboard straight to the seats.
      const heading=panel.querySelector('.six-title');
      if(heading){
        heading.tabIndex=-1;
        heading.focus({preventScroll:true});
        heading.scrollIntoView({block:'start',behavior:'instant'});
      }
      return true;
    }
    const note = hash === '#photo-hunt'
      ? t('The photo hunt uses the 3D map. You can read the TF-VPR paper here.', '实地看图找地点需要 3D 地图。你可以在这里阅读 TF-VPR 论文。')
      : t('This browser is showing the illustrated tour. You can explore this place here.', '当前浏览器使用图文导览，你可以在这里探索这个地点。');
    const continuation = checkpoint ? t(' Returning to 3D resumes photo ' + checkpoint.round + ' of 3.',
      ' 回到 3D 后会继续第 ' + checkpoint.round + ' 张线索，共 3 张。') : '';
    $('#panel-title').after(el('p', 'static-destination-note', note + continuation));
    if(hash==='#photo-hunt' && post){
      const prints=el('button','post-action',t('Play the bookshop photo story','玩书店的图文摄影故事'));
      prints.type='button';prints.dataset.postOpen='';prints.setAttribute('aria-haspopup','dialog');
      $('.static-destination-note').append(' ',prints);
    }
    return true;
  }
  function followStart(hash) {
    return /^#follow-campus(?:-(bike|car))?$/.exec(hash);
  }
  function readHash() {
    if(campus && location.hash==='#campus-post'){post?.open();return;}
    if(campus && location.hash==='#huanghuayuan'){journal?.deskPostcard();return;}
    if(campus && location.hash==='#last-roll'){journal?.lastRoll();return;}
    if(campus && location.hash==='#orange-walk'){visitOranges(true);return;}
    if(campus && location.hash==='#reading-garden'){visitGarden(true);return;}
    if (campus && !car && openStaticDestination(location.hash)) return;
    const follow=followStart(location.hash), shot=heroShot(location.hash);
    const walk=campus && campusWalks.find(p=>location.hash==='#walk-'+p.id);
    if (walk && car) {
      startAt(walk);
      changeTransport('walk');
      const [x,z,pitch]=walk.entry ?? [walk.x,walk.z,0];
      if (car.mode==='walk' && car.canWalkAt(x,z)) car.reset(x,z,walk.yaw);
      selectCamera('follow');
      firstLook?.turn(0,pitch);
      return;
    }
    if(campus && (location.hash==='#walk-campus' || follow)) {
      startAt(stops.find(stop=>stop.id==='teaching'));
      changeTransport(follow?.[1] ?? 'walk');selectCamera(follow?'follow':'third');
      return;
    }
    const meeting = /^#meet-eleven-(canteen|center|court|gym)$/.exec(location.hash);
    if (campus && /^#hillside-(arrival|sundeck|daybed|living|sofa|dining|primary-suite|bed|cinema)$/.test(location.hash)) {
      visitHillsideRoom(location.hash.slice(1));
      return;
    }
    if (location.hash==='#after-class' && journal) {
      if (!evening.get().active && evening.get().deskItem) journal.open();
      else startAfterClass();
    }
    else if(campus && location.hash==='#campus-archive'){
      if(!field || !car)journal?.open('home');
      else{
        startAt(stops.find(s=>s.id==='home'));changeTransport('walk');
        const desk=field.homeArchive;
        if(field.restoreHomeCheckpoint([desk.x,desk.z,Math.PI/2],'main') || car.canWalkAt(desk.x,desk.z)){
          car.reset(desk.x,desk.z,Math.PI/2);field.chooseStation(desk.id);
          selectCamera('first',true);
        }else guideEvening('home');
      }
    }
    else if(campus && location.hash==='#meet-table-friends'){
      startAtSunTable('play');field?.inviteWolfToSun();
    }
    else if (campus && location.hash==='#island-album') journal?.open('album');
    else if(campus && ['#campus-fork','#lakeside-chimes','#chalk-circle'].includes(location.hash)){
      const lake=location.hash==='#lakeside-chimes';
      if(!field || !car) journal?.open(lake?'north-lake':'gate');
      else {
        startAt(stops.find(s=>s.id===(lake?'north-lake':'center')));changeTransport('walk');
        const site=field.station(lake?'lake-chimes':location.hash==='#chalk-circle'?'center-chalk':'walk-route-wheel');
        if(site && car.canWalkAt(site.x,site.z)){car.reset(site.x,site.z,Math.PI/2);field.chooseStation(site.id);}
        else if(site) guideToFieldStation(site.id);
      }
    }
    else if (campus && location.hash==='#first-lab') {
      if(!field || !car) journal?.open('library');
      else {
        startAt(stops.find(s=>s.id==='library'));changeTransport('walk');
        const desk=field.station('library-recommend');
        if(desk && car.canWalkAt(desk.x,desk.z)) {car.reset(desk.x,desk.z,Math.PI/2);field.chooseStation(desk.id);}
        else guideToFieldStation('library-recommend');
      }
    }
    else if (location.hash==='#evening-journal' && journal) journal.open();
    else if (location.hash === '#first-person' && campus) selectCamera('first',true);
    else if (location.hash === '#second-person' && campus) selectCamera('second',true);
    else if (location.hash === '#bumper-ride' && campus) startBumperRide();
    else if (shot) heroView?.open(shot.portrait,shot.mode);
    else if (location.hash === '#sun123zxy') tableResident?.open();
    else if (location.hash === '#eleven' || location.hash === '#eleven-pendulum') {
      if (panel.open) panel.close();
      const drawing=location.hash==='#eleven-pendulum';
      elevenResident?.open({place:drawing ? 'center' : field?.getElevenPlace(),view:drawing ? 'pendulum' : 'chat'});
    }
    else if (meeting && elevenResident) startAtEleven(meeting[1]);
    else if (location.hash === '#nine-gates-lab' && tableResident) startAtSunTable('research');
    else if (location.hash === '#play-sun123zxy' && tableResident) startAtSunTable();
    else if (campus && location.hash==='#play-headphones') startAtHeadphones();
    else if (location.hash === '#lang-er-xia') resident?.open();
    else if (campus && location.hash.startsWith('#play-')) {
      let id=location.hash.slice(6);
      if (id === 'lang-er-xia' && resident) {
        if (!car) { resident.open(); return; }
        id = resident.meetingStop();
      }
      startAt(stops.find(stop=>stop.id===id));
    }
    else if (location.hash === '#to-lang-er-xia' && resident) {
      if (activities) resident.goMeet();
      else resident.open();
    }
    else if (campus && location.hash.startsWith('#visit-')) openStop(stops.find(stop => stop.id === location.hash.slice(7)));
    else if (location.hash.startsWith('#work-')) openWork(location.hash.slice(6));
    else activities?.openHash(location.hash);
  }
  if (createRoom) {
    panel.addEventListener('close', () => {
      if (panel.open || !isExhibitHash(location.hash)) return;
      if (history.state?.islandExhibitFrom) {
        // A rapid Back/Forward/Escape can queue two close events for the same dialog.
        if (returningFromExhibit) return;
        returningFromExhibit = true;
        history.back();
      }
      else history.replaceState(history.state, '', location.pathname + location.search);
    });
    // Let real links handle history, copying, and opening a work in a new tab.
    document.querySelector('[data-rock-visit]')?.addEventListener('click',event=>{
      if (location.hash==='#play-headphones' && !event.ctrlKey && !event.metaKey && !event.shiftKey && !event.altKey) {
        event.preventDefault(); startAtHeadphones();
      }
    });
    document.querySelectorAll('[data-campus-work]').forEach(link => {
      link.addEventListener('click', event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        const workId = link.dataset.campusWork;
        visitStop(stops.find(s => s.workIds?.includes(workId)), workId, '[data-campus-work="' + workId + '"]');
      });
    });
    window.addEventListener('hashchange', event => {
      returningFromExhibit = false;
      if(post?.isOpen() && location.hash!=='#campus-post')post.close(true);
      if (journal?.isOpen() && !['#evening-journal','#after-class','#island-album','#huanghuayuan','#last-roll','#orange-walk','#reading-garden'].includes(location.hash)) journal.close();
      if (heroView?.isOpen() && !heroShot(location.hash)) heroView.close();
      if (resident?.isOpen() && location.hash !== '#lang-er-xia') resident.close();
      if (tableResident?.isOpen() && location.hash !== '#sun123zxy') tableResident.close();
      if (elevenResident?.isOpen() && !['#eleven','#eleven-pendulum'].includes(location.hash)) elevenResident.close();
      const previousHash = new URL(event.oldURL).hash;
      // Returning to the unqualified island link restores the map. Other
      // campus links can open activities while preserving the selected eyes.
      if (['#first-person','#second-person'].includes(previousHash) && !location.hash) selectCamera('third');
      if (previousHash==='#bumper-ride' && location.hash!=='#bumper-ride') bumperRide?.endPractice();
      const photoOrigin = location.hash !== '#photo-hunt' && activities?.closeHunt();
      if (photoOrigin === event.newURL &&
          (isExhibitHash(location.hash) ? panel.open : !location.hash || driving)) return;
      const leftExhibit = isExhibitHash(previousHash);
      const coveringExhibit = car && location.hash === '#photo-hunt' && history.state?.islandPhotoFrom === event.oldURL;
      if (panel.open && leftExhibit && !coveringExhibit) panel.close();
      // Dismissing an exhibit restores the scene behind it. Replaying its
      // gameplay link would restart the activity and move the player.
      if (leftExhibit && event.newURL === exhibitEntry?.islandExhibitFrom) {
        if (!driving && exhibitEntry.islandExhibitOpener) {
          $(exhibitEntry.islandExhibitOpener)?.focus({preventScroll:true});
        }
        exhibitEntry = null;
        return;
      }
      if (campus && !location.hash && /^(#play-|#drive$|#walk-|#follow-campus(?:-(?:bike|car))?$|#after-class$|#hillside-|#meet-eleven-|#to-|#(?:first-lab|campus-archive|campus-fork|lakeside-chimes|chalk-circle|meet-table-friends|orange-walk|reading-garden)$)/.test(previousHash)) {
        setDriving(false);
      }
      readHash();
    });
  }
  document.querySelectorAll('[data-stop]').forEach(control => {
    control.addEventListener('click',event => {
      if (control.tagName === 'A' && (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey)) return;
      event.preventDefault();
      visitStop(stops.find(s => s.id === control.dataset.stop), undefined, '[data-stop="' + control.dataset.stop + '"]');
    });
  });
  $('#close').onclick = () => panel.close();
  panel.addEventListener('click',e => {
    const b = panel.getBoundingClientRect();
    if (e.target === panel && (e.clientX < b.left || e.clientX > b.right || e.clientY < b.top || e.clientY > b.bottom)) panel.close();
  });
  $('#enter-stop').onclick = () => visitStop(nearStop);
  function selectDistrict(value) {
    district = value;
    if (meetingLayer) meetingLayer.hidden = value !== 'eleven';
    document.querySelectorAll('[data-district]').forEach(button => {
      button.setAttribute('aria-pressed', String(button.dataset.district === district));
    });
    document.querySelectorAll('.ticket').forEach(button => {
      const stop = stops.find(item => item.id === button.dataset.stop);
      button.hidden = value !== 'all' && value !== 'eleven' && stop.district !== value;
    });
  }
  for (const button of document.querySelectorAll('button[data-district]')) {
    button.addEventListener('click', () => {
      setDriving(false);
      selectDistrict(button.dataset.district);
      requestedView = button.dataset.district;
      if(district==='eleven') stage.scrollIntoView({block:'center'});
      button.focus({preventScroll:true});
    });
  }

  function setDriving(value, planningRoute=false) {
    if (!car || driving === value) return;
    if (value) tripFocus?.enter();
    clearInput(); driving = value;
    student?.update(driving);
    explorer?.resetInput();
    if (value) selectDistrict('all');
    stage.classList.toggle('driving',value);
    $('.drive-hud').hidden = !value; $('.touch').hidden = !value;
    if (!value) {
      if(campus) $('#mini-map').setAttribute('aria-pressed','false');
      silence();
      // The overview uses its own camera. Consulting it between two legs of
      // a trip should preserve the player's eyes, including first-person yaw.
      if (!planningRoute && cameraPreference!=='third') selectCamera('third');
      if (!planningRoute && (followStart(location.hash) || location.hash.startsWith('#walk-'))) history.replaceState(history.state,'',location.pathname+location.search);
      bumperRide?.reset();
      activities?.stopMouse(); activities?.hideRouteArrow?.(); field?.hide();
      $('#enter-stop').hidden = true; nearStop = null;
      resident?.setNearby(null);
      explorer?.setView(car.root.position.x,car.root.position.z,2.6);
      requestedView = campus ? 'all' : null; activePreset = null;
      driveLabel(Math.hypot(car.root.position.x-stops[0].parkX,car.root.position.z-stops[0].parkZ)<1);
    }
    if (value) $('#overview').focus({preventScroll:true});
    else if (tripFocus) tripFocus.leave(planningRoute ? $('#island-destination') : null);
    else $('#drive').focus({preventScroll:true});
    // Keep the stage in view when the driver starts from a scrolled mobile screen.
    if (value && stage.getBoundingClientRect().top < 0) stage.scrollIntoView({block:'nearest'});
  }
  $('#drive').onclick = () => {
    if (campus && activities && !activities.trip && car && Math.hypot(car.root.position.x-stops[0].parkX,car.root.position.z-stops[0].parkZ)<1) {
      activities.openHash('#to-teaching');
    } else setDriving(true);
  };
  $('#overview').onclick = () => setDriving(false, campus);
  const transport = stage.querySelector('.travel-selector');
  let noticeTimer;
  function changeTransport(next) {
    if (!transport || !car || panel.open || talking() || activities?.hasModal()) return;
    clearTimeout(noticeTimer);
    const notice = $('#travel-notice');
    notice.textContent = '';
    const previousMode=car.mode;
    if (!car.setMode(next)) {
      notice.textContent = t('Move onto open ground to switch here.', '先走到宽一些的路面再换。');
      noticeTimer = setTimeout(() => { notice.textContent = ''; }, 3500);
      return;
    }
    clearInput();
    if (previousMode!==next) { firstLook?.reset(); firstView?.reset(); }
    stage.dataset.travelMode = next;
    student?.update(driving);
    for (const button of transport.children) {
      button.setAttribute('aria-pressed', String(button.dataset.travelMode === next));
    }
    labelTouchControls();
    setDriving(true);
  }
  function labelTouchControls() {
    const walk = car?.mode === 'walk' && cameraPreference!=='first';
    const touchLabels = walk
      ? [t('Move left','向左走'),t('Move right','向右走'),t('Move down','向下走'),t('Move up','向上走')]
      : [t('Turn left','左转'),t('Turn right','右转'),t('Move back','后退'),t('Move forward','前进')];
    stage.querySelectorAll('[data-control]').forEach((button, i) => button.setAttribute('aria-label',touchLabels[i]));
  }
  transport?.addEventListener('click', event => {
    const button = event.target.closest('button[data-travel-mode]');
    if (button) changeTransport(button.dataset.travelMode);
  });
  $('#reset').onclick = () => {
    clearInput(); activities?.resetRoute(); bumperRide?.reset(); car?.reset(); firstLook?.reset(); firstView?.reset(); driveLabel(true);
    selectDistrict('all');
    requestedView = 'landing';
    $('#status').textContent = campus ? t('Back home.','已回到小窝。') : t('Car returned to the starting line.','小车已回到起点。');
  };
  $('#audio').onclick = async () => {
    try {
      if (!context) {
        context = new AudioContext();
        campusSound=createCampusSound?.(context);
        oscillator = context.createOscillator(); oscillator.type = 'triangle';
        gain = context.createGain(); gain.gain.value = 0;
        oscillator.connect(gain).connect(context.destination); oscillator.start();
      }
      await context.resume(); sound = !sound;
      $('#audio').setAttribute('aria-pressed',String(sound));
      if (!sound) silence();
    } catch { $('#audio').disabled = true; }
  };
  window.addEventListener('keydown',e => {
    if (e.defaultPrevented || panel.open || talking() || activities?.hasModal() || e.target.closest('dialog[open]') || e.ctrlKey || e.metaKey || e.altKey) return;
    if (driving && tripFocus && e.key==='Tab') { tripFocus.wrapTab(e); return; }
    if (driving && student && !e.target.closest('select,textarea,input,[contenteditable="true"]')) {
      if (e.code==='ShiftLeft' || e.code==='ShiftRight') keys.add(e.code);
      if (student.key(e)) { e.preventDefault();return; }
    }
    if (driving && e.key==='Escape') {
      e.preventDefault();
      const expanded=stage.querySelector('#mini-map[aria-pressed=true]');
      if(expanded) expanded.setAttribute('aria-pressed','false');
      else setDriving(false);
      return;
    }
    if (e.target.closest('select,textarea,input,[contenteditable="true"]')) return;
    if (!mapOnScreen || (e.target !== document.body && !stage.contains(e.target) && e.target !== $('#drive'))) return;
    // A focused overview handles its own arrow keys for panning.
    // Arrows that reach the page before a trip should scroll it normally.
    if (!driving && e.key.startsWith('Arrow')) return;
    if ((e.code==='KeyV' && eyeView) || (e.code==='KeyP' && firstView) || (e.code==='KeyG' && followView)) {
      e.preventDefault();
      const view=e.code==='KeyV'?'second':e.code==='KeyG'?'follow':'first';
      if (!e.repeat) selectCamera(driving && cameraPreference===view?'third':view);
      return;
    }
    if (driving && (cameraPreference==='first' || cameraPreference==='follow') && !field?.view?.table && ['KeyI','KeyJ','KeyK','KeyL','KeyC'].includes(e.code)) {
      e.preventDefault();
      if (e.code==='KeyC') firstLook.reset();
      else keys.add(e.code);
      return;
    }
    if (transport && car && !e.repeat && /^(Digit|Numpad)[123]$/.test(e.code)) {
      e.preventDefault(); changeTransport(['car','bike','walk'][Number(e.code.at(-1))-1]); return;
    }
    if (campus && e.code === 'KeyM' && car && !e.repeat) {
      e.preventDefault();
      setDriving(!driving, driving);
      if (!driving) mount.focus({preventScroll:true});
      return;
    }
    if (!car) return;
    if (e.code === 'KeyF' && driving && !e.repeat && field?.act()) { e.preventDefault(); return; }
    if (e.code === 'KeyE' && driving && !e.repeat) { visitStop(nearStop); return; }
    if (e.code === 'KeyT' && driving && resident?.nearby() && !e.repeat) {
      e.preventDefault(); resident.open(); return;
    }
    if (!modes[e.code] || (!driving && (e.code === 'Space' || e.target.closest('.tickets,.map-controls,nav,dialog')))) return;
    if (e.code === 'Space' && e.target.closest('button,a[href],summary')) return;
    e.preventDefault();
    if (!driving) setDriving(true);
    activities?.takeOver();
    keys.add(e.code);
  });
  window.addEventListener('keyup',e => keys.delete(e.code));
  window.addEventListener('blur',() => { clearInput(); activities?.stopMouse(); });
  document.addEventListener('visibilitychange',() => {
    clock.reset(); clearInput();
    if (document.hidden) activities?.stopMouse();
    if (document.hidden) silence();
  });
  for (const button of document.querySelectorAll('[data-control]')) {
    button.addEventListener('pointerdown',e => {
      e.preventDefault(); activities?.takeOver(); button.setPointerCapture(e.pointerId); touchKeys.add(button.dataset.control);
    });
    const release = () => touchKeys.delete(button.dataset.control);
    button.addEventListener('pointerup',release); button.addEventListener('lostpointercapture',release);
  }

  function fallback() {
    silence();
    const interruptedEvening=driving && evening?.get().active;
    if (cameraPreference!=='third') selectCamera('third');
    firstLook?.dispose();
    firstLook=firstView=followView=eyeView=observer=null;
    for (const button of Object.values(viewButtons)) if (button) button.hidden=true;
    delete stage.dataset.cameraView;
    heroView?.contextLost?.();
    bumperRide?.dispose(); bumperRide=null;
    field?.dispose(); field=null;
    activities?.dispose(); activities = null;
    delete mount.dataset.ready;
    renderer?.setAnimationLoop(null); mount.replaceChildren(); $('#pins').replaceChildren();
    stage.classList.remove('driving','at-sun-table','table-side'); stage.classList.add('static-mode');
    $('.drive-hud').hidden = $('.touch').hidden = $('.scene-tools').hidden = $('#enter-stop').hidden = true;
    if (driving) tripFocus?.leave();
    car = null; driving = false; clearInput();
    if(post?.isOpen())post.refresh();
    else if (journal?.isOpen() || (interruptedEvening && !document.querySelector('dialog[open]'))) journal.open();
    resident?.setNearby(null);
    $('#drive').textContent = t('Explore destinations ↓','浏览岛上目的地 ↓');
    $('#drive').onclick = () => { $('#destinations').scrollIntoView({block:'center'}); $('.ticket').focus({preventScroll:true}); };
    $('.map-tag').textContent = t('Illustrated map','海岛地图');
    if (campus) {
      if (buildWorld) document.body.dataset.campusRecovery = 'failed';
      if (document.body.dataset.campusState === 'map') {
        document.body.dataset.campusState = 'read';
        if (panel.open) exhibitLinks.update(location.hash, false);
      }
      mount.setAttribute('role','img');
      mount.setAttribute('aria-label',t('University Island panorama. Explore the places in the directory below.', '大学岛全景图，地点详见下方目录。'));
      mount.removeAttribute('tabindex');
    }
  }
  function init() {
    renderer = new THREE.WebGLRenderer({canvas,antialias:true,alpha:false,powerPreference:'high-performance'});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1,1.7));
    const updateScale=createCampusRenderScale?.(renderer);
    const quality = $('#render-quality');
    if (quality && updateScale) {
      const key = 'university-island.render-quality';
      try { const stored=localStorage.getItem(key); quality.value = ['low','high'].includes(stored)?stored:'auto'; } catch {}
      updateScale.setMode(quality.value);
      quality.hidden = false;
      quality.onchange = () => {
        updateScale.setMode(quality.value);
        try { localStorage.setItem(key, quality.value); } catch {}
        if (driving) mount.focus({preventScroll:true});
      };
    }
    if (campus && typeof IntersectionObserver!=='undefined') {
      const visibility=new IntersectionObserver(([entry])=>{mapOnScreen=entry.isIntersecting;});
      visibility.observe(stage);
      renderer.domElement.addEventListener('webglcontextlost',()=>visibility.disconnect(),{once:true});
    }
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.setAttribute('aria-hidden','true');
    renderer.domElement.addEventListener('webglcontextlost', event => { event.preventDefault(); fallback(); });
    mount.append(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color('#89cabc');
    const tickCampusTime=bindCampusTime?.(scene,$('#campus-time'),lang);
    const updateCampusLight=createCampusDaylight?.(scene, renderer, () => quality?.value === 'high');
    if (!updateCampusLight) {
      scene.add(new THREE.HemisphereLight(0xfff7e5,0xffcd9c,1.63));
      const sun=new THREE.DirectionalLight(0xffeed7,2.15);
      sun.position.set(-90,155,94); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048);
      Object.assign(sun.shadow.camera,{left:-136,right:136,top:115,bottom:-115,near:1,far:390});
      sun.shadow.normalBias=.025; sun.shadow.bias=-.00021;
      scene.add(sun,sun.target);
    }
    const points = landContours.flat();
    const xsWorld = points.map(p => p[0]), zsWorld = points.map(p => p[1]);
    const bounds = { left: Math.min(...xsWorld)-5, right: Math.max(...xsWorld)+5,
      top: Math.min(...zsWorld)-5, bottom: Math.max(...zsWorld)+5 };
    const world = buildWorld(scene);
    car = createTraveler(scene,world.obstacles,canDriveOnLand,stops[0]);
    if (transport) { transport.hidden = false; stage.dataset.travelMode = car.mode; }
    const camera = new THREE.OrthographicCamera(-1,1,1,-1,.1,700);
    let activeCamera=camera, wasSeated=false;
    const getCamera=()=>activeCamera;
    observer=world.companion;
    if (viewButtons.second && createSecondPersonCamera && observer?.getEyePosition) {
      eyeView=createSecondPersonCamera(observer);
      viewButtons.second.hidden=false;
    }
    if (viewButtons.first && createFirstPersonCamera && createFirstPersonLook) {
      firstView=createFirstPersonCamera(car);
      if (viewButtons.follow && createFollowCamera) {
        followView=createFollowCamera(world.obstacles);
        viewButtons.follow.hidden=false;
      }
      firstLook=createFirstPersonLook(mount,()=>driving && (
        cameraPreference==='first' && activeCamera===firstView?.camera ||
        cameraPreference==='follow' && activeCamera===followView?.camera) &&
        !panel.open && !talking() && !activities?.hasModal() && !field?.view?.table);
      viewButtons.first.hidden=false;
    }
    if (firstView || eyeView) {
      if (viewButtons.third) viewButtons.third.hidden=false;
      stage.dataset.cameraView='third';
    }
    const drawScene=()=>renderCampusFrame ? renderCampusFrame(renderer,scene,activeCamera) : renderer.render(scene,activeCamera);
    function renderScene() {
      world.setEyeLevelSky?.(activeCamera.isPerspectiveCamera ? activeCamera.position : null,evening?.get().active);
      if (activeCamera===firstView?.camera) { firstView.render(drawScene); return; }
      if (activeCamera!==eyeView?.camera) { drawScene(); return; }
      // Exclude the observer's own glasses and hair only for this draw, so
      // collision queries, his turntable and other cameras still see him.
      const actor=observer.observerRoot, visible=actor.visible;
      actor.visible=false;
      try { drawScene(); }
      finally { actor.visible=visible; }
    }
    const wideView = new THREE.Vector3(14,34,46).normalize().multiplyScalar(235);
    const portraitView = new THREE.Vector3(41,51,32).normalize().multiplyScalar(235);
    const offset = wideView.clone();
    const courtyardView=new THREE.Vector3(3,56,21).normalize().multiplyScalar(235);
    const travelView=new THREE.Vector3();
    const center = new THREE.Vector3(0,0,0);
    const look = new THREE.Vector3();
    const projected = new THREE.Vector3();
    let width = 0, height = 0, viewW = 0;
    let lakeHintSeen=false;
    const listen=el('button','lake-listen',t('Hear the lake','听听湖边的声音'));
    listen.type='button'; listen.hidden=true;
    listen.onclick=()=>{listen.hidden=true; $('#audio').click();};
    if(campus) stage.append(listen);
    let speedText = '', oldNear = null, elapsed = 0;
    const pins = stops.map(s => {
      const button = el('button','pin');
      button.append(el('span','pin-number',s.number),el('span','pin-text',s[lang].short));
      button.dataset.zone = s.district; button.dataset.stopId = s.id;
      button.title = s[lang].name;
      button.setAttribute('aria-label',s[lang].name + ' · ' + s[lang].category);
      button.onclick = () => visitStop(s, undefined, '[data-stop-id="' + s.id + '"]'); $('#pins').append(button);
      return {button, stop:s, position:new THREE.Vector3(s.x,s.y,s.z)};
    });
    const roadView=stage.querySelector('[data-road-view]');
    if(roadView) roadView.onclick=()=>{
      firstLook.reset();
      firstLook.angles.road=!firstLook.angles.road;
      roadView.setAttribute('aria-pressed',String(firstLook.angles.road));
      roadView.textContent=firstLook.angles.road?t('Cockpit','看仪表'):t('Raise view','抬高视线');
    };
    const radar = $('#mini-map');
    if (campus) {
      radar.onclick=()=>radar.setAttribute('aria-pressed',String(radar.getAttribute('aria-pressed')!=='true'));
      stage.addEventListener('focusin',event=>{
        if(event.target!==radar && radar.getAttribute('aria-pressed')==='true')radar.setAttribute('aria-pressed','false');
      });
      radar.onkeydown=e=>{if(['Enter',' '].includes(e.key)){e.preventDefault();radar.click();}};
    }
    const map = radar.getContext('2d');
    const mapScale = Math.min(radar.width/(bounds.right-bounds.left),radar.height/(bounds.bottom-bounds.top));
    const xs = x => radar.width/2 + (x-(bounds.left+bounds.right)/2)*mapScale;
    const zs = z => radar.height/2 + (z-(bounds.top+bounds.bottom)/2)*mapScale;
    const baseMap = document.createElement('canvas');
    baseMap.width = radar.width; baseMap.height = radar.height;
    const bg = baseMap.getContext('2d');
    bg.fillStyle = '#83beb1'; bg.fillRect(0,0,radar.width,radar.height);
    bg.fillStyle = '#e9e3c5';
    function trace(ctx, points) {
      ctx.beginPath();
      points.forEach(([x,z],i) => i ? ctx.lineTo(xs(x),zs(z)) : ctx.moveTo(xs(x),zs(z)));
    }
    for (const contour of landContours) { trace(bg,contour); bg.closePath(); bg.fill(); }
    if (geography.northLake) {
      bg.fillStyle = '#66a5aa';
      trace(bg,geography.northLake.shoreline);
      bg.closePath(); bg.fill();
      bg.fillStyle = '#e9e3c5';
      trace(bg,geography.northLake.island);
      bg.closePath(); bg.fill();
    }
    bg.strokeStyle = '#92937b'; bg.lineWidth = 1.25;
    for (const road of roads) { trace(bg,road); bg.stroke(); }
    const zoneColors = { life: '#a5432c', campus: '#28654f', research: '#3e6078' };
    for (const stop of stops) {
      bg.fillStyle = zoneColors[stop.district] || '#244d46';
      bg.beginPath(); bg.arc(xs(stop.x),zs(stop.z),2.15,0,Math.PI*2); bg.fill();
    }
    function drawPosition() {
      map.drawImage(baseMap,0,0);
      activities?.drawMap(map,xs,zs);
      if (field?.elevenPosition) {
        const {x,z}=field.elevenPosition;
        const px=xs(x), pz=zs(z);
        map.save();
        map.fillStyle='#ef9042'; map.strokeStyle='#492d21'; map.lineWidth=1;
        map.beginPath(); map.arc(px,pz,3.3,0,Math.PI*2); map.fill(); map.stroke();
        map.beginPath(); map.moveTo(px-3,pz); map.lineTo(px+3,pz);
        map.moveTo(px,pz-3); map.quadraticCurveTo(px-1.6,pz,px,pz+3); map.stroke();
        map.restore();
      }
      if (world.companion) {
        const wolf = world.companion.position;
        map.save();
        map.translate(xs(wolf.x),zs(wolf.z)); map.rotate(Math.PI/4);
        map.fillStyle = '#ffd053'; map.strokeStyle = '#302b37'; map.lineWidth = 1.2;
        map.fillRect(-2.5,-2.5,5,5); map.strokeRect(-2.5,-2.5,5,5);
        map.restore();
      }
      map.save();
      map.translate(xs(car.root.position.x),zs(car.root.position.z)); map.rotate(-car.root.rotation.y);
      if(campus) map.scale(1.75,1.75);
      map.beginPath(); map.moveTo(6,0); map.lineTo(-4,3.7); map.lineTo(-2,0); map.lineTo(-4,-3.7); map.closePath();
      map.fillStyle='#e15529'; map.strokeStyle='#faf8ef'; map.lineWidth=1.1; map.fill(); map.stroke(); map.restore();
    }
    const miniPoint = (x,y) => [
      (x-radar.width/2)/mapScale + (bounds.left+bounds.right)/2,
      (y-radar.height/2)/mapScale + (bounds.top+bounds.bottom)/2,
    ];
    activities = createDriveActivities?.({ stage, mount, panel, lang, stops, geography,
      car, world, scene, camera, getCamera, renderScene, renderer, radar, miniPoint,
      startDriving() { if (panel.open) panel.close(); setDriving(true); },
      clearInput, guideToFieldStation, post, aimPrint,
    });
    field=createFieldActivities?.({stage,mount,lang,stops,geography,traveler:car,world,scene,camera,getCamera,renderer,activities,changeTransport,clearInput,evening,post,guideToFieldStation,soundEnabled:()=>sound,
      oranges:journal?.oranges,openOrangeBook:journal?.openOrangeBook,
      garden:journal?.garden,openGarden:journal?.openGarden,visitGarden,
      openSun:() => tableResident?.open({atTable:true}), openEleven:options => elevenResident?.open(options)});
    const meetingPins = [];
    for (const option of stage.querySelectorAll('#island-destination option[value^="eleven-"]')) {
      const site = field?.station(option.value);
      if (!site) continue;
      const button = el('button','pin eleven-venue-pin',option.textContent.split(' · ').pop());
      button.type = 'button';
      button.dataset.venue = site.id;
      button.setAttribute('aria-label',t('Set destination: ','设为目的地：') + option.textContent);
      button.hidden = true;
      button.onclick = () => guideToFieldStation(site.id);
      if (!meetingLayer) {
        meetingLayer = el('div','pins');
        meetingLayer.hidden = true;
        $('#pins').append(meetingLayer);
      }
      meetingLayer.append(button);
      meetingPins.push({button, position:new THREE.Vector3(site.pinX,site.pinY,site.pinZ)});
    }
    const meetingFilter = document.querySelector('[data-district="eleven"]');
    if (meetingFilter) meetingFilter.hidden = !meetingPins.length;
    bumperRide=createBumperRide?.({stage,lang,geography,world,scene,field,traveler:car,replay:startBumperRide});
    const tableCard=stage.querySelector('.field-card');
    let cardWidth=0, cardHeight=0, tableShiftX=0, tableShiftY=0;
    if (tableCard && typeof ResizeObserver !== 'undefined') {
      const observer=new ResizeObserver(([entry])=>{
        const box=entry.borderBoxSize?.[0];
        cardWidth=box?.inlineSize ?? entry.target.offsetWidth;
        cardHeight=box?.blockSize ?? entry.target.offsetHeight;
      });
      observer.observe(tableCard);
      renderer.domElement.addEventListener('webglcontextlost',()=>observer.disconnect(),{once:true});
    }
    const place = el('span','drive-place');
    $('.drive-hud').append(place);
    place.hidden = true;
    let extent = 240;
    function screenAxes(vector) {
      const horizontal = Math.hypot(vector.x,vector.z);
      const pitch = vector.y/vector.length();
      return { rightX:vector.z/horizontal,rightZ:-vector.x/horizontal,
        downX:vector.x/(horizontal*pitch),downZ:vector.z/(horizontal*pitch),pitch };
    }
    explorer = createExplorer(stage, {
      bounds, maxZoom: campus ? 14 : 6,
      isDriving: () => driving,
      getFrame: () => ({width,height,spanX:viewW,...screenAxes(offset)}),
      onChange() { requestedView = activePreset = null; if (district !== 'all' && district !== 'eleven') selectDistrict('all'); },
      onFit() { selectDistrict('all'); requestedView = 'all'; }
    });
    const coastPoints = points;
    function fit(points, vector, ratio, padding) {
      const a = screenAxes(vector);
      const forwardX = -a.rightZ, forwardZ = a.rightX;
      let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
      for (const [x,z] of points) {
        const across=x*a.rightX+z*a.rightZ;
        const down=(x*forwardX+z*forwardZ)*a.pitch;
        left=Math.min(left,across);right=Math.max(right,across);
        top=Math.min(top,down-6);bottom=Math.max(bottom,down);
      }
      const midX=(left+right)/2, midZ=(top+bottom)/(2*a.pitch);
      return {x:midX*a.rightX+midZ*forwardX,z:midX*a.rightZ+midZ*forwardZ,
        span:Math.max(right-left+padding,(bottom-top+padding)*ratio)};
    }
    let frozenBackdrop = false;
    function frame(time) {
      if (document.hidden) { clock.reset(); return; }
      if (heroView?.isOpen()) { heroView.render(time); frozenBackdrop = false; clock.reset(); return; }
      if (!mapOnScreen && !driving) { clock.reset(); return; }
      const paused = Boolean(panel.open || talking() || activities?.hasModal());
      // Keep the last map frame under reading dialogs. Resize gets one fresh
      // frame, as does a camera opened before the last dialog has cleared.
      if (paused && frozenBackdrop && !activities?.awaitingFrame && mount.clientWidth === width && mount.clientHeight === height) {
        clock.reset();
        return;
      }
      const dt = clock.sample(time, driving || paused ? 0 : 1000/30);
      if (dt === null) return;
      tickCampusTime?.(time);
      elapsed += dt;
      const w = mount.clientWidth, h = mount.clientHeight;
      if (!w || !h) return;
      const resized = w !== width || h !== height;
      if (updateScale) updateScale(w,h,time,driving && !paused);
      else if (resized) renderer.setSize(w,h,false);
      if (resized) { width=w; height=h; }
      const ratio = w/h;
      const portraitMap = window.innerWidth <= 700 && ratio < 1.5;
      const atlasAngle = portraitMap ? portraitView : wideView;
      if (resized || requestedView) {
        const full = fit(coastPoints,atlasAngle,ratio,15);
        extent = full.span;
        if (requestedView || (resized && activePreset)) {
          const key = requestedView || activePreset;
          activePreset = key; requestedView = null;
          if (key === 'landing' && !campus) {
            const openingSpan = portraitMap ? landing.portrait : Math.max(landing.width,landing.height*ratio);
            explorer.setView(landing.x,landing.z,full.span/openingSpan);
          } else {
            const region = key === 'eleven' ? fit(meetingPins.map(({position})=>[position.x,position.z]),atlasAngle,ratio,22)
              : (key === 'all' || key === 'landing') ? full : fit(stops.filter(s=>s.district===key)
              .map(s=>[s.x,s.z]),atlasAngle,ratio,35);
            explorer.setView(region.x,region.z,full.span/region.span);
          }
        }
      }
      const overviewWidth = extent/explorer.view.zoom;
      if(campus) stage.classList.toggle('compact-pins',!driving && w<700 && explorer.view.zoom<=1.16);
      const parked = driving && car.mode!=='walk' && nearStop && !activities?.trip && Math.abs(car.speed) < 2;
      const parkedView = parked ? nearStop.parkedView : null;
      // Gradually reveal the teaching facade as a walker approaches the forecourt.
      const teachingFrame=campus && driving && cameraPreference==='third' && car.mode==='walk'
        ? 1-THREE.MathUtils.smoothstep(Math.hypot(car.root.position.x-9,car.root.position.z+39),3.5,11) : 0;
      const closeWidth = car.mode === 'walk' ? 14+11*teachingFrame : car.mode === 'bike' ? 18 : 22;
      const closeHeight = car.mode === 'walk' ? 11+8*teachingFrame : car.mode === 'bike' ? 13 : 16;
      const driveWidth = Math.max(parkedView?.minWidth ?? closeWidth,(parkedView?.height ?? (parked ? closeHeight+3 : closeHeight))*ratio);
      const onsiteView=field?.view ?? bumperRide?.view;
      const atTable=driving && Boolean(onsiteView?.table);
      const sideTable=atTable && w>=635 && w/h>1.1;
      stage.classList.toggle('at-sun-table',atTable);
      stage.classList.toggle('table-side',sideTable);
      // Frame the tiles in the unoccupied part of the canvas. Raycasting uses
      // this projection too, so the 3D ranks and their click targets move together.
      // On a short phone the street dialogue is docked on the right.
      // Leave room below the friends' shoes on a narrow portrait screen.
      const meeting=onsiteView?.streetMeeting;
      const onRight=meeting&&w>=565&&h<=520;
      const panelX=sideTable||onRight ? Math.min(w*.43,cardWidth+20) : 0;
      const panelY=atTable && !sideTable ? Math.min(h*.52,cardHeight+15) :
        meeting&&!onRight&&w<740 ? Math.min(h*.22,Math.max(0,cardHeight-58)) : 0;
      const goalW = driving ? (onsiteView ? Math.max(onsiteView.width*w/(w-panelX),onsiteView.height*w/(h-panelY)) : driveWidth) : overviewWidth;
      const blend = (resized || reduced.matches || !viewW) ? 1 : 1-Math.exp(-dt*4.8);
      viewW = THREE.MathUtils.lerp(viewW,goalW,blend);
      // The authored close-ups for the grill, board and indoor activities
      // put their small interactive targets back under the pointer.
      const following=driving && cameraPreference==='follow' && (!onsiteView || onsiteView.allowFollow);
      const controls = driving && !paused && activities ? activities.controls(dt) : {};
      if (driving && !paused) {
        if (car.mode === 'walk') controls.screenForward = cameraPreference==='second' && activeCamera===eyeView?.camera
          ? eyeView.screenForward : Math.atan2(offset.z,-offset.x);
        for (const k of keys) if (modes[k]) controls[modes[k]] = true;
        for (const k of touchKeys) controls[k] = true;
        if (student && car.mode==='walk') controls.run=student.running || keys.has('ShiftLeft') || keys.has('ShiftRight');
        if ((cameraPreference==='first' || following) && !atTable) {
          let yaw=Number(keys.has('KeyJ'))-Number(keys.has('KeyL'));
          const pitch=Number(keys.has('KeyI'))-Number(keys.has('KeyK'));
          if (!following && car.mode==='walk') {
            yaw+=Number(keys.has('ArrowLeft') || touchKeys.has('left'))-Number(keys.has('ArrowRight') || touchKeys.has('right'));
            controls.left=keys.has('KeyA'); controls.right=keys.has('KeyD');
          }
          if (yaw || pitch) firstLook.turn(Math.sign(yaw)*dt*1.95,pitch*dt*1.35);
          if (car.mode==='walk' && !car.isSeated && controls.travelHeading===undefined) {
            controls.turningHead=firstLook.consumeMovement();
            const heading=car.root.rotation.y+firstLook.angles.yaw;
            if (following) controls.screenForward=heading;
            else controls.firstPersonHeading=heading;
          }
        }
      }
      if (!paused && (driving || car.speed)) {
        const before=car.root.rotation.y;
        const bodyTurn=car.update(dt,controls);
        if (following && car.mode==='walk') {
          // WASD is relative to the screen. Keep the orbit independent of a
          // turn in place, even when the player walks back towards the lens.
          const relative=firstLook.angles.yaw+before-car.root.rotation.y;
          firstLook.angles.yaw=Math.atan2(Math.sin(relative),Math.cos(relative));
        }
        // Preserve the world-space gaze while the planted feet catch up.
        if (bodyTurn && controls.firstPersonHeading!==undefined) firstLook.angles.yaw-=bodyTurn;
      }
      world.companion?.update(elapsed, dt, car, {paused, active:driving, reducedMotion:reduced.matches});
      if (driving && !paused) activities?.update(dt);
      field?.update(elapsed,dt,{active:driving,paused,reduced:reduced.matches});
      bumperRide?.update(dt,{active:driving,paused,reducedMotion:reduced.matches});
      look.set(explorer.view.x,0,explorer.view.z);
      if (driving) {
        look.copy(car.root.position);
        look.y+=2.35*teachingFrame;
        look.z-=2.5*teachingFrame;
        if (onsiteView) look.set(onsiteView.x,onsiteView.y,onsiteView.z);
        else if (parked && car.mode!=='walk') {
          look.x = parkedView?.x ?? THREE.MathUtils.lerp(look.x,nearStop.x,.30);
          look.z = parkedView?.z ?? THREE.MathUtils.lerp(look.z,nearStop.z,.36);
          look.y = parkedView?.y ?? 1.4;
        }
      }
      center.lerp(look,blend);
      travelView.copy(wideView).lerp(courtyardView,teachingFrame).setLength(235);
      offset.lerp(driving ? (onsiteView?.cameraOffset ?? travelView) : atlasAngle,blend);
      // In a dedicated orthographic close-up clip intervening buildings, retaining
      // the whole lectern. Use the actual animated lens distance during the blend.
      camera.near=onsiteView?.nearDepth ? Math.max(.1,offset.length()-onsiteView.nearDepth) : .1;
      camera.position.copy(center).add(offset); camera.lookAt(center);
      const viewH = viewW/ratio;
      tableShiftX=THREE.MathUtils.lerp(tableShiftX,(onRight?-1:1)*panelX/(2*w),blend);
      tableShiftY=THREE.MathUtils.lerp(tableShiftY,panelY/(2*h),blend);
      Object.assign(camera,{left:viewW*(-.5-tableShiftX),right:viewW*(.5-tableShiftX),
        top:viewH*(.5-tableShiftY),bottom:viewH*(-.5-tableShiftY)});
      camera.updateProjectionMatrix(); camera.updateMatrixWorld();
      let currentView='third';
      if (driving && !atTable) {
        if (following) currentView='follow';
        if (cameraPreference==='first') currentView='first';
        if (cameraPreference==='second' && observer.watching) currentView='second';
      }
      if (car.isSeated && !wasSeated) firstLook?.reset();
      wasSeated=Boolean(car.isSeated);
      if(printLens && (currentView!=='first' || car.mode!=='walk' || activities?.printSubject!==printLens.id ||
        car.root.position.distanceToSquared(printLens.anchor)>.0625))printLens=null;
      if (currentView==='first') activeCamera=firstView.update(car,ratio,dt,reduced.matches,firstLook.angles,printLens?.aperture);
      else if (currentView==='follow') activeCamera=followView.update(car,ratio,dt,reduced.matches,firstLook.angles,h);
      else if (currentView==='second') activeCamera=eyeView.update(car,ratio,dt,reduced.matches);
      else {
        if (activeCamera===followView?.camera) followView.reset();
        if (activeCamera===eyeView?.camera) eyeView.reset();
        if (activeCamera===firstView?.camera) firstView.reset();
        activeCamera=camera;
      }
      if ((eyeView || firstView) && stage.dataset.cameraView!==currentView) stage.dataset.cameraView=currentView;
      stage.classList.toggle('resting',Boolean(driving && car.isSeated && !atTable));
      stage.classList.toggle('road-view',driving && currentView==='first' && car.mode==='car' && Math.abs(car.speed)>1);
      student?.update(driving && !atTable);
      field?.project(activeCamera,w,h);
      if (!paused) world.updateClassChange?.(elapsed,dt,car,reduced.matches);
      if (!reduced.matches) world.animate(elapsed,dt);
      car.updateDetail?.(activeCamera,h);
      const freeView=currentView==='follow' || (currentView==='third' && !onsiteView);
      world.setSightline?.(driving && freeView && !car.isSeated ? car : null,currentView==='third'?onsiteView:null);
      updateCampusLight?.(center,viewW,ratio,activeCamera,driving,time,evening?.get().active);
      const showTraveler=car.root.visible;
      if(onsiteView?.nearDepth && !onsiteView.showPlayer && activeCamera===camera) car.root.visible=false;
      world.updateSoleShade?.(car,driving&&car.root.visible);
      try { renderScene(); } finally { car.root.visible=showTraveler; }
      if(paused)activities?.holdFrame?.(renderer.domElement);
      frozenBackdrop = paused;
      for (const pin of pins) {
        projected.copy(pin.position).project(activeCamera);
        const x = (projected.x+1)*w/2, y = (1-projected.y)*h/2;
        const distant=currentView!=='third' && pin.position.distanceToSquared(car.root.position)>28*28;
        pin.button.hidden = distant || Math.abs(projected.z)>1 || field?.covers(pin.stop) || (!driving && district !== 'all' && district !== pin.stop.district) || x < 20 || x > w-20 || y < 24 || y > h-28;
        if (!pin.button.hidden) pin.button.style.translate = x.toFixed(1)+'px '+y.toFixed(1)+'px';
      }
      if (district === 'eleven') {
        for (const {button,position} of meetingPins) {
          projected.copy(position).project(activeCamera);
          const x=(projected.x+1)*w/2, y=(1-projected.y)*h/2;
          button.hidden = x<0 || x>w || y<0 || y>h;
          if (!button.hidden) button.style.translate = x.toFixed(1)+'px '+y.toFixed(1)+'px';
        }
      }
      if (driving) {
        drawPosition();
        const position = car.root.position;
        // Wait for the route controls to clear before offering the lake
        // sound. On a narrow phone its old position covered the Stop button.
        const routing=activities?.movingToPoint || activities?.routeVisible;
        if(campus && !routing && !lakeHintSeen && geography.nearNorthLake?.(position.x,position.z,9)) {
          lakeHintSeen=true;
          if(!sound) { listen.hidden=false; setTimeout(()=>{listen.hidden=true;},9000); }
        }
        if(sound || routing || (!listen.hidden && !geography.nearNorthLake?.(position.x,position.z,9))) listen.hidden=true;
        const nearby = scenicStops.find(s => Math.hypot(position.x-s.x,position.z-s.z)<(s.radius || 11));
        let placeName = nearby?.[lang];
        if (campus && !placeName) {
          let closest = stops[0], shortest = Infinity;
          for (const stop of stops) {
            const distance = Math.hypot(position.x-stop.parkX,position.z-stop.parkZ);
            if (distance < shortest) { closest = stop; shortest = distance; }
          }
          placeName = closest[lang].short + t(' vicinity','一带');
        }
        place.hidden = !placeName;
        if (placeName && place.textContent !== placeName) place.textContent = placeName;
        let best = 4.8; nearStop = null;
        for (const s of stops) {
          const d = Math.min(Math.hypot(position.x-s.x, position.z-s.z),
            Math.hypot(position.x-s.parkX, position.z-s.parkZ));
          if (d < best) { best = d; nearStop = s; }
        }
        const action = $('#enter-stop');
        resident?.setNearby(position);
        action.hidden = !nearStop;
        if (nearStop && oldNear !== nearStop) action.replaceChildren(el('kbd','','E'), ' ' + (nearStop.id==='home'?t('Open the house gallery','打开住宅图集'):t('Read about ','查看介绍 · ')+nearStop[lang].name));
        oldNear = nearStop;
        const value = Math.round(Math.abs(car.speed)*3.6) + ' km/h';
        if (value !== speedText) { $('#speed').textContent = value; speedText = value; }
      }
      if (sound && !document.hidden) {
        if (driving && !paused && (!onsiteView || onsiteView.allowFollow)) campusSound?.update(car,dt);
        else campusSound?.stop();
        const at = context.currentTime;
        oscillator.frequency.setTargetAtTime(37 + Math.abs(car.speed)*6,at,.065);
        gain.gain.setTargetAtTime(driving && !paused && (!car.mode || car.mode === 'car') ? .029 : 0,at,.08);
      }
    }
    mount.dataset.ready = 'true';
    frame(performance.now());
    renderer.setAnimationLoop(frame);
  }
  if (buildWorld) {
    try { init(); } catch (error) { console.warn('Interactive atlas could not start.',error); fallback(); }
  } else fallback();
  readHash();
}
