import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Plane, Raycaster, Vector2, Vector3 } from 'three';
import { createSecondPersonCamera } from './second-person-camera.js';

function rig(mode='walk') {
  const eye=new Vector3(0,2.08,5), traveler={root:new Group(), mode};
  const view=createSecondPersonCamera({getEyePosition:out=>out.copy(eye)});
  return {eye,traveler,view};
}

test('the eyes follow the real observer and frame each full silhouette on both screen shapes',()=>{
  for (const [mode,height,width] of [['walk',2.38,.95],['bike',2.34,2.35],['car',1.58,2.66]]) {
    for (const aspect of [.65,1.9]) {
      const {eye,traveler,view}=rig(mode);
      const camera=view.update(traveler,aspect,1/60);
      assert.equal(camera.position.distanceTo(eye),0);
      assert.ok(camera.isPerspectiveCamera);
      for (const y of [0,height]) for (const x of [-width/2,width/2]) {
        const ndc=new Vector3(x,y,0).project(camera);
        assert.ok(Math.abs(ndc.x)<.88 && Math.abs(ndc.y)<.88 && Math.abs(ndc.z)<1);
      }
      eye.set(3,1.64,-2);
      view.update(traveler,aspect,1/60);
      assert.equal(camera.position.distanceTo(eye),0);
    }
  }
});

test('right-click ground unprojection and walking use the displayed perspective',()=>{
  const {eye,traveler,view}=rig();
  eye.set(5,2,0);
  const camera=view.update(traveler,1.6,1/60);
  const onScreen=new Vector3(1,.075,-.8).project(camera);
  const ray=new Raycaster();
  ray.setFromCamera(new Vector2(onScreen.x,onScreen.y),camera);
  const picked=ray.ray.intersectPlane(new Plane(new Vector3(0,1,0),-.075),new Vector3());
  assert.ok(picked.distanceTo(new Vector3(1,.075,-.8))<1e-7);
  const intoScene=new Vector3(Math.cos(view.screenForward),0,-Math.sin(view.screenForward));
  const awayFromWolf=traveler.root.position.clone().sub(eye); awayFromWolf.y=0;
  assert.ok(intoScene.dot(awayFromWolf.normalize())>.9999);
});

test('crossing below the airborne observer retains the horizon and a finite bearing',()=>{
  const {eye,traveler,view}=rig('car');
  view.update(traveler,1.2,1/60);
  const oldBearing=view.screenForward;
  eye.set(0,5.4,0);
  const camera=view.update(traveler,1.2,1/60);
  const cameraRight=new Vector3(1,0,0).applyQuaternion(camera.quaternion);
  assert.ok(Math.abs(cameraRight.y)<1e-7);
  assert.equal(view.screenForward,oldBearing);
  assert.ok(camera.matrixWorld.elements.every(Number.isFinite));
  view.reset();
  eye.set(0,2,-3);
  view.update(traveler,1.2,1/60);
  assert.ok(Math.abs(view.screenForward-oldBearing)>3);
});
