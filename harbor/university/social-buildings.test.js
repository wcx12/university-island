import assert from 'node:assert/strict';
import test from 'node:test';
import {Raycaster, Scene, Vector3} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {discussionRoom} from './neighborhood.js';
import {createElevenPlaces, elevenPlots, elevenPlaceObstacles} from './eleven-places.js';
import {createFootNavigator, createRoadNavigator} from './navigation.js';
import {createWorldChalk} from './world-chalk.js';
import * as geography from './geography.js';

function build(t) {
  const oldDocument=globalThis.document;
  const gradient=()=>({addColorStop(){}});
  const ctx=new Proxy({createRadialGradient:gradient,createLinearGradient:gradient},
    {get:(target,key)=>target[key]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(oldDocument) globalThis.document=oldDocument; else delete globalThis.document;});
  const scene=new Scene();
  const {obstacles}=buildLandmarks(scene,stops,[discussionRoom]);
  const places=createElevenPlaces(scene,'zh');
  t.after(places.dispose);
  scene.updateMatrixWorld(true);
  return {obstacles:[...obstacles,...elevenPlaceObstacles()],scene};
}

test('the weight room, court, lunch seats and pendulum remain connected on foot',t=>{
  const {obstacles}=build(t);
  const clear=(x,z,r=0)=>geography.canDriveOnLand(x,z) && !obstacles.some(b=>
    Math.hypot(Math.max(0,Math.abs(x-b.x)-b.halfX),Math.max(0,Math.abs(z-b.z)-b.halfZ))<.27+r);
  const paths=createFootNavigator(createRoadNavigator(geography,obstacles),clear);
  const from=[-34,7], lunch=elevenPlots.canteen.host;
  for (const {stand,host} of [...Object.values(elevenPlots),{stand:{x:-43.4,z:1.72},host:{x:-45.4,z:1.12}}]) {
    assert.ok(paths.plan(from,[stand.x,stand.z]));
    assert.ok(paths.plan([lunch.x,lunch.z],[host.x,host.z]));
  }
  assert.ok(paths.plan(from,[-36.13,3.32]),'walk up to the six-person blackboard');
  for(const [x,z] of [[-34,-6],[-17,17],[-45,14.7],[-33,14.51]]) assert.equal(clear(x,z),false);
});

test('the outdoor six-person puzzle can still be seen below the seminar wing',t=>{
  const {scene}=build(t);
  const chalk=createWorldChalk({scene,lang:'zh',stops});
  t.after(chalk.dispose);
  const station=chalk.interactions()[0];
  station.act();
  const active=chalk.interactions()[0].choices.filter(c=>c.mesh);
  assert.equal(active.length,6);
  const direction=new Vector3(14,34,46).normalize();
  const {view}=chalk.interactions()[0];
  const closeView=view.cameraOffset.clone().normalize();
  const targets=scene.children.filter(parent=>parent!==station.mesh);
  for(const {mesh,label} of active) {
    const from=mesh.getWorldPosition(new Vector3()).addScaledVector(direction,30);
    const hits=new Raycaster(from,direction.clone().negate(),0,29.97).intersectObjects(targets,true);
    assert.equal(hits.length,0,'unobstructed chalk circle '+label);
    // Near clipping discards the front of the wing. The two pendants
    // must still miss the face of each label, even at the active angle.
    const near=mesh.getWorldPosition(new Vector3()).addScaledVector(closeView,view.nearDepth);
    const blockers=new Raycaster(near,closeView.clone().negate(),0,view.nearDepth-.03).intersectObjects(targets,true);
    assert.equal(blockers.length,0,'unobstructed relay seat '+label);
  }
});

test('new canopies leave headroom above the line and the dumbbell rack approach',t=>{
  const {scene}=build(t);
  const up=new Vector3(0,1,0);
  for(const [x,z] of [[-45,19.92],[-44.86,19.5],[-21.4,22.64],[-19.58,22.77],[-17.8,22.49]]) {
    const hits=new Raycaster(new Vector3(x,.19,z),up,0,2.25).intersectObjects(scene.children,true);
    assert.equal(hits.length,0,'headroom at '+[x,z]);
  }
});
