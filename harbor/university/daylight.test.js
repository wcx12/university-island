import test from 'node:test';
import assert from 'node:assert/strict';
import {OrthographicCamera, Scene, Vector3} from 'three';
import {createCampusDaylight} from './daylight.js';

test('changing shadow quality releases the old map once and respects the GPU texture limit',()=>{
  for (const [limit,expected] of [[8192,4096],[2048,2048],[1024,1024]]) {
    const scene=new Scene(), camera=new OrthographicCamera(), center=new Vector3();
    let high=false, disposals=0;
    const update=createCampusDaylight(scene,{capabilities:{maxTextureSize:limit}},()=>high);
    const shadow=scene.children.find(light=>light.isDirectionalLight).shadow;
    update(center,20,1.5,camera,true,0);
    shadow.map={dispose(){disposals++;}};
    high=true;
    update(center,20,1.5,camera,true,16);
    update(center,20,1.5,camera,true,32);
    assert.equal(shadow.mapSize.x,expected);
    assert.equal(disposals,limit>2048?1:0);
    high=false;
    update(center,20,1.5,camera,true,48);
    assert.equal(shadow.mapSize.x,Math.min(limit,2048));
  }
});

test('small movements reuse world-space shadows between samples while a teleport refreshes immediately',()=>{
  const scene=new Scene(), camera=new OrthographicCamera(), center=new Vector3();
  const update=createCampusDaylight(scene);
  const sun=scene.children.find(light=>light.isDirectionalLight);
  const draw=time=>update(center,24,1.5,camera,true,time);
  draw(0);
  const first=sun.target.position.clone();
  sun.shadow.needsUpdate=false;
  center.x+=.2;
  draw(16);
  assert.deepEqual(sun.target.position,first);
  assert.equal(sun.shadow.needsUpdate,false);
  draw(32);
  assert.notDeepEqual(sun.target.position,first);
  assert.equal(sun.shadow.needsUpdate,true);
  sun.shadow.needsUpdate=false;
  center.z+=30;
  draw(48);
  assert.equal(sun.shadow.needsUpdate,true);
});
