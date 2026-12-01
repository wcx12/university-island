import test from 'node:test';
import assert from 'node:assert/strict';
import {Color, OrthographicCamera, Scene, Vector3} from 'three';
import {createCampusDaylight} from './daylight.js';
import {createObserverSky} from './observer-sky.js';
import {createPoolsideSky} from './hillside-blue-hour.js';

test('leaving the residence restores the original daylight and sky, including during an evening outing',()=>{
  const scene=new Scene();
  const original=new Color(0x89cabc);
  scene.background=original;
  const camera=new OrthographicCamera(-20,20,14,-14,.1,600);
  const setLight=createCampusDaylight(scene), setSky=createObserverSky(scene);
  const pool=createPoolsideSky(scene,'zh');
  const sun=scene.children.find(child=>child.isDirectionalLight);
  function draw(evening) {
    setLight(new Vector3(),40,1.4,camera,true,32,evening);
    setSky(null,evening);
    return [sun.color.getHex(),sun.intensity,scene.background.getHex()];
  }
  for(const evening of [false,true]) {
    const natural=draw(evening);
    assert.equal(pool.choice().label,'等到蓝调时刻');
    pool.choice().act();pool.update(true);
    const twilight=draw(evening);
    assert.ok(twilight[1]<natural[1]);
    assert.notEqual(twilight[2],natural[2]);
    assert.equal(pool.choice().label,'回到原来的天色');
    pool.choice().act();
    assert.deepEqual(draw(evening),natural);
    pool.choice().act();pool.update(false);
    assert.deepEqual(draw(evening),natural);
    assert.equal(scene.background,original);
  }
  pool.dispose();
});

test('bedroom night and east-facing dawn take precedence over a poolside evening',()=>{
  const scene=new Scene(),center=new Vector3();
  scene.background=new Color(0x89cabc);
  const camera=new OrthographicCamera(-20,20,14,-14,.1,600);
  const setLight=createCampusDaylight(scene),setSky=createObserverSky(scene);
  const sun=scene.children.find(child=>child.isDirectionalLight);
  const pool=createPoolsideSky(scene,'en');
  function draw() {
    setLight(center,40,1.4,camera,true,32,true);
    setSky(null,true);
    return {intensity:sun.intensity,sky:scene.background.getHex(),
      x:sun.position.x-sun.target.position.x};
  }
  pool.choice().act();
  const before=draw();
  scene.userData.hillsideMorningPhase='night';
  const night=draw();
  scene.userData.hillsideMorningPhase='dawn';
  const dawn=draw();
  assert.ok(night.intensity<dawn.intensity);
  assert.notEqual(night.sky,dawn.sky);
  assert.ok(before.x<0 && dawn.x>0);
  delete scene.userData.hillsideMorningPhase;
  assert.deepEqual(draw(),before);
  pool.dispose();
});
