import test from 'node:test';
import assert from 'node:assert/strict';
import {Group, Mesh, BoxGeometry, MeshStandardMaterial, Vector3, DoubleSide} from 'three';
import {stoneTrim} from './cut-stone.js';
import {bookshopAwning, shopShelves} from './bookshop.js';

function mockBuilder(){
  const box=new BoxGeometry(),metal=new MeshStandardMaterial({metalness:.81});
  function build(parent,x,y,z,w,h,d,c,ry){
    const mesh=new Mesh(box,metal);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    mesh.rotation.y=ry;
    parent.add(mesh);
    return mesh;
  }
  return {box,metal,build};
}
function extents(g){
  g.computeBoundingBox();
  return g.boundingBox.getSize(new Vector3()).toArray().map(s=>Number(s.toFixed(5)));
}

test('Cut stone preserves every construction axis and only modifies specified finishes',()=>{
  const parent=new Group(),kit=mockBuilder();
  const clad=stoneTrim(kit.build,['#e5cfb5']);
  const metal=clad(parent,1,2,3,4,5,6,'rail',.25);
  assert.equal(metal.material,kit.metal);
  assert.equal(metal.geometry,kit.box);
  assert.deepEqual(metal.scale.toArray(),[4,5,6]);
  const place=(...dims)=>clad(parent,1,2,3,...dims,'#e5cfb5',-.5);
  for(const dims of [[6,.26,.32],[.79,4,.42],[1.4,.51,3.7],[.06,.37,.05],[.5,.5,.5]]){
    const first=place(...dims),next=place(...dims);
    assert.equal(first.geometry,next.geometry);
    assert.equal(first.material,next.material);
    assert.ok(first.material.roughness>.95);
    assert.ok(first.material.map.generateMipmaps);
    assert.equal(first.rotation.y,-.5);
    assert.deepEqual(first.position.toArray(),[1,2,3]);
    assert.deepEqual(first.scale.toArray(),[1,1,1]);
    assert.deepEqual(extents(first.geometry),dims);
    const {position,normal,uv}=first.geometry.attributes;
    assert.equal(position.count,uv.count);
    assert.ok(uv.array.every(Number.isFinite));
    for(let i=0;i<normal.count;i++){
      const n=new Vector3().fromBufferAttribute(normal,i);
      assert.ok(Math.abs(n.length()-1)<1e-5);
      assert.ok(n.dot(new Vector3().fromBufferAttribute(position,i))>0,'Caps and side faces point outwards');
    }
  }
  assert.deepEqual(extents(kit.box),[1,1,1]);
});

test('The striped awning stays above the door and its underside remains visible',()=>{
  const g=new Group();
  bookshopAwning(g);
  const [awning]=g.children;
  assert.equal(g.children.length,1);
  assert.equal(awning.material.side,DoubleSide);
  assert.equal(awning.material.roughness,1);
  const geo=awning.geometry;
  const [width]=extents(geo);
  assert.ok(width<15.4 && width>14.9);
  assert.ok(geo.boundingBox.min.y>2.4);
  assert.ok(geo.boundingBox.max.z<2.32);
  assert.ok(geo.index.count/3<=2200);
  assert.ok(geo.attributes.normal.array.every(Number.isFinite));
});

test('All bookshelves reuse one atlas at all distances',t=>{
  const old=globalThis.document;
  const ctx={fillRect(){},createLinearGradient:()=>({addColorStop(){}})};
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  t.after(()=>{if(old)globalThis.document=old;else delete globalThis.document;});
  const shelve=shopShelves(),group=new Group();
  for(let j=0;j<16;j++)shelve(group,0,.447+.49*(j%4));
  assert.ok(group.children.length>=160 && group.children.length<280);
  assert.equal(new Set(group.children.map(b=>b.material)).size,1);
  const covers=new Set(group.children.map(b=>b.geometry));
  assert.ok(covers.size<=24 && covers.size>=16);
  for(const b of group.children){
    assert.ok(b.position.y-b.scale.y/2>.44);
    assert.ok(b.position.y+b.scale.y/2<2.35);
    assert.ok(Math.abs(b.position.x)+b.scale.x/2<.965);
  }
  for(const g of covers){
    const {uv,normal}=g.attributes;
    assert.ok(uv.array.every(x=>x>=0 && x<=1));
    for(let j=0;j<uv.count;j++)assert.equal(uv.getX(j)>504/512,Math.abs(normal.getY(j))===1);
  }
  const seminar=new Group();
  shopShelves()(seminar,0,.447);
  assert.ok(seminar.children.length>8);
  for(const [i,book] of seminar.children.entries()){
    const original=group.children[i];
    assert.equal(book.material,original.material);
    assert.equal(book.geometry,original.geometry);
    assert.deepEqual(book.position,original.position);
    assert.deepEqual(book.scale,original.scale);
  }
});
