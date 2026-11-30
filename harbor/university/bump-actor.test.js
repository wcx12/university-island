import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {createBumpActor} from './bump-actor.js';
import {createWolfBehavior} from './wolf-behavior.js';
import {createCampusBumps} from './campus-bumps.js';
import * as geography from './geography.js';
import {stops} from './content.js';

test('a guest inside a rotated plot uses world positions and regains the original local orientation',()=>{
  const scene=new Scene(), plot=new Group(), guest=new Group();
  plot.position.set(-118,.2,82); plot.rotation.y=.6; guest.position.set(1,.3,2);
  guest.rotation.y=-.52; scene.add(plot); plot.add(guest);
  const original=guest.quaternion.clone(), target=createBumpActor(guest,{id:'guest'});
  const origin=target.position.clone(), landing={x:origin.x+2,z:origin.z+.7};
  target.begin();
  target.pose({...landing,lift:1.2,tilt:.67,turn:.2,dirX:1,dirZ:0,phase:'air',progress:.5});
  assert.ok(target.position.y>origin.y+1.2);
  assert.equal(guest.userData.bumpPhase,'air');
  target.finish(landing);
  assert.ok(target.position.distanceTo(new Vector3(landing.x,origin.y,landing.z))<1e-8);
  assert.ok(original.angleTo(guest.quaternion)<1e-7);
  assert.equal(guest.userData.bumpPhase,undefined);
  assert.equal(target.available(),true);
});

function campusWolf() {
  const root=new Group(), playerRoot=new Group(), stop=stops.find(item=>item.id==='home');
  const appearance={stopId:stop.id,x:stop.parkX,z:stop.parkZ};
  root.position.set(appearance.x,.161,appearance.z);
  const behavior=createWolfBehavior({model:{root,animate(){}},appearance,stops,geography,obstacles:[],random:()=>.5});
  const player={mode:'car',root:playerRoot,speed:0};
  playerRoot.position.set(stop.parkX,0,stop.parkZ);
  return {root,player,behavior,stop};
}

test('the practice encounter waits for the driver, launches and then resumes following',()=>{
  const {root,player,behavior,stop}=campusWolf();
  const x=stop.parkX+5, z=stop.parkZ;
  behavior.setFollowing(true);
  assert.equal(behavior.armBumperGame(x,z),true);
  const phases=new Set(), target=behavior.bumpTarget;
  const controller=createCampusBumps({targets:[target],canLand:geography.canDriveOnLand});
  const dt=1/30;
  function frame(time) {
    behavior.update(time,dt,player);
    controller.update(dt,player);
    if (root.userData.bumpPhase) phases.add(root.userData.bumpPhase);
  }
  for (let i=0;i<600;i++) frame(i*dt);
  assert.equal(root.position.x,x);
  player.speed=7;
  for (let i=0;i<45;i++) { player.root.position.x+=player.speed*dt; frame(20+i*dt); }
  player.speed=0;
  for (let i=0;i<150;i++) frame(22+i*dt);
  assert.deepEqual([...phases],['air','recover']);
  assert.equal(target.active,false);
  assert.equal(behavior.state,'follow');
  assert.ok(Math.abs(player.root.position.x-root.position.x)<2.3);
});

test('leaving before contact restores the original walker and clears the practice hold',()=>{
  const {root,player,behavior,stop}=campusWolf();
  behavior.setFollowing(true);
  assert.equal(behavior.armBumperGame(stop.parkX+5,stop.parkZ,.9),true);
  player.root.position.x+=30;
  behavior.update(1,1/30,player);
  assert.equal(root.position.x,stop.parkX);
  assert.equal(root.rotation.y,0);
  assert.equal(behavior.state,'follow');
  assert.equal(behavior.armBumperGame(stop.parkX+6,stop.parkZ,1.2),true);
  behavior.cancelBumperGame();
  assert.equal(root.position.x,stop.parkX);
});
