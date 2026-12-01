import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {addNeighborhood} from './neighborhood.js';
import {createCampusGround} from './ground.js';
import {createCampusTraveler} from './mobility.js';
import {createEveningHome} from './evening-home.js';
import {createEveningState} from './evening-state.js';

test('walk through the actual door, sit, keep the annotated page and pack it on a return visit',t=>{
  // Only canvas painting is stubbed. The room, thresholds, visitor and chair
  // are the production geometry and collision map.
  const original=globalThis.document;
  const brush=new Proxy({createRadialGradient:()=>({addColorStop(){}})},{
    get:(target,key)=>target[key]??(()=>{}),
  });
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if(original)globalThis.document=original;else delete globalThis.document;});
  const scene=new Scene(), ground=createCampusGround();
  const {obstacles}=buildLandmarks(scene,stops,[addNeighborhood],48,ground);
  const home=stops.find(s=>s.id==='home');
  const state=createEveningState({});
  state.start();state.set({draft:'annotated',draftPath:'DCBA'});
  const traveler=createCampusTraveler(scene,obstacles,()=>true,{parkX:home.x,parkZ:home.z+7},ground.heightAt);
  assert.ok(traveler.setMode('walk'));
  const doorX=home.x-2.42,doorZ=home.z+1.12;
  const activities={walkTo:()=>true};
  const ctx={scene,world:{obstacles},stops,lang:'zh',traveler,activities,evening:state};
  let room=createEveningHome(ctx);
  function stand(x,z) {
    traveler.reset(x,z);
    room.update(0,1/30,{active:true,mode:'walk',x,z,reduced:true});
  }
  function site(id) {return room.interactions().find(s=>s.id===id);}
  stand(doorX,home.z+2.13);
  assert.equal(traveler.canWalkAt(doorX,doorZ),false);
  const cover=scene.getObjectByName('Home · exterior cutaway');
  assert.ok(cover.visible);
  site('home-evening-door').act();
  assert.equal(traveler.canWalkAt(doorX,doorZ),true);
  assert.equal(traveler.canDriveAt(doorX,doorZ,Math.PI/2),false);
  stand(home.x-2.53,home.z-.99);
  assert.equal(cover.visible,false);
  let desk=()=>site('home-evening-desk');
  desk().act(); desk().act();
  assert.ok(state.get().lamp && traveler.isSeated);
  assert.equal(site('home-evening-case'),undefined);
  desk().choices.find(c=>c.id==='stash-annotated').act();
  assert.equal(state.get().deskItem,'annotated');
  assert.equal(state.get().deskPath,'DCBA');
  assert.deepEqual(state.get().shelf,['annotated']);
  assert.equal(state.get().active,false);
  desk().act();
  assert.equal(traveler.isSeated,false);
  room.dispose();
  room=createEveningHome(ctx);
  stand(home.x-2.71,home.z-2.25);
  const suitcase=()=>site('home-evening-case');
  suitcase().act();
  assert.deepEqual(suitcase().choices.map(option=>option.id),['pack-annotated','pack-key']);
  suitcase().choices[0].act();
  assert.equal(state.get().packed,'annotated');
  room.dispose();state.dispose();
});
