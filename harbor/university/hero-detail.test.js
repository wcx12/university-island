import assert from 'node:assert/strict';
import test from 'node:test';
import {Group, OrthographicCamera, PerspectiveCamera, Vector3} from 'three';
import {createHeroCockpit} from './hero-cockpit.js';
import {createTravelModels} from './travel-models.js';

function ortho(height) {
  return new OrthographicCamera(-height/2,height/2,height/2,-height/2,.1,500);
}

function visibleGeometry(root) {
  let triangles=0, meshes=0;
  root.traverseVisible(node=>{
    if (!node.isMesh) return;
    meshes++;
    triangles+=(node.geometry.index || node.geometry.attributes.position).count/3;
  });
  return {triangles,meshes};
}

function checkHeadFollowsPose(root,head) {
  root.updateWorldMatrix(true,false);
  root.updateMatrixWorld(true);
  const proxy=root.getObjectByName('Protagonist at map scale');
  const {skinIndex,position}=proxy.geometry.attributes;
  const headIndex=proxy.skeleton.bones.indexOf(head);
  const i=Array.from({length:skinIndex.count},(_,i)=>i).find(i=>skinIndex.getX(i)===headIndex);
  assert.ok(i!==undefined);
  const actual=proxy.localToWorld(proxy.getVertexPosition(i,new Vector3()));
  const expected=head.localToWorld(new Vector3().fromBufferAttribute(position,i));
  assert.ok(actual.distanceTo(expected)<1e-5);
}

test('the atlas driver shares the animated joints and survives zoom, occupancy and eye-camera changes',()=>{
  const chassis=new Group();
  chassis.position.set(-21,.16,59);
  chassis.rotation.set(.11,.9,-.07);
  const cockpit=createHeroCockpit(chassis);
  const root=chassis.getObjectByName('Campus traveller / drive');
  const before=cockpit.getEyePosition(new Vector3());
  const close=visibleGeometry(root);
  cockpit.updateDetail(ortho(180),600);
  const far=visibleGeometry(root);
  assert.equal(far.meshes,1);
  assert.ok(far.triangles<1500 && far.triangles<close.triangles/35);
  assert.ok(cockpit.getEyePosition(new Vector3()).distanceTo(before)<1e-7);
  cockpit.pose(.83,1/60,12);
  checkHeadFollowsPose(root,cockpit.firstPersonHead);
  cockpit.updateDetail(ortho(16),600); // 27px, hysteresis band
  assert.deepEqual(visibleGeometry(root),far);
  cockpit.setOccupied(false);
  assert.equal(visibleGeometry(root).meshes,0);
  cockpit.setOccupied(true);
  cockpit.updateDetail(ortho(12),600);
  assert.deepEqual(visibleGeometry(root),close);
  cockpit.updateDetail(ortho(16),600);
  assert.deepEqual(visibleGeometry(root),close);
  cockpit.updateDetail(ortho(180),600);
  cockpit.updateDetail(new PerspectiveCamera(),600);
  assert.deepEqual(visibleGeometry(root),close);
  cockpit.firstPersonHead.visible=false;
  assert.ok(visibleGeometry(root).triangles<close.triangles);
  assert.equal(root.getObjectByName('Protagonist at map scale').visible,false);
});

test('map-scale walk and bicycle riders follow moving joints and restore the close figure',()=>{
  const models=createTravelModels();
  for (const mode of ['walk','bike']) {
    const model=models[mode];
    model.rotation.y=1.73;
    model.position.set(19,.1,-11);
    const root=model.getObjectByName('Campus traveller / '+mode);
    const near=visibleGeometry(root);
    models.updateDetail(mode,ortho(160),680);
    for (let i=0;i<18;i++) models.animate(mode,1/60,2,.25);
    const far=visibleGeometry(root);
    assert.equal(far.meshes,1);
    assert.ok(far.triangles<1500 && far.triangles<near.triangles/35);
    checkHeadFollowsPose(root,models.getFirstPersonHead(mode));
    models.updateDetail(mode,new PerspectiveCamera(),680);
    assert.deepEqual(visibleGeometry(root),near);
  }
});
