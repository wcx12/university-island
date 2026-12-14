import assert from 'node:assert/strict';
import test from 'node:test';
import {Box3,Scene} from 'three';
import {buildTerrain} from '../world.js';
import * as geography from './geography.js';
import {createCampusGround} from './ground.js';
import {addCampusTrack} from './campus-track.js';

const ground=createCampusGround(),bounds=new Box3();
const {obstacles}=buildTerrain(new Scene(),{
  geography,campus:true,ground,stops:[],
  addScenery(kit) {
    addCampusTrack(kit);
    bounds.setFromObject(kit.root.getObjectByName('University athletics ground'),true);
    return ()=>{};
  },
  addLandmarks:()=>({obstacles:[],animate(){}}),
});

function blocked(x,z) {
  return obstacles.some(b=>Math.hypot(Math.max(0,Math.abs(x-b.x)-b.halfX),Math.max(0,Math.abs(z-b.z)-b.halfZ))<.3);
}

test('the athletics ground stays inside its quad and both nets have physical depth',()=>{
  assert.ok(bounds.min.x>=-50 && bounds.max.x<=-7 && bounds.min.z>=-38 && bounds.max.z<=-10);
  for(const b of obstacles) assert.ok(geography.roadDistance(b.x,b.z)>5.4);
  for (const side of [-1,1]) {
    assert.equal(blocked(-28.5+side*12,-24.5),true);
    assert.equal(blocked(-28.5+side*10,-24.5),false);
  }
  assert.equal(blocked(-28.5,-36.5),true);
  assert.equal(blocked(-28.5,-24.5),false);
  assert.ok(Math.abs(ground.heightAt(-28.5,-24.5)-.058)<.0001);
});

test('all four lanes support continuous laps and the side path reaches the running surface',()=>{
  function lane(x,z) {
    x-=28.5;z-=24.5;
    assert.ok(!blocked(x,z),'no equipment on the lane');
    assert.ok(Math.abs(ground.heightAt(x,z)-.047)<.0001,'same foot height on bends and straights');
  }
  for(const side of [-1,1]) for(let i=0;i<4;i++) {
    const radius=6.68+.92*(i+.5);
    for(let j=0;j<=64;j++) {
      const a=Math.PI*(j/64-.5);
      lane(side*(9.15+radius*Math.cos(a)),radius*Math.sin(a));
      lane((j/32-1)*9.15,side*radius);
    }
  }
  let y=.078;
  for(let j=0;j<=60;j++) {
    const x=-7.45-.133*j,z=-15.35;
    assert.ok(!blocked(x,z));
    const next=ground.heightAt(x,z);
    assert.ok(next>.02 && Math.abs(next-y)<.04);
    y=next;
  }
  assert.equal(blocked(-14.5,-17.4),false,'follow camera spawn stays free');
});
