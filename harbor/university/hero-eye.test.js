import assert from 'node:assert/strict';
import test from 'node:test';
import { Group, Vector3 } from 'three';
import { createTravelModels } from './travel-models.js';
import { createHeroCockpit } from './hero-cockpit.js';
import { createFirstPersonCamera } from './first-person-camera.js';
import { lookAtPortraitLens, createHeroHead, getHeroEyePosition, heroLook, poseHeroHead, setHeroSmile } from './hero-head.js';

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

test('a blink lifts the lower lid and closes the upper lid without moving the camera', () => {
  const head=createHeroHead(), other=createHeroHead();
  const eyes=head.getObjectByName('hero-eyes');
  const lids=head.getObjectByName('hero-lids-and-ears');
  const {position}=lids.geometry.attributes;
  const [closed]=lids.geometry.morphAttributes.position;
  const anchor=renderedEyeMidpoint(head);
  for (const side of [-1,1]) {
    let raised=0, lowered=0;
    for (let i=0;i<position.count;i++) {
      if (position.getZ(i)*side<=0) continue;
      const delta=closed.getY(i)-position.getY(i);
      if (delta>.003) raised++;
      if (delta<-.008) lowered++;
    }
    assert.ok(raised>0 && lowered>0);
  }
  for (const fraction of [0,.4,.9,1,.5,0]) {
    poseHeroHead(head,fraction,2.1);
    assert.equal(eyes.morphTargetInfluences[0],fraction);
    assert.equal(lids.morphTargetInfluences[0],fraction);
    assert.equal(eyes.visible,fraction!==1);
    assert.ok(getHeroEyePosition(head,new Vector3()).distanceTo(anchor)<1e-6);
    assert.equal(other.getObjectByName('hero-eyes').morphTargetInfluences[0],0);
  }
});

test('a greeting lifts both corners and cheeks without moving the eyes or another rider', () => {
  const head=createHeroHead(), rider=createHeroHead();
  const anchor=renderedEyeMidpoint(head);
  setHeroSmile(head,1);
  poseHeroHead(head,.62,2);
  for(const name of ['hero-face','hero-lids-and-ears']) {
    const mesh=head.getObjectByName(name);
    const {position}=mesh.geometry.attributes;
    const point=new Vector3(), lifted=new Set();
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
      mesh.getVertexPosition(i,point);
      if(x>.11 && Math.abs(z)>.044 && Math.abs(z)<.062 && Math.abs(y-.083)<.006) {
        assert.ok(point.y>y+.004);
        lifted.add(Math.sign(z));
      }
      if(y>.275) assert.equal(point.y,y);
    }
    assert.equal(lifted.size,2);
    assert.equal(rider.getObjectByName(name).morphTargetInfluences[1],0);
  }
  assert.ok(renderedEyeMidpoint(head).distanceTo(anchor)<1e-6);
  setHeroSmile(head,0);
  assert.deepEqual(head.getObjectByName('hero-lids-and-ears').morphTargetInfluences,[.62,0]);
});

test('resting gaze leads the head into two opposite glances, then returns forward', () => {
  for (const offset of [0,7.6,15.2]) {
    assert.ok(heroLook(offset+1.88)>heroLook(offset+1.88,.10));
    assert.equal(heroLook(offset+2),1);
    assert.equal(heroLook(offset+3),0);
    assert.equal(heroLook(offset+5),-1);
    assert.equal(heroLook(offset+6),0);
  }
});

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

test('the orbiting studio lens only draws a glance in front of the face',()=>{
  const head=createHeroHead();
  const original=renderedEyeMidpoint(head);
  const shader={uniforms:{},vertexShader:'',fragmentShader:''};
  head.getObjectByName('hero-eyes').material.onBeforeCompile(shader);
  const gaze=shader.uniforms.heroGaze.value;
  lookAtPortraitLens(head,new Vector3(5,.2,2),0);
  assert.ok(gaze.x>.003);
  lookAtPortraitLens(head,new Vector3(4,1,-2),0);
  assert.ok(gaze.x<-.003 && gaze.y>0);
  lookAtPortraitLens(head,new Vector3(-4,0,-2),0);
  assert.equal(gaze.length(),0);
  assert.ok(original.distanceTo(renderedEyeMidpoint(head))<1e-6);
});
