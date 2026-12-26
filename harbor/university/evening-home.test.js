import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3, OrthographicCamera, PerspectiveCamera, Raycaster, Scene, Vector3} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {profileEditions, stops} from './content.js';
import {addNeighborhood} from './neighborhood.js';
import {canDriveOnLand} from './geography.js';
import {createCampusGround} from './ground.js';
import {createCampusTraveler} from './mobility.js';
import {createEveningHome} from './evening-home.js';
import {createEveningState} from './evening-state.js';
import {createFootNavigator} from './navigation.js';
import {getHomeStorey, hillsideHome, hillsideLot} from './hillside-layout.js';
import {createWorldKeepsakes, keepsakeObstacles} from './world-keepsakes.js';

function installCanvas() {
  const gradient = () => ({addColorStop() {}});
  const noop = () => {};
  const context = new Proxy({
    createRadialGradient:gradient, createLinearGradient:gradient,
    measureText:text => ({width:text.length*12}),
  }, {get:(target, key) => target[key] ?? noop});
  const canvas = () => ({getContext:() => context});
  const image = () => ({addEventListener:noop, removeEventListener:noop});
  const restore=[];
  for (const [name, value] of Object.entries({
    document:{body:{dataset:{base:'./'}}, createElement:canvas, createElementNS:image},
    window:{addEventListener:noop, removeEventListener:noop},
  })) {
    const original = globalThis[name];
    globalThis[name] = value;
    restore.push(() => {
      if (original === undefined) delete globalThis[name];
      else globalThis[name] = original;
    });
  }
  return () => restore.forEach(revert => revert());
}

function assertChairFits(traveler, home) {
  const rig = traveler.root.getObjectByName('Campus traveller / walk');
  rig.updateWorldMatrix(true,true);
  const jacket = rig.getObjectByName('Varsity jacket');
  const hem = jacket.children.filter(mesh=>mesh.userData.seatedHem);
  assert.ok(hem.length && hem.every(mesh=>mesh.morphTargetInfluences[0]===1),'jacket hem follows raised thighs');
  assert.ok(new Box3().setFromObject(jacket,true).min.x > home.x+hillsideHome.chair.x-.51, 'jacket clears the chair back');
  const hips = new Box3().setFromObject(rig.children[0].children[0],true);
  assert.ok(Math.abs(hips.min.y-.73)<.002, 'the seated rig rests on the seat cushion');
  const desk = new Box3(new Vector3(home.x-4.51,1.020,home.z-3.12),
    new Vector3(home.x-3.54,1.083,home.z-.48));
  assert.ok(traveler.getEyePosition(new Vector3()).x < desk.min.x);
  const vertex = new Vector3();
  rig.traverse(part => {
    if (!part.isMesh || !part.visible) return;
    for (let i=0; i<part.geometry.attributes.position.count; i++) {
      part.getVertexPosition(i,vertex).applyMatrix4(part.matrixWorld);
      assert.ok(!desk.containsPoint(vertex), 'the desktop stays clear of the seated body');
    }
  });
}

function assertArrivalSightlines(scene,home,view) {
  const at=(x,y,z)=>new Vector3(home.x+x,y,home.z+z);
  const camera=new PerspectiveCamera();
  camera.position.copy(at(1.22,1.80,-3.39));
  camera.updateMatrixWorld();
  const opaque=[];
  const envelope=scene.getObjectByName('Hillside · main shell').parent;
  const furniture=scene.getObjectByName('Hillside · social').parent;
  for(const root of [envelope,furniture]) {
    root.updateWorldMatrix(true,true);
    const activeLods=[];
    root.traverse(node=>{
      if(!node.isLOD) return;
      for(const group of node.children) activeLods.push([group,group.visible]);
      node.update(camera);
    });
    root.traverseVisible(node=>{if(node.isMesh && !node.material.transparent) opaque.push(node);});
    for(const [group,visible] of activeLods) group.visible=visible;
  }
  function firstHit(from,to,stopShort=0) {
    const delta=to.clone().sub(from);
    const ray=new Raycaster(from,delta.clone().normalize(),.03,delta.length()-stopShort);
    return ray.intersectObjects(opaque,false)[0];
  }
  const canopy=firstHit(at(-5.8,1.55,4.25),at(-5.8,6,4.25));
  assert.ok(canopy && canopy.point.y>3 && canopy.point.y<5,'the car arrives under the entrance canopy');
  const cameraPosition=new Vector3(view.x,view.y,view.z).add(view.cameraOffset);
  const towardsCamera=view.cameraOffset.clone().normalize();
  for(const [x,z] of [[-5.8,2.77],[-4.1,2.45],[-2.42,2.13]]) {
    for(const y of [.36,2.15]) {
      const bodyPoint=at(x,y,z);
      const distance=cameraPosition.clone().sub(bodyPoint).dot(towardsCamera);
      const from=bodyPoint.clone().addScaledVector(towardsCamera,distance);
      assert.equal(firstHit(from,bodyPoint,.04),undefined,'the entrance camera sees the walker under the canopy');
    }
  }
  assert.equal(firstHit(camera.position,at(4.4,5.3,-7.35),1.5),undefined,'the gallery opens a sightline to the tree crown');
  assert.equal(firstHit(at(3.65,1.8,-5.25),at(3.65,11,-5.25)),undefined,'the tree court stays open through both storeys');
  const atriumCeiling=firstHit(at(-.72,1.8,-2.20),at(-.72,10,-2.20));
  assert.ok(atriumCeiling && atriumCeiling.point.y>7.30,'the entrance hall rises to the roof through the upper floor');
}

test('walk through the furnished Hillside house, use the lift and return to a saved university evening', t => {
  const restoreCanvas=installCanvas();
  let room,archive,state;
  t.after(() => {
    try {room?.dispose(); archive?.dispose(); state?.dispose();}
    finally {restoreCanvas();}
  });
  const scene = new Scene(), ground = createCampusGround();
  const world = buildLandmarks(scene,stops,[addNeighborhood],48,ground);
  world.obstacles.push(...keepsakeObstacles(stops));
  const home = stops.find(s => s.id==='home');
  const local = (x,z) => [home.x+x,home.z+z];
  const traveler = createCampusTraveler(scene,world.obstacles,canDriveOnLand,
    {parkX:home.x,parkZ:home.z+7},ground.heightAt);
  const dropOff=local(-5.8,4.25);
  assert.ok(traveler.canDriveAt(...local(0,6),0));
  for(const yaw of [0,Math.PI]) for(let x=-12;x<5.5;x+=.25) {
    assert.ok(traveler.canDriveAt(...local(x,4.25),yaw),'the covered turnout admits the car in both directions');
  }
  for(const [x,z] of [[-9.24,2.21],[1.26,1.65],[2.86,-4.67],[-8.78,1.74]]) {
    assert.equal(traveler.canWalkAt(...local(x,z)),false,'the rain canopy, garden and tree-court supports are solid');
  }
  traveler.reset(...dropOff,0);
  assert.ok(traveler.setMode('walk'));
  state = createEveningState({});
  state.start();
  const oldChair = [-99-2.52,43-1.65,.33];
  state.set({draft:'annotated',draftPath:'DCBA',checkpoint:oldChair});
  const stage = {dataset:{cameraView:'third'}};
  const mapCamera=new OrthographicCamera(-130,130,95,-95,.1,700);
  mapCamera.position.set(home.x+30,100,home.z+50);mapCamera.lookAt(home.x,0,home.z-12);
  mapCamera.updateMatrixWorld();
  let requestedWalk;
  const ctx = {scene,world,stops,lang:'zh',traveler,activities:{walkTo(point){requestedWalk=point;return true;}},evening:state,stage,getCamera:()=>mapCamera};
  room = createEveningHome(ctx);
  const overview={active:false,mode:'car',x:0,z:0,reduced:true};
  room.update(0,1/60,overview);
  assert.equal(scene.getObjectByName('Hillside · social').visible,false,'distant overview culls small furniture');
  assert.equal(scene.getObjectByName('Hillside · roof').visible,true,'distant overview keeps the exterior');
  mapCamera.zoom=5;mapCamera.updateProjectionMatrix();
  room.update(0,1/60,overview);
  assert.equal(scene.getObjectByName('Hillside · social').visible,true,'map zoom over the estate restores the rooms');
  archive = createWorldKeepsakes(ctx);
  const navigator = createFootNavigator({walkingSpine:() => null},traveler.canWalkAt,{
    west:home.x+hillsideLot.west,east:home.x+hillsideLot.east,
    back:home.z+hillsideLot.back,front:home.z+hillsideLot.front,
  });
  const migrated = state.get().checkpoint;
  assert.deepEqual(migrated,[...local(-2.42,2.13),.33],
    'an old in-house checkpoint resumes at the relocated locked door with the saved facing direction');
  assert.equal(state.get().homeLayout,'hillside');

  function spot(id) {
    return [...room.interactions(),...archive.interactions()].find(s => s.id===id);
  }
  function arrive(x,z) {
    // reset() means a new street spawn. Follow the computed walking route on
    // the active floor instead, retaining its elevation and camera state.
    traveler.root.position.x=x;
    traveler.root.position.z=z;
    const player={active:true,mode:'walk',x,z,reduced:true};
    room.update(0,1/30,player);
    archive.update(0,1/30,player);
  }
  function walk(from,to,label) {
    const route=navigator.plan(from,to);
    assert.ok(route, label+' must have a continuous route between '+JSON.stringify(from)+' and '+JSON.stringify(to));
    for (const p of route.points) {
      assert.ok(traveler.canWalkAt(...p),label+' crosses solid geometry at '+JSON.stringify(p));
    }
    arrive(...to);
  }
  function go(id) {
    const site=spot(id);
    assert.ok(site,id+' must be available on this floor');
    const {x,z}=traveler.root.position;
    walk([x,z],[site.x,site.z],id);
    return spot(id);
  }
  function choose(id,choice) {
    const option=spot(id)?.choices?.find(c => c.id===choice);
    assert.ok(option,choice+' must be available at '+id);
    return option.act();
  }
  function takeLift(destination) {
    go('home-lift');
    choose('home-lift','home-level-'+destination);
    const {x,z}=traveler.root.position;
    arrive(x,z);
    assert.equal(getHomeStorey(scene),destination);
    assert.equal(state.get().homeFloor,destination);
  }

  const entry=local(-2.42,2.13), threshold=local(-2.42,1.12);
  const dismount=traveler.root.position;
  walk([dismount.x,dismount.z],entry,'covered drop-off to the locked front door');
  assert.equal(traveler.canWalkAt(...threshold),false);
  const roof=scene.getObjectByName('Hillside · roof'), fixed=scene.getObjectByName('Hillside · ground fixed');
  assert.ok(roof.visible && fixed.visible);
  spot('home-evening-door').act();
  assert.equal(traveler.canWalkAt(...threshold),false,'the leaf still occupies the doorway while it opens');
  const door=scene.getObjectByName('Opening front door');
  room.update(0,.045,{active:true,mode:'walk',x:entry[0],z:entry[1],reduced:false});
  assert.ok(door.rotation.y>0 && door.rotation.y<hillsideHome.openAngle);
  function leafAt(distance) {
    return local(hillsideHome.hinge+distance*Math.cos(door.rotation.y),
      hillsideHome.hingeZ-distance*Math.sin(door.rotation.y));
  }
  assert.equal(traveler.canWalkAt(...leafAt(.94)),false,'the moving leaf remains solid');
  arrive(...entry);
  assert.equal(traveler.canWalkAt(...threshold),true);
  assert.equal(traveler.canDriveAt(...threshold,Math.PI/2),false);
  assert.equal(traveler.canWalkAt(...leafAt(1.34)),false,'the folded leaf stays solid');
  assert.equal(roof.visible,true,'unlocking from the street keeps the facade and canopy around the open door');
  arrive(...local(-2.42,1.30));
  choose('home-evening-door','close-front-door');
  assert.ok(state.get().door,'the door cannot close on the visitor in its sweep');

  const writing=local(hillsideHome.deskApproach.x,hillsideHome.deskApproach.z);
  spot('home-evening-door').act();
  assert.deepEqual(requestedWalk,writing,'bringing a sketch home leads to the familiar writing desk');
  state.set({draft:'none'});
  spot('home-evening-door').act();
  const treeGallery=local(1.22,-3.39);
  assert.deepEqual(requestedWalk,treeGallery,'returning without keepsakes leads to the gallery overlooking the tree');
  walk(entry,treeGallery,'the main door opens onto the tree gallery');
  state.set({draft:'annotated'});
  walk(treeGallery,writing,'gallery to the office chair');
  assert.ok(traveler.canWalkAt(...migrated.slice(0,2)),'a migrated checkpoint is on open floor');
  for (const [x,z] of [[hillsideHome.chair.x,hillsideHome.chair.z],[-4.04,-1.8],[-5.18,-3.4]]) {
    assert.equal(traveler.canWalkAt(...local(x,z)),false,'office furniture blocks walking');
  }
  assert.equal(roof.visible,false);
  stage.dataset.cameraView='first';
  arrive(...writing);
  assert.equal(roof.visible,true,'the first-person visitor looks up to an enclosed house');
  assertArrivalSightlines(scene,home,spot('home-evening-door').view);
  stage.dataset.cameraView='third';
  arrive(...writing);
  assert.equal(spot('home-evening-desk').choices.some(c=>c.id==='desk-postcard'),false);
  spot('home-evening-desk').act();
  assert.equal(spot('home-evening-desk').choices.find(c=>c.id==='desk-postcard').postAction,true);
  spot('home-evening-desk').act();
  assert.ok(state.get().lamp && traveler.isSeated);
  assertChairFits(traveler,home);
  assert.equal(spot('home-evening-case'),undefined);
  choose('home-evening-desk','stash-annotated');
  assert.equal(state.get().deskItem,'annotated');
  assert.equal(state.get().deskPath,'DCBA');
  assert.deepEqual(state.get().shelf,['annotated']);
  assert.equal(state.get().active,false);
  spot('home-evening-desk').act();
  assert.equal(traveler.isSeated,false);

  go('home-desk').act();
  for(const edition of profileEditions) choose('home-desk','home-'+edition.date);
  choose('home-desk','home-postcard');
  assert.match(spot('home-desk').hint,/0\s*\/\s*2/);
  choose('home-desk','home-to-lamp');
  assert.deepEqual(requestedWalk,writing);
  for(const [id,action] of [
    ['hillside-living','house-hearth'],['hillside-dining','house-pendants'],
    ['hillside-kitchen','house-kitchen'],['hillside-firepit','house-firepit'],
  ]) {
    const before=go(id).choices.find(c => c.id===action).label;
    choose(id,action);
    assert.notEqual(spot(id).choices.find(c => c.id===action).label,before);
  }
  go('hillside-sundeck');

  for (const [id,reclined] of [['hillside-sofa',false],['hillside-daybed',true]]) {
    const front=go(id);
    assert.ok(traveler.canWalkAt(front.x,front.z,.14),'furniture has a walkable approach: '+id);
    assert.equal(room.visitHillsideRoom(id),true,'explicit walk-in link opens the furniture');
    assert.ok(Math.hypot(traveler.root.position.x-front.x,traveler.root.position.z-front.z)<.001);
    spot(id).act();
    assert.equal(traveler.isSeated,true,id);
    assert.equal(traveler.isReclining,reclined);
    assert.equal(spot(id).label,'起身','the occupied seat keeps its controls within reach');
    // The old street-facing camera put the archive wall in front of the sofa.
    // Follow the third-person ray to the guest's torso in the real cutaway.
    const torso=traveler.root.position.clone().add(new Vector3(0,reclined?.78:1.35,0));
    const offset=spot(id).view.cameraOffset.clone().normalize();
    const observer=new Raycaster(torso.clone().addScaledVector(offset,25),offset.negate(),.01,24.6);
    const opaque=[];
    scene.updateMatrixWorld(true);
    for(const group of scene.children) if(group!==traveler.root) group.traverseVisible(node=>{
      if(node.isMesh && node.material.visible && !node.material.transparent) opaque.push(node);
    });
    const hit=observer.intersectObjects(opaque,false)[0];
    assert.ok(!hit,id+' photographer sight line is blocked by '+hit?.object.name);
    const atSeat=[traveler.root.position.x,traveler.root.position.z,traveler.root.rotation.y];
    assert.equal(traveler.canWalkAt(...atSeat.slice(0,2)),false,'the sofa or daybed stays solid to walking');
    assert.ok(spot(id).choices.some(c=>c.id===(reclined?'house-blue-hour':'house-stereo')));
    spot(id).act();
    assert.equal(traveler.isSeated,false);
    assert.ok(traveler.canWalkAt(traveler.root.position.x,traveler.root.position.z,.14));
    assert.equal(room.restoreHomeCheckpoint(atSeat,'main'),true);
    assert.ok(Math.hypot(traveler.root.position.x-front.x,traveler.root.position.z-front.z)<.001,
      'resuming after saving on the cushion starts at its clear aisle');
  }

  takeLift('upper');
  assert.ok(Math.abs(traveler.root.position.y-4.38)<.002,'upper-level feet rest on the raised slab');
  const upperLanding=traveler.root.position;
  assert.equal(navigator.plan([upperLanding.x,upperLanding.z],local(-.72,-2.20)),null,
    'right-click walking on the upper floor cannot lead into the open atrium');
  assert.equal(traveler.setMode('bike'),false);
  {
    const {x,z}=traveler.root.position;
    room.update(0,1/30,{active:false,mode:'walk',x,z,reduced:true});
    assert.ok(roof.visible,'the overview shows the exterior');
    arrive(x,z);
    assert.equal(getHomeStorey(scene),'upper','closing the overview returns to the same floor');
    assert.ok(Math.abs(traveler.root.position.y-4.38)<.002);
  }
  assert.equal(spot('home-desk'),undefined);
  assert.equal(spot('hillside-cinema'),undefined);
  assert.equal(traveler.canWalkAt(...local(-12.25,-9.35)),false,'the master bed is solid');
  const bedside=spot('hillside-primary-suite');
  assert.ok(room.homePinVisible({x:bedside.x+.5,z:bedside.z},bedside),'a visitor can see the nearby bedside marker');
  assert.equal(room.homePinVisible(bedside,spot('hillside-bath')),false,'the headboard wall hides the bathroom marker');
  assert.equal(room.homePinVisible(bedside,spot('hillside-dressing')),false,'the adjoining wardrobe does not show through the suite wall');
  for(const id of ['hillside-primary-suite','hillside-bath','hillside-dressing','hillside-guest']) {
    go(id).act();
    assert.ok(spot(id).view.y>hillsideHome.upperRise,'the inspector camera targets the elevated room');
  }
  const upperSave=[traveler.root.position.x,traveler.root.position.z,1.12];
  room.dispose();
  room=createEveningHome(ctx);
  assert.ok(room.restoreHomeCheckpoint(upperSave,'upper'));
  assert.equal(getHomeStorey(scene),'upper');
  assert.deepEqual([traveler.root.position.x,traveler.root.position.z,traveler.root.rotation.y],upperSave);
  assert.ok(Math.abs(traveler.root.position.y-4.38)<.002,'resuming upstairs restores physical elevation');

  takeLift('lower');
  assert.ok(Math.abs(traveler.root.position.y-.18)<.002,'the basement cutaway has a stable floor');
  assert.equal(fixed.visible,false,'the main-floor slab clears the basement view');
  assert.equal(spot('hillside-primary-suite'),undefined);
  assert.equal(spot('home-evening-desk'),undefined);
  assert.equal(traveler.canWalkAt(...local(-.65,-18.5)),false,'the cinema seats are solid');
  for(const id of ['hillside-garage','hillside-wine','hillside-cinema','hillside-wellness']) go(id);

  takeLift('main');
  assert.ok(fixed.visible);
  assert.equal(spot('hillside-wellness'),undefined);
  const saved=state.get().checkpoint;
  room.dispose();
  room=createEveningHome(ctx);
  assert.deepEqual(state.get().checkpoint,saved,'remounting does not relocate a migrated checkpoint again');
  arrive(...local(hillsideHome.lift.x,hillsideHome.lift.z));
  go('home-evening-case').act();
  assert.deepEqual(spot('home-evening-case').choices.map(c => c.id),['pack-annotated','pack-key']);
  choose('home-evening-case','pack-annotated');
  assert.equal(state.get().packed,'annotated');
  const {x,z}=traveler.root.position;
  walk([x,z],entry,'graduation case back to the campus street');

  assert.ok(room.visitHillsideRoom('hillside-cinema'));
  assert.equal(getHomeStorey(scene),'lower','the public room link selects its own floor');
  const cinema=spot('hillside-cinema');
  assert.deepEqual([traveler.root.position.x,traveler.root.position.z],[cinema.x,cinema.z]);
  assert.ok(cinema.choices.some(c => c.id==='house-projector'));
});
