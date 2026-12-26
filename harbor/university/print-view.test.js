import {test} from 'node:test';
import assert from 'node:assert/strict';
import {stops} from './content.js';
import {letters,prints} from './campus-post-data.js';
import {aimAtPrint,blocksLamp,printViewpoint} from './print-view.js';
import {locateWolf} from './wolf-encounter.js';
import {buildLandmarks} from '../landmarks.js';
import {addAcademics} from './academics.js';
import {addNeighborhood} from './neighborhood.js';
import {architecturalOcclusion} from './architectural-occlusion.js';
import {createFirstPersonCamera} from './first-person-camera.js';
import {detailInCell,evaluatePhoto} from './photo-landmarks.js';
import {Group,Scene} from 'three';

test('Bookshop camera guides remain within the original hunt gates and face the photographed wall',()=>{
  for(const {place} of letters){
    const stop=stops.find(s=>s.id===place);
    const open=printViewpoint(stop,()=>true);
    assert.ok(open.z>stop.z);
    assert.equal(open.yaw,Math.PI/2);
    assert.ok(open.pitch>0 && open.pitch<.43);
    assert.ok(Math.hypot(open.x-stop.parkX,open.z-stop.parkZ)<10);
    const shifted=printViewpoint(stop,(x,z)=>x!==open.x && z!==open.z);
    assert.notEqual(open.x,shifted.x);
    assert.ok(shifted.yaw>0 && shifted.yaw<Math.PI);
    assert.ok(Math.hypot(shifted.x-stop.parkX,shifted.z-stop.parkZ)<10);
    assert.deepEqual(aimAtPrint(stop,shifted.x,shifted.z),{yaw:shifted.yaw,pitch:shifted.pitch});
    assert.equal(printViewpoint(stop,()=>false),null);
    const moved=printViewpoint({...stop,x:stop.x+10,parkX:stop.parkX+10},()=>true);
    assert.ok(Math.abs(moved.x-(open.x+10))<1e-10);
  }
  assert.equal(printViewpoint({id:'gate'},()=>true),null);
});

test('The library mark moves sideways when a visitor stands across the lens',()=>{
  const stop=stops.find(s=>s.id==='library');
  const wolf=locateWolf(stops,new Date('2026-12-26T03:05:00Z'));
  assert.equal(wolf.stopId,'library');
  const free=()=>true;
  const normal=printViewpoint(stop,free,'lamp');
  assert.equal(blocksLamp(stop,normal.x,normal.z,wolf),true);
  const clear=printViewpoint(stop,free,'lamp',wolf);
  assert.equal(blocksLamp(stop,clear.x,clear.z,wolf),false);
  assert.ok(Math.abs(clear.x-normal.x)<=1.25);
  assert.equal(clear.z,normal.z);
  for(const point of [{x:normal.x,z:normal.z+1},{x:wolf.x+2,z:wolf.z},{x:wolf.x,z:stop.z-1}]){
    assert.deepEqual(printViewpoint(stop,free,'lamp',point),normal);
  }
  assert.deepEqual(printViewpoint(stop,(x,z)=>x===normal.x&&z===normal.z,'lamp',wolf),normal);
});

test('All six notes have their own target on the real models in phone and desktop crops',t=>{
  const prior=globalThis.document;
  const brush=new Proxy({},{get:(target,key)=>target[key]??(()=>({addColorStop(){}}))});
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if(prior)globalThis.document=prior;else delete globalThis.document;});
  const scene=new Scene();
  const {obstacles}=buildLandmarks(scene,stops,[addAcademics,addNeighborhood],48,null,architecturalOcclusion);
  scene.updateMatrixWorld(true);
  const walk=(x,z)=>!obstacles.some(b=>Math.abs(b.x-x)<b.halfX+.27 && Math.abs(b.z-z)<b.halfZ+.27);
  const root=new Group();
  const player={mode:'walk',root,getEyePosition:v=>root.localToWorld(v.set(.14,2.12,0))};
  const view=createFirstPersonCamera(player);
  for(const {id,letter,detail} of prints){
    assert.equal(detail.length,2);
    const stop=stops.find(s=>s.id===letter.place);
    const spot=printViewpoint(stop,walk,id);
    assert.ok(spot,id);
    assert.ok(Math.hypot(spot.x-stop.parkX,spot.z-stop.parkZ)<9.4);
    assert.equal(printViewpoint(stop,walk,'unknown'),null);
    root.position.set(spot.x,.05,spot.z);root.rotation.y=spot.yaw;
    const eye=player.getEyePosition(root.position.clone());
    const {yaw,pitch,aperture}=aimAtPrint(stop,eye.x,eye.z,id,eye.y);
    for(const [width,height] of [[1280,800],[390,844],[740,360],[320,568]]){
      const camera=view.update(player,width/height,0,true,{yaw:yaw-spot.yaw,pitch},aperture);
      const study=scene.getObjectByName('study circle');
      study.update(camera);
      if(id==='table'||id==='board')assert.equal(study.children[0].visible,true);
      const sight={stop,scene,camera,width,height};
      const {points,copies}=evaluatePhoto(sight,id);
      assert.ok(points.length>=2,id+' visible at '+width);
      assert.deepEqual(copies,[]);
      if(id==='lamp')assert.ok(detailInCell(points,4));
      const normal=evaluatePhoto(sight);
      if(normal.points.length)assert.ok(normal.copies.includes(id));
      const other=prints.find(p=>p.letter!==letter);
      assert.deepEqual(evaluatePhoto(sight,other.id).points,[]);
    }
  }
});
