import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry, Mesh, MeshBasicMaterial, OrthographicCamera, PerspectiveCamera, Scene} from 'three';
import {detailInCell,evaluatePhoto,photoCrop,visiblePhotoDetails} from './photo-landmarks.js';

const stop = {id:'grill', x:0, z:0};
function view(camera, scene, width=720, height=480) {
  camera.updateMatrixWorld();
  scene.updateMatrixWorld();
  return visiblePhotoDetails({stop,camera,scene,width,height});
}

test('the landmark must appear in the photograph, in front of opaque scenery', () => {
  for (const camera of [new PerspectiveCamera(52,1.5,.1,100), new OrthographicCamera(-5,5,3.3,-3.3,.1,100)]) {
    const scene = new Scene();
    camera.position.set(-5.75,2,7);
    camera.lookAt(-5.75,3.4,.12);
    assert.ok(view(camera,scene).length >= 2);
    camera.lookAt(-5.75,-8,5);
    assert.equal(view(camera,scene).length,0);
    camera.lookAt(-5.75,3.4,.12);
    const wall = new Mesh(new BoxGeometry(4,5,.1),new MeshBasicMaterial());
    wall.position.set(-5.75,3,4);
    scene.add(wall);
    assert.equal(view(camera,scene).length,0);
    wall.visible=false;
    assert.ok(view(camera,scene).length >= 2);
  }
});

test('aim uses the actual crop and cell boundaries accept either neighbour', () => {
  assert.deepEqual(photoCrop(960,480),{x:120,y:0,w:720,h:480});
  assert.deepEqual(photoCrop(600,600),{x:0,y:86,w:600,h:400});
  assert.equal(detailInCell([{u:.335,v:.5}],3),true);
  assert.equal(detailInCell([{u:.335,v:.5}],4),true);
  assert.equal(detailInCell([{u:.8,v:.15}],3),false);
  assert.equal(detailInCell([{u:.8,v:.15}],3,4),true);
  assert.equal(detailInCell([{u:.9,v:.9}],15,4),true);
  const camera=new OrthographicCamera(-10,10,2,-2,.1,100);
  camera.position.set(0,3.4,10);
  camera.lookAt(0,3.4,0);
  assert.equal(view(camera,new Scene(),2000,400).length,0,'off-crop target is outside the print');
});

test('A normal clue still matches its sign when one requested chimney is hidden',()=>{
  const camera=new OrthographicCamera(-4,4,3,-3,.1,60),scene=new Scene();
  camera.position.set(-3.8,3.95,10);
  camera.lookAt(-3.8,3.95,0);camera.updateMatrixWorld();
  const subject={stop,camera,scene,width:960,height:720};
  const first=evaluatePhoto(subject);
  assert.deepEqual(first.copies,['flame','vents']);
  const obstruction=new Mesh(new BoxGeometry(1,1,.1),new MeshBasicMaterial());
  obstruction.position.set(-1.54,5.8,2);scene.add(obstruction);scene.updateMatrixWorld();
  const next=evaluatePhoto(subject);
  assert.deepEqual(next.points,first.points);
  assert.deepEqual(next.copies,['flame']);
  assert.deepEqual(evaluatePhoto(subject,'vents'),{points:[],copies:[]});
  obstruction.visible=false;
  assert.ok(evaluatePhoto(subject,'vents').points.length>1);
});
