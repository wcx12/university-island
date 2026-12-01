import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Scene, Vector3} from 'three';
import {createWolfBehavior} from './wolf-behavior.js';
import {createWolfModel} from './wolf-model.js';
import {createWolfObserver} from './wolf-observer.js';
import {createEveningFriends} from './evening-friends.js';
import {stops} from './content.js';
import * as geography from './geography.js';

test('a remote observer picks a visible side of a wall and keeps pace with a moving traveller', () => {
  const root = new Group(), player = {root:new Group(), mode:'car', speed:0};
  root.position.set(-35,0,12);
  // This wall blocks the preferred front-right angle while leaving the
  // opposite roadside open. Keep him on the traveller's side of the wall.
  const wall = {x:0,z:2,halfX:12,halfZ:.33};
  const open = (x,z) => Math.abs(x-wall.x)>12.4 || Math.abs(z-wall.z)>.73;
  const observer = createWolfObserver({root,obstacles:[wall],canWalkAt:open,
    clearLine:(a,b)=>open(...a)&&open(...b),groundAt:()=>.12,face(){}});
  assert.equal(observer.start(player,false),true);
  assert.ok(root.position.z<1.3);
  assert.ok(root.position.x>2);
  const start = root.position.clone();
  for (let i=0; i<45; i++) observer.update(1/30,player);
  assert.ok(root.position.distanceTo(start)<1e-8);
  player.speed=9;
  for (let i=0; i<150; i++) {
    player.root.position.x+=player.speed/30;
    observer.update(1/30,player);
    assert.ok(open(root.position.x,root.position.z));
    assert.ok(player.root.position.distanceTo(root.position)<7);
  }
  observer.stop();
  assert.equal(observer.active,false);
});

test('entering and leaving an observer view preserves the bumper rendezvous and a following companion', () => {
  const root=new Group(), player={root:new Group(),mode:'car',speed:0};
  const home=stops.find(s=>s.id==='home');
  const appearance={stopId:'home',x:home.parkX,z:home.parkZ};
  root.position.set(appearance.x,.12,appearance.z);
  player.root.position.copy(root.position);
  const companion=createWolfBehavior({model:{root,animate(){}},appearance,stops,geography,obstacles:[]});
  companion.setFollowing(true);
  assert.equal(companion.armBumperGame(appearance.x+5,appearance.z,.42),true);
  const mark=root.position.clone();
  assert.equal(companion.startWatching(player),true);
  for (let i=0;i<35;i++) companion.update(i/30,1/30,player);
  assert.ok(mark.distanceTo(root.position)<1e-8);
  assert.equal(root.rotation.y,.42);
  companion.stopWatching();
  assert.equal(companion.watching,false);
  assert.ok(mark.distanceTo(root.position)<1e-8);
  companion.cancelBumperGame();
  assert.equal(companion.following,true);
  assert.equal(companion.state,'follow');
});

test('eyes follow the model into its seat and through whole-body motion', () => {
  const model=createWolfModel(new Scene(),{x:0,z:0,stopId:'home'});
  const standing=model.getEyePosition(new Vector3());
  model.animate(1,.1,{diningPose:'seated',reducedMotion:true});
  const sitting=model.getEyePosition(new Vector3());
  assert.ok(standing.y-sitting.y>.24);
  const shift=new Vector3(3,2,4);
  model.root.position.add(shift);
  assert.ok(model.getEyePosition(new Vector3()).distanceTo(sitting.add(shift))<1e-8);
});

test('a wave pauses the roaming companion at his current position; farewells, departures and joining a walk release him',()=>{
  const home=stops.find(s=>s.id==='home');
  const appearance={stopId:'home',x:home.parkX,z:home.parkZ};
  const wolfRoot=new Group(), traveler={root:new Group(),mode:'walk'};
  wolfRoot.position.set(appearance.x,0,appearance.z);
  traveler.root.position.set(appearance.x+.9,0,appearance.z+.5);
  let pose;
  const wolf=createWolfBehavior({model:{root:wolfRoot,animate:(elapsed,dt,p)=>{pose=p;}},
    appearance,stops,geography,obstacles:[],random:()=>.42});
  const session={active:false,friend:''};
  const evening={get:()=>session,set:values=>Object.assign(session,values)};
  const field=createEveningFriends({world:{companion:wolf},traveler,lang:'zh',evening});
  const initial=wolfRoot.position.clone();
  field.interactions()[0].act();
  for(let i=0;i<45;i++) wolf.update(i/30,1/30,traveler);
  assert.equal(pose.gesture,'greet');
  assert.ok(wolfRoot.position.distanceTo(initial)<.00001);
  assert.equal(session.friend,'');
  field.interactions()[0].choices[0].act();
  assert.equal(wolf.greeting,false);
  assert.deepEqual(field.interactions(),[]);
  traveler.root.position.x+=6;
  field.interactions();
  traveler.root.position.x-=6;
  session.active=true;
  field.interactions()[0].act();
  assert.equal(session.friend,'wolf');
  traveler.mode='bike'; wolf.update(2,.03,traveler);
  assert.equal(wolf.greeting,false);
  traveler.mode='walk';
  field.interactions()[0].act(); field.interactions()[0].act();
  assert.equal(wolf.following,true);
  assert.equal(wolf.greeting,false);
  assert.deepEqual(field.interactions(),[]);
  field.dispose();
});

test('wolf soles follow the campus surface and the dining rig stays registered to the stool', () => {
  const home=stops.find(s=>s.id==='home');
  const appearance={x:home.parkX,z:home.parkZ,stopId:'home'};
  const model=createWolfModel(new Scene(),appearance);
  const heightAt=x=>x<appearance.x+1 ? -.013 : .28;
  const companion=createWolfBehavior({model,appearance,stops,geography,obstacles:[],heightAt});
  function soleY() {
    model.root.updateMatrixWorld(true);
    const p=new Vector3();
    let min=Infinity;
    model.root.traverseVisible(o=>{
      if (!o.isMesh) return;
      for (let i=0;i<o.geometry.attributes.position.count;i++) {
        min=Math.min(min,o.getVertexPosition(i,p).applyMatrix4(o.matrixWorld).y);
      }
    });
    return min;
  }
  assert.ok(Math.abs(soleY()-heightAt(appearance.x))<1e-5);
  assert.ok(companion.armBumperGame(appearance.x+4,appearance.z));
  assert.ok(Math.abs(soleY()-heightAt(appearance.x+4))<1e-5);

  const tips=model.root.getObjectByName('Lang Erxia chopstick tips');
  const sample=y=>{
    model.root.position.y=y;
    model.animate(1,.1,{diningPose:'seated',reducedMotion:true});
    return tips.getWorldPosition(new Vector3());
  };
  assert.ok(sample(.201).distanceTo(sample(.112))<1e-6);
});
