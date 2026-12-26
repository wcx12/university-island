import * as THREE from 'three';
import { createFootNavigator, createRoadNavigator, locateOnRoute } from './navigation.js';
import {campusWalks} from './campus-plots.js';
import { createMouseDriver } from './mouse-driver.js';
import { createGuidanceUI } from './guidance.js';
import { createRouteArrow } from './route-arrow.js';
import { createPhotoHunt } from './photo-hunt.js';
import { evaluatePhoto } from './photo-landmarks.js';
import { createPocketTicket } from './grill-ticket.js';
import { hillsideLot } from './hillside-footprint.js';

export function createDriveActivities({
  stage, mount, lang, stops, geography, car, world, scene, camera, renderer,
  getCamera=()=>camera, renderScene=()=>renderer.render(scene,getCamera()),
  radar, miniPoint, startDriving, clearInput, guideToFieldStation, post, aimPrint,
}) {
  const roads = createRoadNavigator(geography, world.obstacles);
  const home=stops.find(stop=>stop.id==='home');
  const footpaths = createFootNavigator(roads,car.canWalkAt,{
    west:home.x+hillsideLot.west,east:home.x+hillsideLot.east,
    back:home.z+hillsideLot.back,front:home.z+hillsideLot.front,
  });
  const mouse = createMouseDriver(car, world.obstacles);
  const position = () => [car.root.position.x, car.root.position.z];
  const parking = stop => [stop.parkX, stop.parkZ];
  const goalFor = stop => stop.field && car.mode==='walk' ? [stop.x,stop.z] : parking(stop);
  const routePlanner = stop => stop.field && car.mode==='walk' ? footpaths : roads;
  const gap = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  let destination = null, route = null, mousePoint = null, walkLabel = '';
  let followingDestination = false;
  let trip = null, arrivalTime = 0;
  let lastUpdate = 0, nextPlan = 0, routeIndex = 0, lastMouseStatus = 'idle';
  let lastMode = car.mode;

  // An unobtrusive bullseye sits on the actual selected patch of road.
  const marker = new THREE.Group();
  for (const [inner, outer, color] of [[.77,1.03,0xfff6de],[.56,.79,0xae472d]]) {
    const ring = new THREE.Mesh(new THREE.RingGeometry(inner,outer,36),
      new THREE.MeshBasicMaterial({ color, depthWrite:false, polygonOffset:true, polygonOffsetFactor:-1 }));
    ring.rotation.x = -Math.PI/2;
    marker.add(ring);
  }
  marker.visible = false;
  scene.add(marker);
  const arrow = createRouteArrow(scene);
  const guide = createGuidanceUI({ stage, lang, onSelect:select,
    onFollow:jog => trip && moveTo(goalFor(destination),true,'',jog),
    onCancel:clearDestination, onMouseCancel:stopMouse });
  const hunt = createPhotoHunt({ stage, lang, stops, post, aimPrint,
    startDriving() { clearDestination(); startDriving(); },
    getPosition:() => car.root.position,
    captureView(stop,subject,hasFrame) {
      if(!hasFrame)renderScene();
      const canvas = renderer.domElement;
      const result = stop ? evaluatePhoto({stop, camera:getCamera(), scene, traveler:car.root,
        width:canvas.width, height:canvas.height},subject) : {points:[],copies:[]};
      return {canvas,...result};
    },
    clearInput() { clearInput(); stopMouse(); },
  });
  const shortcut = document.querySelector('#photo-shortcut');
  shortcut.hidden = false;
  shortcut.onclick = () => hunt.open();
  const walks=campusWalks.map(p=>({...p,field:p.id,[lang]:{name:p[lang]}}));
  const picker = stage.querySelector('#island-destination');
  picker.hidden = false;
  picker.onchange = () => {
    const id = picker.value;
    const stop = stops.find(s => s.id === id) ?? walks.find(s=>s.id===id);
    picker.value = '';
    if (stop) select(stop);
    else if (id) guideToFieldStation(id);
  };

  function clearDestination() {
    if (followingDestination && mouse.active) stopMouse();
    destination = route = trip = null;
    delete stage.dataset.routeTo;
    arrow.hide();
    guide.setDestination(null);
  }

  function arrive() {
    trip = route = null;
    arrivalTime = 0;
    delete stage.dataset.routeTo;
    arrow.hide();
    guide.update({ arrived:true });
  }

  function select(stop) {
    stopMouse();
    destination = stop;
    trip = {id:stop.id,field:stop.field};
    stage.dataset.routeTo=stop.id;
    arrow.hide();
    route = routePlanner(stop).plan(position(),goalFor(stop));
    routeIndex = 0;
    nextPlan = 1;
    lastUpdate = 1;
    guide.setDestination(stop);
    startDriving();
  }

  function update(dt) {
    if (lastMode !== car.mode) {
      lastMode = car.mode;
      if (trip?.field) { route=null; nextPlan=0; }
      if (mouse.active && mousePoint) moveTo(followingDestination && trip ? goalFor(destination) : mousePoint,followingDestination,walkLabel);
    }
    if (lastMouseStatus !== mouse.status) {
      lastMouseStatus = mouse.status;
      guide.setMouseState(mouse.status,walkLabel);
      if (!mouse.active) {
        marker.visible = false;
        mousePoint = null;
      }
    }
    if (!destination) return;
    if (!trip) {
      arrivalTime += dt;
      if (arrivalTime > 4) clearDestination();
      return;
    }
    nextPlan -= dt;
    lastUpdate += dt;
    if (lastUpdate < .15) return;
    lastUpdate = 0;
    const here = position(), goal = goalFor(destination);
    const reach = destination.field && car.mode==='walk' ? destination.radius : 4.4;
    if (gap(here,goal) < reach) {
      if (destination.field && car.mode!=='walk') {
        route=null;
        arrow.hide();
        guide.update({turn:'dismount'});
        return;
      }
      arrive();
      return;
    }
    let progress = route && locateOnRoute(route,here);
    if ((!progress || progress.offset > 5) && nextPlan <= 0) {
      route = routePlanner(destination).plan(here,goal);
      progress = route && locateOnRoute(route,here);
      nextPlan = 1.2;
    }
    if (!progress || progress.offset > 5) {
      arrow.hide();
      guide.update({ offRoute:true });
      return;
    }
    routeIndex = progress.index;
    arrow.update(route,progress,here);
    const fork = route.turns.find(j => j.at >= progress.along-1 && j.at <= progress.along+14);
    let turn = fork?.direction;
    const ahead = route.points[Math.min(progress.index+4,route.points.length-1)];
    const dx = ahead[0]-here[0], dz = ahead[1]-here[1];
    const heading = car.root.rotation.y;
    if (!turn && Math.abs(car.speed) > 1 && progress.remaining > 8 &&
        (dx*Math.cos(heading)-dz*Math.sin(heading))*Math.sign(car.speed) < -.60*Math.hypot(dx,dz)) {
      turn = 'back';
    }
    const departing = progress.along < 4.5 && route.length > 7 && (!fork || fork.at > 9);
    guide.update({ remaining:progress.remaining, turn:turn || (departing ? 'depart' : 'ahead') });
  }

  function takeOver() {
    followingDestination = false;
    mouse.cancel();
    lastMouseStatus = 'idle';
    marker.visible = false;
    mousePoint = null;
    guide.setMouseState('idle');
  }
  function stopMouse() {
    takeOver();
    car.stop();
  }

  const ray = new THREE.Raycaster(), screen = new THREE.Vector2(), hit = new THREE.Vector3();
  const ground = new THREE.Plane(new THREE.Vector3(0,1,0),-.075);
  function groundAt(event) {
    const rect = mount.getBoundingClientRect();
    screen.set((event.clientX-rect.left)/rect.width*2-1,1-(event.clientY-rect.top)/rect.height*2);
    ray.setFromCamera(screen,getCamera());
    ground.constant=-(car.walkingStoreyHeight ?? .075);
    return ray.ray.intersectPlane(ground,hit) ? [hit.x,hit.z] : null;
  }
  function miniAt(event) {
    const rect = radar.getBoundingClientRect();
    const x = (event.clientX-rect.left)*radar.width/rect.width;
    const y = (event.clientY-rect.top)*radar.height/rect.height;
    const point = miniPoint(x,y);
    // The symbol is over the building, its reachable entrance is on the road.
    const tolerance = gap(point, miniPoint(x+4.5,y));
    const site = stops.find(s => gap(point,[s.x,s.z]) < tolerance);
    return site ? parking(site) : point;
  }
  function clickRoad(event) {
    const pin = event.target.closest('.pin[data-stop-id]');
    const onMini = event.target === radar;
    if (!pin && !onMini && !mount.contains(event.target)) return;
    event.preventDefault();
    if (hunt.hasModal()) return;
    const point = pin ? parking(stops.find(s=>s.id === pin.dataset.stopId)) :
      onMini ? miniAt(event) : groundAt(event);
    if(moveTo(point) && onMini)radar.setAttribute('aria-pressed','false');
  }
  function moveTo(point, followTrip = false, label = '', jog = false) {
    walkLabel=followTrip ? destination?.[lang]?.name : label;
    // A seated visitor's hips are inside the solid cushion. Start a new
    // walking route from their unobstructed aisle, as keyboard movement does.
    if (point && car.isSeated && !car.standUp()) return false;
    const navigator = car.mode === 'walk' ? footpaths : roads;
    const path = point && navigator.plan(position(),point);
    if (!path) {
      stopMouse();
      guide.setMouseState('invalid');
      return false;
    }
    clearInput();
    startDriving();
    if (path.length < .55) {
      stopMouse();
      guide.setMouseState('arrived');
      return true;
    }
    mouse.setRoute(path.points,{jog});
    followingDestination = followTrip;
    mousePoint = point;
    marker.position.set(point[0],(car.walkingStoreyHeight ?? .075)+.055,point[1]);
    marker.visible = true;
    lastMouseStatus = mouse.status;
    guide.setMouseState(mouse.status,walkLabel);
    return true;
  }
  stage.addEventListener('contextmenu',clickRoad);

  function resetRoute() {
    stopMouse();
    clearDestination();
  }
  function openHash(hash) {
    if (hash === '#photo-hunt') { hunt.finishPrint(); hunt.open(); return; }
    if (hash === '#drive') {
      hunt.close();
      startDriving();
    } else if (hash.startsWith('#to-')) {
      const id = hash.slice(4);
      const stop = stops.find(s => s.id === id || s.workIds.includes(id)) ?? walks.find(s=>s.id===id);
      if (stop) {
        hunt.close();
        select(stop);
      }
    }
  }
  const ticket = createPocketTicket({stage, lang, activities:{openHash}});
  return {
    guideToStation(site,follow=false) {
      const road = roads.nearestRoad([site.x,site.z]);
      if (!road) return false;
      select({id:site.id,field:site.id,x:site.x,z:site.z,radius:site.radius,
        parkX:road[0],parkZ:road[1],[lang]:{name:site.title||site.label}});
      if(follow && car.mode==='walk') moveTo(goalFor(destination),true,'',follow==='jog');
      return true;
    },
    planFootpath:footpaths.plan,
    addPanelActions(stop,body) {
      guide.addPanelAction(stop,body);
      if (stop.id === 'home') hunt.addHomeShortcut(body);
    },
    walkTo:(point,label) => car.mode === 'walk' && !hunt.hasModal() && moveTo(point,false,label),
    get movingToPoint(){return mouse.active;},
    get routeVisible(){return Boolean(destination);},
    get followingRoute(){return mouse.active && followingDestination;},
    get trip() { return trip; },
    reachSite(id) { if (trip && trip.id===id) arrive(); },
    hideRouteArrow:arrow.hide,
    controls:dt => mouse.active ? mouse.update(dt) : {},
    update, takeOver, stopMouse, resetRoute,
    hasModal:hunt.hasModal,
    holdFrame:hunt.holdFrame,
    get awaitingFrame(){return hunt.awaitingFrame;},
    drawMap(ctx,xs,zs) {
      if (route && routeIndex < route.points.length-1) {
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(xs(car.root.position.x),zs(car.root.position.z));
        for (let i=routeIndex+1; i<route.points.length; i+=3) {
          const [x,z] = route.points[i];
          ctx.lineTo(xs(x),zs(z));
        }
        const end = route.points[route.points.length-1];
        ctx.lineTo(xs(end[0]),zs(end[1]));
        ctx.strokeStyle = '#a34528'; ctx.lineWidth = 2.15;
        ctx.setLineDash([4,2.5]); ctx.stroke(); ctx.restore();
      }
      if (destination) guide.drawTarget(ctx,xs(destination.x),zs(destination.z));
      if (mousePoint) guide.drawMouseTarget(ctx,xs(mousePoint[0]),zs(mousePoint[1]));
    },
    openHash, openHunt: hunt.open, closeHunt:hunt.close, startPrint:hunt.startPrint,
    get printSubject(){return hunt.printSubject;},
    dispose() {
      ticket.dispose();
      resetRoute();
      hunt.close();
      hunt.cancel();
      shortcut.hidden = true; picker.hidden = true;
      stage.removeEventListener('contextmenu',clickRoad);
      marker.removeFromParent();
      arrow.dispose();
      for (const ring of marker.children) { ring.geometry.dispose(); ring.material.dispose(); }
    },
  };
}
