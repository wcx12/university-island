import assert from 'node:assert/strict';
import {test} from 'node:test';
import {Group, Vector3} from 'three';
import {createFollowCamera} from './follow-camera.js';
import {heroHash,heroShot} from './hero-links.js';

const level={yaw:0,pitch:0};
function player(mode='walk') { return {root:new Group(),mode}; }
test('follow keeps the head and the contact point on screen as the camera orbits',()=>{
  const view=createFollowCamera([]);
  for(const mode of ['walk','bike','car']) {
    const subject=player(mode);
    subject.root.position.set(12,.12,-8);
    for(const ratio of [320/690,1,16/9,2.2]) for(const yaw of [0,Math.PI/2,Math.PI,-Math.PI/2]) {
      const camera=view.update(subject,ratio,.016,true,{yaw,pitch:0});
      for(const h of [0,mode==='car'?1.6:2.4]) {
        const point=subject.root.position.clone();
        point.y+=h;
        point.project(camera);
        if (h===0 && ratio<.55) assert.ok(point.y>-.45,'shoes must clear portrait action tray');
        assert.ok(Math.abs(point.x)<.01 && Math.abs(point.y)<.9 && Math.abs(point.z)<1);
      }
      if(mode!=='walk') for(const x of [-1.36,1.36]) {
        const p=subject.root.position.clone().add(new Vector3(x,.65,0)).project(camera);
        assert.ok(Math.abs(p.x)<.92);
      }
    }
  }
});
test('short touch screens fit the walking rig above the on-site action card',()=>{
  const view=createFollowCamera([]),subject=player();
  for (const [w,h,top] of [[320,568,358],[360,720,510],[390,844,630]]) {
    const camera=view.update(subject,w/h,.016,true,level,h);
    const feet=(1-new Vector3().project(camera).y)*h/2;
    const crown=(1-new Vector3(0,2.4,0).project(camera).y)*h/2;
    assert.ok(feet<=top-9 && crown>91,'keep the whole silhouette between the controls');
  }
});

test('walls shorten the sightline immediately and the camera eases back out',()=>{
  const view=createFollowCamera([{x:-3,z:0,halfX:.45,halfZ:2}]),subject=player();
  const lens=view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x>-2.55 && lens.position.x<-2 && lens.position.y>4);
  subject.root.position.z=4;
  view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x>-3);
  for(let i=0;i<70;i++) view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x<-5);
  subject.root.position.z=0;
  view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x>-2.55);
});
test('open passages, angle wraparound and resetting after teleport do not spin the camera',()=>{
  const view=createFollowCamera([{x:3,z:0,halfX:1,halfZ:2,blocksCircle:()=>false}]),subject=player('bike');
  subject.root.rotation.y=Math.PI-.02;
  const lens=view.update(subject,1,.016,false,level);
  subject.root.rotation.y=-Math.PI+.02;
  view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x>5 && Math.abs(lens.position.z)<.15);
  view.reset();
  subject.root.rotation.y=0;
  view.update(subject,1,.016,false,level);
  assert.ok(lens.position.x< -5);
});
test('full and close-up links round-trip with all travel modes and retain old portrait links',()=>{
  for(const mode of ['walk','bike','car']) for(const portrait of [false,true]) {
    assert.deepEqual(heroShot(heroHash(mode,portrait)),{mode,portrait});
  }
  assert.equal(heroHash('walk',true),'#protagonist-portrait');
  assert.equal(heroShot('#protagonist-car-extra'),null);
});

test('tilting up reveals the science roof and centering restores the walking lens',()=>{
  const view=createFollowCamera([]),subject=player();
  const camera=view.update(subject,16/9,.016,true,level);
  const normal=camera.position.clone(), roof=new Vector3(12,11,0);
  assert.ok(roof.clone().project(camera).y>1);
  view.update(subject,16/9,.016,true,{yaw:0,pitch:.8});
  assert.ok(camera.position.y>.5 && roof.project(camera).y<.92);
  assert.ok(new Vector3().project(camera).y>-.93);
  view.update(subject,16/9,.016,true,level);
  assert.equal(camera.fov,49);
  assert.ok(camera.position.distanceTo(normal)<1e-6);
});
