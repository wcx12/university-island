import assert from 'node:assert/strict';
import test from 'node:test';
import { BoxGeometry, Group, Mesh, MeshStandardMaterial, Vector3 } from 'three';
import { architecturalOcclusion } from './architectural-occlusion.js';

test('a permanent overhead surface shades a reveal, a removable roof leaves its floor open',()=>{
  const district=new Group(),plot=new Group(),cutaway=new Group();
  district.add(plot);plot.add(cutaway);
  const slab=new Mesh(new BoxGeometry(4,.36,4),new MeshStandardMaterial());
  slab.position.set(-8,.99,3);plot.add(slab);
  const roof=slab.clone();roof.position.x=8;cutaway.add(roof);
  const at=architecturalOcclusion(district,[cutaway]),up=new Vector3(0,1,0);
  assert.ok(at(-8,0,3,up)<.95);
  assert.equal(at(8,0,3,up),1);
  assert.equal(at(-8,1.22,3,up),1);
  assert.equal(at(80,0,80,up),1);
  slab.geometry.dispose();slab.material.dispose();
});
