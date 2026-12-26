import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {batchStatic} from './batch.js';

const point=()=>new THREE.Vector3();
const close=(a,b)=>assert.ok(a.distanceTo(b)<.00001,`${a.toArray()} != ${b.toArray()}`);

test('indexed batches preserve world-space surface points, normals and winding under a mirrored nested root',()=>{
  const world=new THREE.Group(), root=new THREE.Group(), joint=new THREE.Group();
  world.position.x=9; root.position.set(-1,3,4); root.scale.set(1,-2,1);
  root.rotation.y=.64; joint.rotation.x=-.3; joint.scale.set(-3,1,2);
  world.add(root); root.add(joint);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(),new THREE.MeshStandardMaterial({color:'#a88b76'}));
  mesh.position.z=2; joint.add(mesh); world.updateMatrixWorld();
  const {position,normal}=mesh.geometry.attributes;
  const before=point().fromBufferAttribute(position,0).applyMatrix4(mesh.matrixWorld);
  const n=point().fromBufferAttribute(normal,0).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld));
  batchStatic(root);
  const result=root.children.find(o=>o.isMesh);
  world.updateMatrixWorld();
  assert.equal(result.geometry.attributes.position.count,24);
  assert.equal(result.geometry.index.count,36);
  assert.deepEqual(Array.from(result.geometry.index.array.slice(0,3)),[0,1,2]);
  close(point().fromBufferAttribute(result.geometry.attributes.position,0).applyMatrix4(result.matrixWorld),before);
  close(point().fromBufferAttribute(result.geometry.attributes.normal,0).applyNormalMatrix(new THREE.Matrix3().getNormalMatrix(result.matrixWorld)),n);
  assert.equal(mesh.geometry.attributes.position.count,24);
});

test('diffuse tint batches by finish, textured signs cull by cell, and instanced or animated geometry stays in place',()=>{
  const root=new THREE.Group(), box=new THREE.BoxGeometry();
  const paint=new THREE.MeshStandardMaterial({roughness:.9});
  const secondPaint=paint.clone(); secondPaint.color.set('#ab7755');
  const brass=paint.clone(); brass.metalness=.8;
  const sign=new THREE.MeshBasicMaterial({map:new THREE.Texture()});
  for (const [mat,x] of [[paint,0],[secondPaint,1],[brass,2],[sign,1],[sign,99]]) {
    const part=new THREE.Mesh(box,mat); part.position.x=x; root.add(part);
  }
  const flowers=new THREE.InstancedMesh(box,paint,3);
  const morph=box.clone();
  morph.morphAttributes.position=[box.attributes.position.clone()];
  const lips=new THREE.Mesh(morph,paint);
  root.add(flowers,lips);
  batchStatic(root,16);
  assert.ok(root.children.includes(flowers) && root.children.includes(lips));
  const merged=root.children.filter(o=>o!==flowers && o!==lips);
  assert.equal(merged.length,4);
  const painted=merged.find(o=>o.material.roughness===.9 && o.material.metalness===0);
  assert.equal(painted.geometry.attributes.position.count,48);
  close(point().fromBufferAttribute(painted.geometry.attributes.color,24),point().fromArray(secondPaint.color.toArray()));
  const signs=merged.filter(o=>o.material.map===sign.map);
  assert.equal(signs.length,2);
  assert.ok(signs.every(o=>o.geometry.attributes.uv.count===24));
});

test('shared light atlases keep UVs and lamp gain, independent maps remain unbatched',()=>{
  const group=new THREE.Group(), glass=new THREE.PlaneGeometry(), day=new THREE.Texture();
  const lamp=new THREE.MeshStandardMaterial({map:day,emissiveMap:day,emissive:0xffcd90,emissiveIntensity:0});
  lamp.userData.lamplight=1.1;
  for(const x of [0,1,2,73]) {
    const m=new THREE.Mesh(glass,lamp);m.position.x=x;group.add(m);
  }
  const other=lamp.clone();other.emissiveMap=new THREE.Texture();
  const separate=new THREE.Mesh(glass,other);
  const glow=lamp.clone();glow.map=glow.emissiveMap=new THREE.Texture();glow.map.channel=1;
  const extraUV=new THREE.Mesh(glass,glow);
  group.add(separate,extraUV);
  batchStatic(group,64);
  assert.equal(group.children.length,4);
  assert.ok(group.children.includes(separate) && group.children.includes(extraUV));
  const windows=group.children.find(m=>m.geometry.attributes.position.count===12);
  assert.equal(windows.material.map,day);
  assert.equal(windows.material.emissiveMap,day);
  assert.equal(windows.material.emissiveIntensity,0);
  assert.equal(windows.material.userData.lamplight,1.1);
  assert.deepEqual([...windows.geometry.attributes.uv.array],Array(3).fill([...glass.attributes.uv.array]).flat());
});
