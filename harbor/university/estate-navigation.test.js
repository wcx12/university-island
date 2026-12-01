import test from 'node:test';
import assert from 'node:assert/strict';
import {createFootNavigator} from './navigation.js';

test('walk across a large storey via its distant doorway without detouring onto a campus road',()=>{
  const bounds={west:0,east:48,back:0,front:24};
  let roadCalls=0;
  const roads={walkingSpine(){roadCalls++;return null;}};
  // A partition divides the rooms, with its only doorway near the rear wall.
  const clear=(x,z,margin=0)=>Math.abs(x-24)>1+margin || z>17+margin;
  const navigator=createFootNavigator(roads,clear,bounds);
  const route=navigator.plan([2,2],[46,2]);
  assert.ok(route);
  assert.deepEqual(route.points[0],[2,2]);
  assert.deepEqual(route.points.at(-1),[46,2]);
  assert.ok(route.points.every(([x,z])=>x>=0 && x<=48 && z>=0 && z<=24 && clear(x,z)));
  assert.ok(route.points.some(([x,z])=>Math.abs(x-24)<1 && z>17));
  assert.equal(roadCalls,0);
  assert.equal(navigator.plan([2,2],[90,2]),null);
  assert.equal(roadCalls,1,'the same long trip leaving the property still consults the road network');
});
