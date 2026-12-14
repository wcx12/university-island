import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Vector3} from 'three';
import {createHeroArm} from './hero-limbs.js';
import {createHeroRig} from './hero-rig.js';

test('both hands blend curl, wave, point and fist without separating at the wrist',()=>{
  const left=createHeroArm(-1).hand, right=createHeroArm(1).hand;
  const p=new Vector3(), q=new Vector3();
  for (const pose of ['curl','wave','point','fist']) {
    const index=left.morphTargetDictionary[pose];
    assert.equal(right.morphTargetDictionary[pose],index);
    assert.ok(Number.isInteger(index));
    for (const t of [0,.5,1]) {
      left.morphTargetInfluences.fill(0);
      right.morphTargetInfluences.fill(0);
      left.morphTargetInfluences[index]=right.morphTargetInfluences[index]=t;
      for(let i=0;i<left.geometry.attributes.position.count;i++) {
        left.getVertexPosition(i,p);
        right.getVertexPosition(i,q);
        q.z*=-1;
        assert.ok(p.distanceTo(q)<1e-6);
        if(p.y>0) {
          q.fromBufferAttribute(left.geometry.attributes.position,i);
          assert.ok(p.distanceTo(q)<1e-6);
        }
      }
    }
  }
});

test('steering wheel and bicycle bars get different grip radii around the same palm anchor',()=>{
  const bike=createHeroArm(-1,'bike'), car=createHeroArm(-1,'drive');
  assert.equal(bike.hand.position.y,car.hand.position.y);
  assert.notEqual(bike.hand.geometry,car.hand.geometry);
  const depth=arm=>{
    const geo=arm.hand.geometry;
    geo.computeBoundingBox();
    return -geo.boundingBox.min.y;
  };
  assert.ok(depth(bike)>depth(car)+.004);
});

test('trousers compress against the lecture chair, desk and lake bench and release on standing',()=>{
  const rig=createHeroRig(), p=new Vector3(), worldScale=1.14;
  for(const height of [.47,.55,.566]) {
    rig.poseSeated(height/worldScale,0,null,worldScale);
    rig.root.updateMatrixWorld(true);
    for(const {thigh,fitSeat} of rig.legs) {
      const mesh=thigh.children.find(child=>child.isSkinnedMesh);
      const positions=mesh.geometry.attributes.position;
      let minimum=Infinity;
      for(let i=0;i<positions.count;i++){
        if(positions.getY(i)<-.20) continue;
        mesh.localToWorld(mesh.getVertexPosition(i,p));
        minimum=Math.min(minimum,p.y*worldScale-height);
      }
      assert.ok(minimum>=0 && minimum<.01);
      fitSeat(0);
      assert.ok(mesh.morphTargetInfluences.every(v=>v===0));
    }
  }
});
