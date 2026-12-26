import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,OrthographicCamera,PerspectiveCamera,Scene} from 'three';
import {buildLandmarks} from '../landmarks.js';
import {stops} from './content.js';
import {studySeats,furnishStudy,studyCircle} from './study-circle.js';

function classroom(t,builder){
  const previous=globalThis.document;
  const brush=new Proxy({},{get:(obj,key)=>obj[key]??(()=>({addColorStop(){}}))});
  globalThis.document={createElement:()=>({getContext:()=>brush})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const scene=new Scene();
  buildLandmarks(scene,stops,[builder],48);
  scene.updateMatrixWorld(true);
  return scene;
}

test('Three students keep their photo marks, six soles on the tiles and the sketch above the desk',t=>{
  classroom(t,kit=>{
    const room=new Group();
    furnishStudy(kit,room);
    room.updateMatrixWorld(true);
    assert.equal(studySeats.length,3);
    for(const [i,seat] of studySeats.entries()){
      const person=room.getObjectByName('study circle · student '+i);
      const head=person.getObjectByName('student '+i+' · head');
      const [x,y,z]=head.matrixWorld.elements.slice(12,15);
      assert.ok(Math.hypot(x-seat.x,z-seat.z)<.02);
      assert.ok(Math.abs(y-1.705)<.001);
      const soles=[],legs=[];
      person.traverse(o=>{
        if(o.name.endsWith(' · sole'))soles.push(o);
        if(o.name.endsWith(' · chair foot'))legs.push(o);
      });
      assert.equal(soles.length,2);assert.equal(legs.length,4);
      for(const item of [...soles,...legs]){
        const {min}=new Box3().setFromObject(item,true);
        assert.ok(Math.abs(min.y-.328)<.006,item.name+' '+min.y);
      }
    }
    for(const i of [0,1]){
      const sheet=room.getObjectByName('study circle · sheet '+i);
      const {min}=new Box3().setFromObject(sheet,true);
      assert.ok(min.y>1.275 && min.y<1.28);
    }
  });
});

test('The study table keeps its close-up textures and switches to one untextured draw on the map',t=>{
  const scene=classroom(t,kit=>studyCircle(kit,kit.plot('center')));
  const lod=scene.getObjectByName('study circle');
  const [near,far]=lod.children;
  const camera=new PerspectiveCamera();
  const center=stops.find(s=>s.id==='center');
  function visit(distance,close){
    camera.position.set(center.x-1.25,1.35,center.z-.21+distance);
    camera.updateMatrixWorld();
    lod.update(camera);
    assert.equal(near.visible,close);assert.equal(far.visible,!close);
  }
  visit(97,false);visit(44,false);visit(35,true);visit(46,true);visit(51,false);visit(6,true);
  const map=new OrthographicCamera(-60,60,60,-60);
  lod.update(map);assert.equal(far.visible,true);assert.equal(near.visible,false);
  function count(part){
    let draws=0,triangles=0;
    const maps=[];
    part.traverse(o=>{
      if(!o.isMesh)return;
      draws++;
      const {geometry:g,material:m}=o;
      triangles+=(g.index?.count??g.attributes.position.count)/3;
      if(m.map)maps.push(m.map.image.width);
      if(m.isMeshStandardMaterial)assert.ok(m.roughness>=.9);
    });
    return {draws,triangles,maps:maps.sort((a,b)=>a-b)};
  }
  const close=count(near),wide=count(far);
  assert.ok(close.draws<=5 && close.triangles<11000);
  assert.deepEqual(close.maps,[256,512,960]);
  assert.ok(wide.draws===1 && wide.triangles<=550);
  assert.deepEqual(wide.maps,[]);
});
