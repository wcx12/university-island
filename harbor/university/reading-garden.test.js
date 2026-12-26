import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,DoubleSide,Group,Mesh,MeshStandardMaterial,OrthographicCamera,
  PerspectiveCamera,Raycaster,Scene,Vector3} from 'three';
import {createCampusGround} from './ground.js';
import {batchStatic} from '../batch.js';
import {addReadingGarden,addSeatSlats} from './reading-garden.js';
import {gradePlanting} from './planting-detail.js';
import {plantBorder} from './perennial-borders.js';

test('The library bed follows its original ten sides and the foot survey follows the limestone, never the flowers',()=>{
  for(const scale of [.8,.82,.88,.95]){
    const root=new Group(),ground=createCampusGround();
    addReadingGarden({root,ground},-36,-46,scale);
    assert.equal(root.children.length,8);
    const seat=root.children[0];
    assert.equal(seat.material.roughness,1);
    assert.ok(Math.abs(ground.heightAt(-36,-46)-.399)<.001);
    for(let i=0;i<120;i++){
      const a=i*Math.PI/60;
      const distance=r=>ground.heightAt(-36+r*scale*Math.sin(a),-46+r*scale*Math.cos(a));
      assert.ok(Math.abs(distance(3.1)-.16)<.002);
      assert.equal(distance(3.82),0);
      assert.ok(distance(1.66)<.43);
    }
    let total=0;
    for(const {geometry:g} of root.children){
      total+=g.index.count/3;
      const {position,normal}=g.attributes;
      assert.equal(position.count,normal.count);
      assert.ok(g.index.array.every(i=>i<position.count));
      assert.ok(position.array.every(Number.isFinite));
      const n=new Vector3();
      for(let j=0;j<normal.count;j++)assert.ok(n.fromBufferAttribute(normal,j).length()>.98);
    }
    assert.ok(total<4750);
  }
});

test('Timber bevels preserve the lengths of the five seat boards, facing outward',()=>{
  const group=new Group();addSeatSlats(group);
  const mesh=group.children[0];
  mesh.updateMatrixWorld(true);
  mesh.geometry.computeBoundingBox();
  const {min,max}=mesh.geometry.boundingBox;
  assert.ok(Math.abs(max.x-min.x-1.75)<.001);
  const down=new Raycaster(new Vector3(.24,1.4,0),new Vector3(0,-1,0));
  const front=new Raycaster(new Vector3(.18,.815,1),new Vector3(0,0,-1));
  const hit=down.intersectObject(mesh)[0],back=front.intersectObject(mesh)[0];
  assert.ok(Math.abs(hit.point.y-.579)<.002&&hit.face.normal.y>.98);
  assert.ok(back.face.normal.z>.94);
  assert.ok(mesh.geometry.index.count/3<=700);
});

test('Distance changes drop whole plants, keep ungraded neighbours and reuse a single index buffer',()=>{
  const scene=new Scene(),root=new Group();
  scene.add(root);
  for(let i=0;i<3;i++)plantBorder(root,i*2,0,1.6,.69,0,i%2?'salvia':'gold',836+i,.4,true);
  const material=new MeshStandardMaterial({roughness:.94,side:DoubleSide});
  const cube=new Mesh(new BoxGeometry(),material);cube.receiveShadow=true;
  cube.position.x=5;root.add(cube);
  const total=root.children.reduce((n,m)=>n+m.geometry.index.count,0);
  const near=root.children.slice(0,3).reduce((s,o)=>{
    const bands=o.geometry.userData.detailBands;
    return s+bands.filter(b=>b[2]===0).reduce((a,b)=>a+b[1],0);
  },36);
  batchStatic(root);assert.equal(root.children.length,1);
  const g=root.children[0].geometry,reference=g.index.array,order=reference.slice().sort();
  gradePlanting(scene);
  const level=root.children[0];
  assert.equal(level.name,'Campus flowers');
  assert.deepEqual(g.index.array.slice().sort(),order);
  const camera=new OrthographicCamera(-50,50,50,-50,.1,150);
  level.update(camera);assert.equal(g.drawRange.count,near);
  assert.ok(near<total*.47);
  camera.top=43;camera.bottom=-43;level.update(camera);
  assert.equal(g.drawRange.count,near);
  camera.top=32;camera.bottom=-32;level.update(camera);
  assert.ok(g.drawRange.count>near&&g.drawRange.count<total);
  const eye=new PerspectiveCamera(49,1.6,.05,250);
  eye.position.set(0,1.67,5);eye.updateMatrixWorld(true);
  level.update(eye);assert.equal(g.drawRange.count,total);
  assert.equal(g.index.array,reference);
  eye.position.z=120;eye.updateMatrixWorld(true);level.update(eye);
  assert.equal(g.drawRange.count,near);
});
