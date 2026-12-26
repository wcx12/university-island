import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene} from 'three';
import {createSoleShade} from './sole-shade.js';
import {createClassChange} from './class-change.js';
import {createTravelModels} from './travel-models.js';

function walker(scene){
  const root=new Group(),rig=createTravelModels();
  root.add(rig.walk);scene.add(root);
  return {root,rig,mode:'walk'};
}
const count=shade=>shade.mesh.geometry.drawRange.count/3;
const tints=shade=>shade.mesh.geometry.getAttribute('color');

test('Underfoot shading follows both ends of a real travelling shoe and falls away above a stair',()=>{
  const scene=new Scene(),person=walker(scene);
  const shade=createSoleShade(scene,()=>.12);
  person.root.position.y=.12;
  for(let j=0;j<42;j++)person.rig.animate('walk',1/60,0);
  shade(person,true);
  assert.equal(count(shade),8);
  assert.equal(shade.mesh.visible,true);
  const reference=tints(shade).getW(0);
  assert.ok(reference>.30&&reference<=.39);
  const shoes=person.rig.walk.getObjectsByProperty('name','海岛步行鞋');
  shoes[0].position.y+=.082;
  shade(person,true);
  assert.ok(tints(shade).getW(0)<reference*.70);
  shoes[0].position.y+=.36;
  shade(person,true);
  assert.equal(count(shade),4);
  person.root.position.y+=.4;
  shade(person,true);
  assert.equal(shade.mesh.visible,false);
  assert.equal(count(shade),0);
  shade.dispose();assert.equal(scene.children.length,1);
});

test('The crowd shares one draw with the walker. Distant and invisible students add no patches',()=>{
  const scene=new Scene(),person=walker(scene),heightAt=()=>.144;
  const passers=createClassChange(scene,{heightAt,obstacles:[]});
  assert.equal(passers.walkers.length,6);
  const shade=createSoleShade(scene,heightAt,passers.walkers);
  person.root.position.copy(passers.walkers[0].mesh.position);
  person.root.position.x+=2.8;
  passers(0,.1,person,true);shade(person,true);
  assert.equal(count(shade),24);
  assert.equal(shade.mesh.material.depthWrite,false);
  assert.equal(shade.mesh.castShadow,false);
  passers.walkers[0].mesh.visible=false;
  shade(person,true);assert.equal(count(shade),16);
  person.root.position.z+=160;
  shade(person,true);assert.equal(count(shade),8);
  shade(person,false);assert.equal(count(shade),0);
  person.mode='bike';shade(person,true);assert.equal(count(shade),0);
  person.mode='walk';person.isSeated=true;shade(person,true);assert.equal(count(shade),0);
});

test('The contact follows a rising ramp, never intersects a high floor and reuses its buffers',()=>{
  const scene=new Scene(),person=walker(scene),slope=(x,z)=>.12+x*.046+z*.031;
  const shade=createSoleShade(scene,slope);
  const grid=shade.mesh.geometry.getAttribute('position');
  for(let i=0;i<80;i++){
    person.root.position.set(i*.029,slope(i*.029,0),0);
    person.rig.animate('walk',1/60,1.74);
    shade(person,true);
    assert.equal(grid,shade.mesh.geometry.getAttribute('position'));
    assert.ok(count(shade)>=2&&count(shade)<=8);
    for(let j=0;j<count(shade)*2;j++){
      const y=grid.getY(j);
      assert.ok(Math.abs(y-.004-slope(grid.getX(j),grid.getZ(j)))<1e-5);
    }
  }
});
