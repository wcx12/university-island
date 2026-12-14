import assert from 'node:assert/strict';
import test from 'node:test';
import {Group, OrthographicCamera, PerspectiveCamera, Vector3} from 'three';
import {createHeroCockpit} from './hero-cockpit.js';
import {createHeroTorso, portraitLean} from './hero-torso.js';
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

test('both jacket fronts lift with the lap while the spine and standing collar remain fixed',()=>{
  const standing=createHeroTorso(), riding=createHeroTorso();
  const hem=riding.children.filter(mesh=>mesh.userData.seatedHem);
  assert.ok(hem.length);
  const lifted=new Set();
  for(const mesh of hem) {
    const {position}=mesh.geometry.attributes;
    const point=new Vector3();
    mesh.morphTargetInfluences[0]=1;
    for(let i=0;i<position.count;i++) {
      const x=position.getX(i), y=position.getY(i), z=position.getZ(i);
      mesh.getVertexPosition(i,point);
      if (x<-.10 || y>.30) assert.equal(point.y,y);
      if (x>.10 && y<.075 && Math.abs(z)>.05) {
        assert.ok(point.y-y>.060);
        lifted.add(Math.sign(z));
      }
    }
  }
  assert.equal(lifted.size,2);
  assert.ok(standing.children.filter(mesh=>mesh.userData.seatedHem)
    .every(mesh=>mesh.morphTargetInfluences[0]===0),'riding must not bend the walking copy');
});

test('the sun lights a continuous back panel across the spine',()=>{
  const shell=createHeroTorso().children.find(m=>m.userData.seatedHem && !m.material.metalness);
  const {attributes:{position,normal},index}=shell.geometry;
  const edges=new Map();
  for(let k=0;k<index.count;k+=3) {
    for(let j=0;j<3;j++) {
      const a=index.getX(k+j), b=index.getX(k+(j+1)%3);
      if(Math.abs(position.getZ(a))>1e-6 || position.getX(a)>-.14 ||
          position.getY(a)<.20 || position.getY(a)>.36) continue;
      if(!edges.has(a)) edges.set(a,new Set());
      edges.get(a).add(Math.sign(position.getZ(b)));
    }
  }
  // A shared centre vertex takes its normal from both sides of the coat.
  const spine=[...edges].filter(([,sides])=>sides.has(1)&&sides.has(-1));
  assert.ok(spine.length>0);
  for(const [i] of spine) assert.ok(normal.getX(i)<-.80);
});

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

test('tilting the portrait moves the jaw joint while the collar and the rider stay put',()=>{
  const models=createTravelModels();
  const neck=models.walk.getObjectByName('Hero neck');
  const rider=models.bike.getObjectByName('Hero neck');
  const {position}=neck.geometry.attributes;
  const atRest=new Vector3(), tilted=new Vector3();
  let collar=0, jaw=0;
  neck.morphTargetInfluences[0]=1;
  for (let i=0;i<position.count;i++) {
    atRest.fromBufferAttribute(position,i);
    neck.getVertexPosition(i,tilted);
    const dz=tilted.z-atRest.z;
    assert.ok(dz>=-1e-6 && dz<=portraitLean+1e-6);
    if (atRest.y<.59) {
      collar++;
      assert.ok(atRest.distanceTo(tilted)<1e-6);
    }
    if (atRest.y>.72) {
      jaw++;
      assert.ok(Math.abs(dz-portraitLean)<1e-6);
    }
  }
  assert.ok(collar && jaw);
  assert.equal(rider.morphTargetInfluences[0],0);
});
