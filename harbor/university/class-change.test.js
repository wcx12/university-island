import assert from 'node:assert/strict';
import test from 'node:test';
import {Scene, Group, PerspectiveCamera, Vector3} from 'three';
import {createClassChange} from './class-change.js';
import {roadDistance} from './geography.js';

test('three pairs walk on the pavement, turn and remain clear of obstacles',()=>{
  const scene=new Scene(),post={x:8,z:-34.5,halfX:.25,halfZ:.25};
  const ground=(x,z)=>x*.001+z*.002+.12;
  const update=createClassChange(scene,{obstacles:[post],heightAt:ground});
  assert.equal(scene.children.length,6);
  const [one,two]=scene.children;
  const meshes=scene.children;
  assert.ok(meshes.every(m=>m.isSkinnedMesh && m.geometry.index.count/3<5000));
  let west=Infinity,east=-Infinity;
  for(let i=0;i<650;i++) {
    update(i/20,.05,null,false);
    for(const m of meshes) {
      const {x,y,z}=m.position;
      assert.equal(y,ground(x,z));
      assert.ok(roadDistance(x,z)>3.13);
      assert.ok(Math.hypot(x-post.x,z-post.z)>.63);
    }
    west=Math.min(west,one.position.x);
    east=Math.max(east,one.position.x);
    assert.ok(one.position.distanceTo(two.position)>.8);
  }
  assert.ok(east-west>6);
});
test('reduced motion freezes the group and walking between friends allows space',()=>{
  const scene=new Scene(),update=createClassChange(scene,{obstacles:[],heightAt:()=>0});
  const [one,two]=scene.children;
  const player={root:new Group(),mode:'walk'};
  player.root.position.lerpVectors(one.position,two.position,.5);
  for(let i=0;i<100;i++) update(i/60,1/60,player,false);
  assert.ok(one.position.distanceTo(two.position)>1.1);
  update(2,1/60,player,true);
  const position=one.position.clone(),head=one.skeleton.bones[2],angle=head.quaternion.clone();
  update(3,.1,null,true);
  assert.ok(one.position.equals(position)&&angle.equals(head.quaternion));
  const camera=new PerspectiveCamera();
  camera.position.copy(one.position).add(new Vector3(-2,1,0));
  camera.userData.followFocus=one.position.clone().add(new Vector3(2,1,0));
  one.onBeforeRender(null,scene,camera);
  assert.equal(one.material.opacity,0);
  camera.position.z+=5;
  one.onBeforeRender(null,scene,camera);
  assert.equal(one.material.opacity,1);
});
test('a path filled with scenery is skipped rather than sending pedestrians into traffic',()=>{
  const scene=new Scene(),obstacles=[{x:-16,z:-20,halfX:100,halfZ:100}];
  const update=createClassChange(scene,{obstacles,heightAt:()=>0});
  update(1,.12,null,false);
  assert.equal(scene.children.length,0);
});

test('a nearby wave gets a delayed response, respecting walls and reduced motion',()=>{
  function lifted(wall,quiet) {
    const scene=new Scene(),obstacles=[];
    const update=createClassChange(scene,{obstacles,heightAt:()=>0});
    const [m]=scene.children;
    const visitor={root:new Group(),mode:'walk',activeGesture:'wave'};
    visitor.root.position.copy(m.position); visitor.root.position.z+=2.25;
    if(wall) obstacles.push({x:m.position.x,z:m.position.z+1.1,halfX:2,halfZ:.22});
    const leftElbow=m.skeleton.bones.find(b=>b.position.y===-.26 && b.parent.position.z<0);
    for(let i=1;i<=8;i++) update(i*.1,.1,visitor,quiet);
    const rise=leftElbow.rotation.x;
    visitor.activeGesture=null;
    for(let i=9;i<=28;i++) update(i*.1,.1,visitor,quiet);
    assert.equal(leftElbow.rotation.x,0);
    return rise;
  }
  assert.ok(lifted(false,false)>1.1);
  assert.equal(lifted(true,false),0);
  assert.equal(lifted(false,true),0);
});
