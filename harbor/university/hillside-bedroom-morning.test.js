import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {addNeighborhood} from './neighborhood.js';
import {createCampusGround} from './ground.js';
import {canDriveOnLand} from './geography.js';
import {createCampusTraveler} from './mobility.js';
import {createFootNavigator} from './navigation.js';
import {getHomeStorey,hillsideLot} from './hillside-layout.js';
import {createEveningHome} from './evening-home.js';
import {createEveningState} from './evening-state.js';

function furnishHouse(t) {
  const noop=()=>{}, gradient=()=>({addColorStop:noop});
  const drawing=new Proxy({createLinearGradient:gradient,createRadialGradient:gradient,
    measureText:text=>({width:text.length*12})},{get:(ctx,key)=>ctx[key]??noop});
  const originalDocument=globalThis.document, originalWindow=globalThis.window;
  let room,evening;
  globalThis.window=new EventTarget();
  globalThis.document={body:{dataset:{base:'./'}},createElement:()=>({getContext:()=>drawing}),
    createElementNS:()=>new EventTarget()};
  t.after(()=>{
    try {room?.dispose();evening?.dispose();}
    finally {
      if(originalWindow===undefined) delete globalThis.window; else globalThis.window=originalWindow;
      if(originalDocument===undefined) delete globalThis.document; else globalThis.document=originalDocument;
    }
  });
  const scene=new Scene(),ground=createCampusGround();
  const world=buildLandmarks(scene,stops,[addNeighborhood],48,ground);
  const home=stops.find(stop=>stop.id==='home');
  const traveler=createCampusTraveler(scene,world.obstacles,canDriveOnLand,
    {parkX:home.x,parkZ:home.z+7},ground.heightAt);
  assert.ok(traveler.setMode('walk'));
  evening=createEveningState({});
  evening.set({door:true,homeLayout:'hillside'});
  const context={scene,world,stops,lang:'zh',traveler,activities:{walkTo:()=>true},
    evening,stage:{dataset:{cameraView:'first'}}};
  room=createEveningHome(context);
  const navigator=createFootNavigator({walkingSpine:()=>null},traveler.canWalkAt,{
    west:home.x+hillsideLot.west,east:home.x+hillsideLot.east,
    back:home.z+hillsideLot.back,front:home.z+hillsideLot.front,
  });
  function update() {
    const {x,z}=traveler.root.position;
    room.update(0,1/30,{active:true,mode:'walk',x,z,reduced:true});
  }
  function visit(id) {
    assert.ok(room.visitHillsideRoom(id),id+' must support its public room link');
    update();
  }
  function station(id='hillside-bed') {
    const spot=room.interactions().find(spot=>spot.id===id);
    assert.ok(spot,'expected interaction '+id);
    return spot;
  }
  function act(choice) {
    const bed=station();
    const target=choice?bed.choices.find(item=>item.id===choice):bed;
    assert.ok(target,choice+' should be available now');
    target.act();
    update();
  }
  function walkTo(spot) {
    const {x,z}=traveler.root.position;
    const route=navigator.plan([x,z],[spot.x,spot.z]);
    assert.ok(route,'there must be a walking route to '+spot.id);
    for(const [px,pz] of route.points) {
      assert.ok(traveler.canWalkAt(px,pz),'route crosses solid geometry at '+[px,pz]);
      traveler.root.position.x=px;traveler.root.position.z=pz;
      update();
    }
  }
  function restore(point) {
    // The field saves the avatar's world coordinates after a station action.
    // Exercise the same incoming checkpoint with a newly mounted home.
    evening.set({checkpoint:point,homeFloor:'upper'});
    room.dispose();
    room=createEveningHome(context);
    const saved=evening.get();
    assert.ok(room.restoreHomeCheckpoint(saved.checkpoint,saved.homeFloor));
    update();
  }
  const bedMarkerVisible=()=>room.homePinVisible(traveler.root.position,station());
  return {scene,traveler,visit,station,act,walkTo,restore,update,bedMarkerVisible};
}

test('sleep in the upstairs bed, wake up to dawn and optionally open the actual bedroom curtains',t=>{
  const {scene,traveler,visit,station,act,walkTo,restore,update,bedMarkerVisible}=furnishHouse(t);
  const phase=()=>scene.userData.hillsideMorningPhase;
  function curtains() {
    const controls=scene.getObjectByName('Hillside · private floor furnishings').userData;
    const open=controls.bedroomCurtainsOpen();
    assert.equal(controls.bedroomCurtainAperture(),open?1:0,
      'the fabric reaches the chosen position with reduced motion');
    return open;
  }
  const position=()=>[traveler.root.position.x,traveler.root.position.z];
  const expectClearBedside=beside=>{
    assert.equal(getHomeStorey(scene),'upper');
    assert.equal(traveler.isSeated,false);
    assert.ok(Math.hypot(position()[0]-beside[0],position()[1]-beside[1])<.04);
    assert.ok(traveler.canWalkAt(...position(),.10),'the mattress exit leaves room for the walking avatar');
  };

  visit('hillside-bed');
  const beside=position();
  expectClearBedside(beside);
  assert.ok(curtains(),'the daylight arrival starts with the windows uncovered');
  const lift=station('home-lift');
  walkTo(lift);
  walkTo(station());
  act();
  assert.ok(traveler.isLyingDown,'the upstairs bed supports the full sleeping pose');
  assert.equal(bedMarkerVisible(),false,'the bedside marker clears the view from the pillow');
  assert.equal(phase(),'night');
  assert.equal(traveler.canWalkAt(...position()),false,'the resting body lies over the solid bed');
  assert.equal(curtains(),false);
  const mattressSave=[...position(),traveler.root.rotation.y];

  act();
  assert.ok(traveler.isLyingDown,'the person wakes before standing');
  assert.equal(phase(),'dawn');
  assert.equal(curtains(),false,'waking does not automatically open the curtains');
  act('house-bed-curtains');
  assert.ok(curtains());
  assert.equal(bedMarkerVisible(),false,'the open window stays free of location labels');
  assert.equal(phase(),'dawn');
  act();
  expectClearBedside(beside);
  assert.ok(bedMarkerVisible(),'nearby labels return after standing');
  assert.equal(phase(),'dawn');
  const bedroomWindow=station('hillside-bedroom-window');
  walkTo(bedroomWindow);
  station(bedroomWindow.id).act();
  update();
  assert.equal(curtains(),false,'the same curtains can be operated on foot at the window');
  assert.equal(phase(),'dawn');
  walkTo(lift);
  assert.ok(!phase(),'walking out of the suite restores the campus clock');
  assert.ok(curtains(),'leaving through the doorway resets the room for its next visitor');

  const standingSave=[...position(),.43];
  restore(standingSave);
  assert.deepEqual([...position(),traveler.root.rotation.y],standingSave,'ordinary upstairs saves resume unchanged');
  restore(mattressSave);
  expectClearBedside(beside);
  assert.ok(!phase(),'restoring a mattress checkpoint starts a fresh, safe room visit');
  assert.ok(curtains());
  act();
  act('house-bed-rise');
  expectClearBedside(beside);
  assert.ok(!phase(),'getting up early cancels nighttime');

  act();
  act();
  act();
  assert.equal(phase(),'dawn','getting up does not require the optional curtain action');
  assert.equal(curtains(),false);
  walkTo(station(bedroomWindow.id));
  station(bedroomWindow.id).act();
  update();
  assert.ok(curtains(),'the visitor can get up first and open the curtains from the window');
  assert.equal(phase(),'dawn');
  walkTo(lift);
  assert.ok(curtains(),'leaving the bedroom resets its curtains for the next visit');
  visit('hillside-bed');
  act();
  visit('hillside-cinema');
  assert.equal(getHomeStorey(scene),'lower');
  assert.equal(traveler.isSeated,false);
  assert.ok(!phase(),'a direct link away from the bed releases its clock');
  visit('hillside-daybed');
  station('hillside-daybed').act();
  assert.ok(traveler.isReclining);
  assert.equal(traveler.isLyingDown,false,'the pool headrest keeps its distinct reclined pose');
  station('hillside-daybed').choices.find(item=>item.id==='house-blue-hour').act();
  assert.equal(scene.userData.hillsideBlueHour,true);
  assert.ok(!phase(),'the pool controls its own blue hour');
});
