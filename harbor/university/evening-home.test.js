import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Scene,Vector3} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {addNeighborhood} from './neighborhood.js';
import {createCampusGround} from './ground.js';
import {createCampusTraveler} from './mobility.js';
import {createEveningHome} from './evening-home.js';
import {createEveningState} from './evening-state.js';
import {createFootNavigator} from './navigation.js';
import {palaceRoom} from './palace-layout.js';

test('walk through the actual door, sit, keep the annotated page and pack it on a return visit',t=>{
  // Only canvas painting is stubbed. The room, thresholds, visitor and chair
  // are the production geometry and collision map.
  const original=globalThis.document;
  const gradient=()=>({addColorStop(){}});
  const brush=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},{
    get:(target,key)=>target[key]??(()=>{}),
  });
  globalThis.document={body:{dataset:{base:'./'}},createElement:()=>({getContext:()=>brush}),
    createElementNS:()=>({addEventListener(){},removeEventListener(){}})};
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
  const stage={dataset:{cameraView:'third'}};
  const ctx={scene,world:{obstacles},stops,lang:'zh',traveler,activities,evening:state,stage};
  const chairX=home.x+palaceRoom.chair.x,chairZ=home.z+palaceRoom.chair.z;
  state.set({checkpoint:[chairX,chairZ,.33]});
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
  assert.equal(traveler.canWalkAt(doorX,doorZ),false,'the opening leaf still blocks the threshold until it moves');
  const door=scene.getObjectByName('Opening front door');
  const position={active:true,mode:'walk',x:doorX,z:home.z+2.13,reduced:false};
  room.update(0,.045,position);
  assert.ok(door.rotation.y>0 && door.rotation.y<Math.PI/2);
  assert.equal(traveler.canWalkAt(home.x+palaceRoom.hinge+.94*Math.cos(door.rotation.y),
    home.z+palaceRoom.hingeZ-.94*Math.sin(door.rotation.y)),false,'the angled leaf remains solid');
  room.update(0,1/60,{...position,reduced:true});
  assert.equal(traveler.canWalkAt(doorX,doorZ),true);
  assert.equal(traveler.canDriveAt(doorX,doorZ,Math.PI/2),false);
  assert.equal(traveler.canWalkAt(home.x+palaceRoom.hinge+1.34*Math.cos(door.rotation.y),
    home.z+palaceRoom.hingeZ-1.34*Math.sin(door.rotation.y)),false,'the fully open leaf is solid too');
  assert.equal(cover.visible,false,'cut away the roof before the approaching player is underneath it');
  stand(doorX,home.z+1.30);
  site('home-evening-door').choices.find(c=>c.id==='close-front-door').act();
  assert.equal(state.get().door,true,'the door cannot close on someone crossing the threshold');
  const paths=createFootNavigator({walkingSpine:()=>null},traveler.canWalkAt);
  const entry=[doorX,home.z+2.13],writing=[home.x+palaceRoom.deskApproach.x,home.z+palaceRoom.deskApproach.z];
  const suitcaseSpot=[home.x+palaceRoom.caseApproach.x,home.z+palaceRoom.caseApproach.z];
  assert.deepEqual(state.get().checkpoint,[...writing,.33],'a seated save resumes on open floor');
  assert.ok(paths.plan(entry,writing),'front door to the desk');
  assert.ok(paths.plan(writing,suitcaseSpot),'desk to the case');
  assert.ok(paths.plan(suitcaseSpot,entry),'case back to the street');
  assert.equal(traveler.canWalkAt(chairX,chairZ),false,'cannot walk through the chair');
  assert.equal(traveler.canWalkAt(home.x-1.55,home.z-1.5),false,'cannot walk through the desk');
  assert.equal(traveler.canWalkAt(home.x-2.45,home.z-3.03),false,'cannot walk through the case');
  stand(...writing);
  assert.equal(cover.visible,false);
  stage.dataset.cameraView='first';
  stand(...writing);
  assert.ok(cover.visible,'first person stays inside the enclosed room');
  stage.dataset.cameraView='third';
  let desk=()=>site('home-evening-desk');
  desk().act(); desk().act();
  assert.ok(state.get().lamp && traveler.isSeated);
  const rig=traveler.root.getObjectByName('Campus traveller / walk');
  rig.updateWorldMatrix(true,true);
  const pack=new Box3().setFromObject(rig.getObjectByName('Campus daypack'),true);
  // The chair back splat lies 0.52 units behind the seat centre, and the
  // desktop's near lip is at local X=-2.00. Keep the occupied volume free.
  assert.ok(pack.min.x>chairX-.52,'backpack clears the chair back');
  assert.ok(traveler.getEyePosition(new Vector3()).x<home.x-2,'eyes stay behind the desktop');
  const hips=new Box3().setFromObject(rig.children[0].children[0],true);
  assert.ok(Math.abs(hips.min.y-.73)<.002,`the seated rig at ${hips.min.y} rests on the .73 cushion, floor ${ground.heightAt(chairX,chairZ)}`);
  const desktop=new Box3(new Vector3(home.x-2,.964,home.z-2.395),new Vector3(home.x-1.10,1.084,home.z-.605));
  const vertex=new Vector3();
  rig.traverse(part=>{
    if (!part.isMesh || !part.visible) return;
    for (let i=0;i<part.geometry.attributes.position.count;i++) {
      part.getVertexPosition(i,vertex).applyMatrix4(part.matrixWorld);
      assert.ok(!desktop.containsPoint(vertex),'the desk top stays clear of the seated body');
    }
  });
  assert.equal(site('home-evening-case'),undefined);
  desk().choices.find(c=>c.id==='stash-annotated').act();
  assert.equal(state.get().deskItem,'annotated');
  assert.equal(state.get().deskPath,'DCBA');
  assert.deepEqual(state.get().shelf,['annotated']);
  assert.equal(state.get().active,false);
  desk().act();
  assert.equal(traveler.isSeated,false);
  assert.ok(traveler.canWalkAt(traveler.root.position.x,traveler.root.position.z));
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
