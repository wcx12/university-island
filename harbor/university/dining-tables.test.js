import assert from 'node:assert/strict';
import test from 'node:test';
import { Scene } from 'three';
import { createFishWalk } from './world-fish.js';
import { createGrillPatio } from './grill-patio.js';
import { getMeal, hasStamp } from './dining-state.js';

test('fish portions, dip, final stamp and reduced motion', () => {
  const scene=new Scene(), player={x:4.76,z:2.58,reduced:false};
  const fish=createFishWalk({scene,lang:'zh',stops:[{id:'fish',x:0,z:0}]});
  const current=()=>fish.interactions()[0];
  const sticks=scene.getObjectByName('Fish chopsticks'), steam=scene.getObjectByName('Table steam');
  current().choices.find(choice=>choice.id==='spice-hot').act();
  current().act();
  assert.equal(getMeal('fish').spice,'hot');
  current().act();
  fish.update(1,.10,player);
  assert.equal(steam.visible,true);
  assert.ok(sticks.visible && sticks.position.x<-.3);
  current().act();
  fish.update(2,.70,player);
  assert.ok(sticks.visible && Math.abs(sticks.position.x)<.04 && sticks.position.y<1.35);
  current().act();
  fish.update(3,.10,player);
  assert.ok(sticks.visible && sticks.position.x>.3);
  assert.equal(steam.visible,false);
  assert.equal(hasStamp('fish'),true);
  fish.update(4,.10,{...player,reduced:true});
  assert.equal(sticks.visible,false);
  fish.dispose();
  assert.equal(scene.children.length,0);
});

test('grill turnover, sharing and dipping keep separate pieces and skip motion on restore', () => {
  const scene=new Scene(), patio=createGrillPatio(scene,{x:0,z:0});
  const [left,center,right]=patio.meats;
  const steam=scene.getObjectByName('Table steam');
  function render(time,stage,flipped=0,share=-1,reduced=false) {
    patio.update(time,.016,{stage,flipped},0,100,share,{x:-4,z:5,reduced});
  }
  render(0,'grilling',1);
  assert.equal(left.rotation.z,Math.PI);
  render(1,'grilling',3);
  render(1.38,'grilling',3);
  assert.ok(center.position.y>1.6 && center.rotation.z>1 && center.rotation.z<2);
  assert.equal(steam.visible,true);
  render(2,'served',7,1,true);
  assert.equal(right.rotation.z,Math.PI);
  assert.equal(steam.visible,false);
  render(5,'finished',7,1);
  render(5.61,'finished',7,1);
  assert.ok(!center.visible && right.visible && right.position.x < -1.4);
  render(7,'finished',7,1);
  assert.ok(patio.meats.every(piece=>!piece.visible));
  patio.dispose();
  assert.equal(scene.children.length,0);
});
