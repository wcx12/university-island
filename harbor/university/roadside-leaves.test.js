import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Matrix4} from 'three';
import {createRoadsideLeaves} from './roadside-leaves.js';

test('walking through a leaf pile displaces it, arriving by teleport or standing still does not',()=>{
  const scene=new Scene(),system=createRoadsideLeaves(scene,()=>0);
  const leaves=scene.getObjectByName('Loose leaves · wheel and foot wakes');
  const pose=new Matrix4();
  const height=()=>{leaves.getMatrixAt(0,pose);return pose.elements[13];};
  const ground=height();
  const player={active:true,paused:false,reduced:false,mode:'walk',x:0,z:0};
  function step(t,x,z){Object.assign(player,{x,z});system.update(t,.04,player);}
  step(0,0,0);step(.04,10,-40.35);step(.08,10,-40.35);
  assert.equal(height(),ground);
  step(.12,10.2,-40.35);
  assert.ok(height()>ground);
  player.reduced=true;
  step(.16,10.4,-40.35);
  assert.equal(height(),ground);
  system.dispose();
  assert.equal(leaves.parent,null);
});
