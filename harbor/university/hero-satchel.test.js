import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHeroTorso,updateHeroSatchel} from './hero-torso.js';

test('a varsity sling rides up with the pedalling jacket but keeps walker and cyclist independent',()=>{
  const rider=createHeroTorso(),walker=createHeroTorso();
  const lap=rider.children.find(part=>part.userData.seatedHem);
  const sling=jacket=>jacket.getObjectByName('Campus satchel').children.find(part=>part.userData.seatedHem);
  lap.morphTargetInfluences[0]=1;
  assert.equal(sling(rider).morphTargetInfluences[0],1);
  assert.equal(sling(walker).morphTargetInfluences[0],0);
  const move=sling(rider).geometry.morphAttributes.position[0];
  let lifts=0;
  for(let i=0;i<move.count;i++)if(move.getY(i)>.01)lifts++;
  assert.ok(lifts>0,'rising hem must also raise the side strap');
});

test('the ginkgo swings on its pin, and sitting or driving stows the whole satchel',()=>{
  const jacket=createHeroTorso(),bag=jacket.getObjectByName('Campus satchel');
  const charm=bag.getObjectByName('Ginkgo'),pin=charm.position.clone();
  updateHeroSatchel(jacket,'walk',1,-1);
  const first=charm.rotation.x;
  updateHeroSatchel(jacket,'walk',-1,1);
  assert.ok(first*charm.rotation.x<0);
  assert.ok(charm.position.equals(pin));
  for(const mode of ['sit','drive']) {
    updateHeroSatchel(jacket,mode);
    assert.equal(bag.visible,false);
  }
  updateHeroSatchel(jacket,'bike');
  assert.equal(bag.visible,true);
  updateHeroSatchel(jacket,'walk');
  assert.equal(charm.rotation.x,0);
  assert.equal(charm.rotation.z,0);
});
