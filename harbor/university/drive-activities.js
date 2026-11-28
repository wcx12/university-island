import * as THREE from 'three';
import { createFootNavigator, createRoadNavigator, locateOnRoute } from './navigation.js';
import { createMouseDriver } from './mouse-driver.js';
import { createGuidanceUI } from './guidance.js';
import { createPhotoHunt } from './photo-hunt.js';

export function createDriveActivities({
  stage, mount, lang, stops, geography, car, world, scene, camera, renderer,
  radar, miniPoint, startDriving, clearInput,
}) {
  const roads = createRoadNavigator(geography, world.obstacles);
  const footpaths = createFootNavigator(roads,car.canWalkAt);
  const mouse = createMouseDriver(car, world.obstacles);
  const position = () => [car.root.position.x, car.root.position.z];
  const parking = stop => [stop.parkX, stop.parkZ];
  const gap = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  let destination = null, route = null, mousePoint = null;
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
  const guide = createGuidanceUI({ stage, lang, onSelect:select,
    onCancel:clearDestination, onMouseCancel:stopMouse });
  const hunt = createPhotoHunt({ stage, lang, stops,
    startDriving() { clearDestination(); startDriving(); },
    getPosition:() => car.root.position,
    captureView() { renderer.render(scene,camera); return renderer.domElement; },
    clearInput() { clearInput(); stopMouse(); },
  });
  const shortcut = document.querySelector('#photo-shortcut');
  shortcut.hidden = false;
  shortcut.onclick = () => hunt.open();
  const picker = stage.querySelector('#island-destination');
  picker.hidden = false;
  picker.onchange = () => {
    const stop = stops.find(s => s.id === picker.value);
    picker.value = '';
    if (stop) select(stop);
  };

  function clearDestination() {
    destination = route = null;
    guide.setDestination(null);
  }

  function select(stop) {
    stopMouse();
    destination = stop;
    route = roads.plan(position(),parking(stop));
    routeIndex = 0;
    nextPlan = 1;
    lastUpdate = 1;
    guide.setDestination(stop);
    startDriving();
  }

  function update(dt) {
    if (lastMode !== car.mode) {
      lastMode = car.mode;
      if (mouse.active && mousePoint) moveTo(mousePoint);
    }
    if (lastMouseStatus !== mouse.status) {
      lastMouseStatus = mouse.status;
      guide.setMouseState(mouse.status);
      if (!mouse.active) {
        marker.visible = false;
        mousePoint = null;
      }
    }
    if (!destination) return;
    nextPlan -= dt;
    lastUpdate += dt;
    if (lastUpdate < .15) return;
    lastUpdate = 0;
    const here = position(), goal = parking(destination);
    if (gap(here,goal) < 4.4) {
      routeIndex = route ? route.points.length-1 : 0;
      guide.update({ remaining:0, arrived:true });
      return;
    }
    let progress = route && locateOnRoute(route,here);
    if ((!progress || progress.offset > 5) && nextPlan <= 0) {
      route = roads.plan(here,goal);
      progress = route && locateOnRoute(route,here);
      nextPlan = 1.2;
    }
    if (!progress || progress.offset > 5) {
      guide.update({ offRoute:true });
      return;
    }
    routeIndex = progress.index;
    const fork = route.turns.find(j => j.at >= progress.along-1 && j.at <= progress.along+14);
    let turn = fork?.direction;
    const ahead = route.points[Math.min(progress.index+4,route.points.length-1)];
    const dx = ahead[0]-here[0], dz = ahead[1]-here[1];
    const heading = car.root.rotation.y;
    if (!turn && Math.abs(car.speed) > 1 && progress.remaining > 8 &&
        (dx*Math.cos(heading)-dz*Math.sin(heading))*Math.sign(car.speed) < -.60*Math.hypot(dx,dz)) {
      turn = 'back';
    }
    guide.update({ remaining:progress.remaining, turn });
  }

  function takeOver() {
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
    ray.setFromCamera(screen,camera);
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
    moveTo(point);
  }
  function moveTo(point) {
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
    mouse.setRoute(path.points);
    mousePoint = point;
    marker.position.set(point[0],.13,point[1]);
    marker.visible = true;
    lastMouseStatus = mouse.status;
    guide.setMouseState(mouse.status);
    return true;
  }
  stage.addEventListener('contextmenu',clickRoad);

  function reset() {
    stopMouse();
    clearDestination();
    hunt.cancel();
  }
  function openHash(hash) {
    if (hash === '#photo-hunt') { hunt.open(); return; }
    if (hash === '#drive') {
      if (hunt.hasModal()) hunt.cancel();
      startDriving();
    } else if (hash.startsWith('#to-')) {
      const id = hash.slice(4);
      const stop = stops.find(s => s.id === id || s.workIds.includes(id));
      if (stop) {
        if (hunt.hasModal()) hunt.cancel();
        select(stop);
      }
    }
  }
  return {
    addPanelActions(stop,body) {
      guide.addPanelAction(stop,body);
      if (stop.id === 'home') hunt.addHomeShortcut(body);
    },
    walkTo:point => car.mode === 'walk' && !hunt.hasModal() && moveTo(point),
    controls:dt => mouse.active ? mouse.update(dt) : {},
    update, takeOver, stopMouse, reset,
    hasModal:hunt.hasModal,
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
    openHash, openHunt: hunt.open,
    dispose() {
      reset();
      shortcut.hidden = true; picker.hidden = true;
      stage.removeEventListener('contextmenu',clickRoad);
      marker.removeFromParent();
      for (const ring of marker.children) { ring.geometry.dispose(); ring.material.dispose(); }
    },
  };
}
