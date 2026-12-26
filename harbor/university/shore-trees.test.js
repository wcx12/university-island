import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Scene, OrthographicCamera, PerspectiveCamera, Vector3} from 'three';
import {addAutumnCampus} from './autumn-campus.js';
import {gradeAutumnCrowns,fansPerFork} from './crown-detail.js';
import {addLakeWillows} from './lake-willows.js';
import {createCampusTrees} from './campus-trees.js';
import {batchStatic} from '../batch.js';
import {appendWell,wellRadius} from './tree-well.js';

function garden(t){
  const previous=globalThis.document;
  const context=new Proxy({}, {get:(target,k)=>target[k]??(()=>{})});
  globalThis.document={createElement:()=>({getContext:()=>context})};
  t.after(()=>{if(previous)globalThis.document=previous;else delete globalThis.document;});
  const scene=new Scene(),root=new Group();
  scene.add(root);
  return {scene,root,obstacles:[],isLand:()=>true,roadDistance:()=>5,ground:{heightAt:()=>.018},
    group(parent){const g=new Group();parent.add(g);return g;}};
}
function verify(g){
  const {position,normal,uv}=g.attributes;
  assert.equal(position.count,normal.count);
  if(uv)assert.equal(uv.count,position.count);
  assert.ok(Array.from(position.array).every(Number.isFinite));
  if(g.index)assert.ok(g.index.array.every(i=>i<position.count));
  const n=new Vector3();
  let min=Infinity;
  for(let i=0;i<normal.count;i++)min=Math.min(min,n.fromBufferAttribute(normal,i).length());
  assert.ok(min>.97,'Every trunk and leaf needs a defined unit normal');
}
test('The four lake willows keep their footprints, share the bark and have draping foliage',t=>{
  const kit=garden(t);
  addLakeWillows(kit);
  assert.deepEqual(kit.obstacles.map(o=>[o.x,o.z,o.halfX,o.halfZ]),[
    [23.3,-68,.28,.28],[48.5,-67.8,.28,.28],[55.5,-84.8,.28,.28],[32.8,-89.1,.28,.28]]);
  batchStatic(kit.root,64);
  let leaves=0;
  const sheets=new Set();
  for(const m of kit.root.children.filter(n=>n.isMesh)){
    verify(m.geometry);
    if(m.material.transparent)continue;
    sheets.add(m.material.map);
    assert.equal(m.material.roughness,1);
    if(m.material.alphaTest){
      leaves++;
      m.geometry.computeBoundingBox();
      const {min,max}=m.geometry.boundingBox;
      assert.ok(min.y<1.35 && max.y>4,'Drapes reach below the raised forks');
    }
  }
  assert.equal(sheets.size,2);
  assert.ok(leaves>0);
});

test('Reading gardens share lake foliage without moving a single bank willow or duplicating obstacles',t=>{
  const kit=garden(t);
  addLakeWillows(kit);
  const lake=kit.root.children.slice(),obstacles=kit.obstacles.slice();
  kit.root.clear();
  kit.obstacles.length=0;
  kit.readingWillows=[[-36,-46,3.26,.53],[-46,-46,3.18,1.93],[-50,0,3.04,.16],[111,14,3.42,2.19]];
  addLakeWillows(kit);
  const trees=kit.root.children;
  assert.equal(trees.length,8);
  assert.deepEqual(kit.obstacles,obstacles);
  const sheet=trees[0].getObjectByName('North Lake · willow curtains').material;
  for(const [i,tree] of trees.entries()){
    const bank=i<4;
    const mesh=tree.getObjectByName((bank?'North Lake':'Reading garden')+' · willow curtains');
    assert.equal(mesh.material,sheet);
    assert.equal(mesh.geometry.index.count/3,9*16*(bank?8:6));
    tree.traverse(m=>{if(m.geometry)verify(m.geometry);});
    if(bank){
      assert.deepEqual(tree.position,lake[i].position);
      for(const [k,node] of lake[i].children.entries()){
        const original=node.geometry.attributes;
        for(const id of Object.keys(original))assert.deepEqual(tree.children[k].geometry.attributes[id].array,original[id].array);
      }
    }
  }
});

test('Roadside planting keeps its sites, batches into shared materials and limits geometry',t=>{
  const kit=garden(t),sites=[];
  addAutumnCampus(kit,(x,z)=>sites.push([x,z]));
  assert.equal(sites.length,61);
  assert.deepEqual(kit.obstacles.map(o=>[o.x,o.z]),sites);
  batchStatic(kit.root);
  const groups=kit.root.children.filter(n=>n.isMesh);
  assert.ok(groups.length<=5);
  let triangles=0;
  for(const m of groups){
    verify(m.geometry);
    triangles+=(m.geometry.index?.count??m.geometry.attributes.position.count)/3;
    if(m.material.alphaTest)assert.ok(m.material.emissiveIntensity<.1);
  }
  assert.ok(triangles<2100*sites.length);
});

test('Tree grates fit level courts, never a grass verge, crossing ramp or narrow kerb',()=>{
  const court=(edge,fall=0)=>({heightAt:(x,z)=>x>edge?0:.079+fall*z});
  assert.equal(wellRadius(court(10),0,0,0,.36),0);
  assert.equal(wellRadius(court(10),0,0,.13,.36),0);
  assert.equal(wellRadius(court(.40),0,0,.079,.36),0);
  assert.equal(wellRadius(court(10,.04),0,0,.079,.36),0);
  assert.equal(wellRadius(court(.515),0,0,.079,.36),.495);
  const r=wellRadius(court(10),0,0,.079,.36);
  const p=[],c=[];appendWell(p,c,r,.079);
  assert.equal(p.length,c.length);
  assert.ok(p.length<=9*360);
  for(let i=0;i<p.length;i+=3){
    assert.ok(Math.hypot(p[i],p[i+2])<=r+.00001);
    assert.ok(p[i+1]>.079 && p[i+1]<=.0941);
  }
});

test('Grove detail follows the existing zoom hysteresis with finite normals at both levels',t=>{
  const {scene}=garden(t),grove=createCampusTrees(scene);
  for(const [i,kind] of ['pine','willow','poplar','maple'].entries())grove.add(2+i*8,0,5,6,kind);
  grove.finish();
  const lod=scene.getObjectByName('Campus grove'),mesh=scene.getObjectByName('Campus trees');
  const cam=new OrthographicCamera(-40,40,40,-40);
  lod.update(cam);
  const far=mesh.geometry;
  verify(far);
  cam.zoom=2;lod.update(cam);
  const near=mesh.geometry;
  verify(near);
  assert.ok(near.index.count>far.index.count);
  cam.zoom=1.18;lod.update(cam);
  assert.equal(mesh.geometry,near);
  cam.zoom=1;lod.update(cam);
  assert.equal(mesh.geometry,far);
});

test('Autumn grades retain a spray on every fork and reuse the close-up buffers on both sides of each threshold',t=>{
  const kit=garden(t);
  addAutumnCampus(kit,()=>{});
  batchStatic(kit.root,64);
  const before=new Map();
  kit.root.traverse(m=>{
    if(m.material?.userData?.autumnSprays)before.set(m,m.geometry.index.array.slice());
  });
  assert.ok(before.size>=2);
  gradeAutumnCrowns(kit.scene);
  const iso=width=>new OrthographicCamera(-width/2,width/2,width/2,-width/2);
  const camera=new PerspectiveCamera();
  let branches=0;
  for(const [m,previous] of before){
    const lod=m.parent,g=m.geometry,count=g.index.count;
    assert.ok(lod.isLOD);
    assert.equal(count%(fansPerFork*12),0);
    const block=count/fansPerFork;
    branches+=block/12;
    for(let i=0;i<count;i+=12){
      const offset=(i%block)*fansPerFork+Math.floor(i/block)*12;
      assert.deepEqual(g.index.array.subarray(i,i+12),previous.subarray(offset,offset+12));
    }
    for(const [span,fans] of [[16,fansPerFork],[69,9],[64,9],[137,6],[110,6],[108,9],[55,fansPerFork]]){
      lod.update(iso(span));
      assert.equal(g.drawRange.count,block*fans);
      assert.equal(m.geometry,g);
    }
    camera.position.copy(g.boundingSphere.center);
    camera.position.z+=g.boundingSphere.radius+160;
    camera.updateMatrixWorld();lod.update(camera);
    assert.equal(g.drawRange.count,block*6);
    camera.position.z-=155;camera.updateMatrixWorld();lod.update(camera);
    assert.equal(g.drawRange.count,count);
  }
  assert.equal(branches,61*19);
});
