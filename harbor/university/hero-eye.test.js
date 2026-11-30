import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { createTravelModels } from './travel-models.js';
import { createHeroCockpit } from './hero-cockpit.js';
import { createFirstPersonCamera } from './first-person-camera.js';

function renderedEyeMidpoint(head) {
  const eyes = head.getObjectByName('hero-eyes');
  const {position, uv} = eyes.geometry.attributes;
  const centre = new Vector3(), point = new Vector3();
  let count = 0;
  for (let i = 0; i < uv.count; i++) {
    if (uv.getX(i) !== .5 || uv.getY(i) !== .5) continue;
    centre.add(eyes.localToWorld(point.fromBufferAttribute(position,i)));
    count++;
  }
  assert.equal(count,2);
  return centre.multiplyScalar(.5);
}

test('first-person eyes stay on the animated walk and bicycle rigs after a world turn', () => {
  const models = createTravelModels();
  const traveler = new Group();
  traveler.position.set(7.8,.25,-13.6);
  traveler.rotation.y = .68;
  traveler.add(models.walk,models.bike);

  for (const mode of ['walk','bike']) {
    const head = models.getFirstPersonHead(mode);
    const anchor = () => models.getEyePosition(mode,new Vector3());
    const before = anchor();
    assert.ok(before.distanceTo(renderedEyeMidpoint(head)) < 1e-6);
    for (let i=0; i<25; i++) models.animate(mode,1/60,2.35,.6);
    const inMotion = anchor();
    assert.ok(inMotion.distanceTo(before) > .018);
    assert.ok(inMotion.distanceTo(renderedEyeMidpoint(head)) < 1e-6);
  }
  assert.notEqual(models.getFirstPersonHead('walk'),models.getFirstPersonHead('bike'));
});

test('the driving camera looks out from the driver and restores the head after the draw', () => {
  const chassis = new Group();
  const cockpit = createHeroCockpit(chassis);
  const car = {root:chassis, mode:'car', ...cockpit};
  const view = createFirstPersonCamera(car);
  const wheel = chassis.getObjectByName('Steering wheel');
  chassis.rotation.y = .7;
  cockpit.pose(.4,1/60,5);
  const camera = view.update(car,.48,1/60,false,{yaw:-.45,pitch:.12});
  assert.ok(camera.position.distanceTo(renderedEyeMidpoint(car.firstPersonHead)) < 1e-6);
  const direction = camera.getWorldDirection(new Vector3());
  assert.ok(Math.abs(Math.atan2(-direction.z,direction.x)-.25) < 1e-6);
  assert.throws(()=>view.render(()=>{
    assert.equal(car.firstPersonHead.visible,false);
    assert.equal(wheel.visible,true);
    throw new Error('interrupted draw');
  }), /interrupted draw/);
  assert.equal(car.firstPersonHead.visible,true);
  assert.ok(Number.isFinite(camera.projectionMatrix.determinant()));
});
