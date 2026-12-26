import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as geography from './geography.js';
import {createCampusGround} from './ground.js';
import {nearest,roadside,paveApproaches,stripes} from './street-approaches.js';

function survey(){
  const root=new THREE.Group(),ground=createCampusGround(),paint=[];
  const asphalt=new THREE.MeshStandardMaterial({map:new THREE.Texture()});
  const surfaces={asphalt,pavers:color=>new THREE.MeshStandardMaterial({color})};
  paveApproaches({...geography,ground,root,surfaces,polygon:(root,points,y,mat)=>paint.push({points,y,mat})});
  return {root,ground,paint,asphalt};
}

test('Gate, dining path and lakeside kerbs slope down before the existing stripes',()=>{
  const {ground,paint,asphalt}=survey();
  assert.equal(paint.length,28);
  for(const {points,y,mat} of paint){
    assert.equal(points.length,4);
    assert.equal(y,.068);
    assert.equal(mat.map,asphalt.map);
    assert.notEqual(mat,asphalt);
  }
  assert.equal(asphalt.color.getHex(),0xffffff);
  for(const [id,at] of stripes){
    const {points}=geography.routes[id],i=nearest(points,at);
    const p=roadside(points[i],i,points,1);
    for(const side of [-1,1]){
      const height=d=>ground.heightAt(p.x+side*d*p.nx,p.z+side*d*p.nz);
      assert.equal(height(0),0);
      assert.equal(height(2.6),0,'paint is not a stair');
      // The library is on the academic network and a gravel path joins
      // one side at the last crossing. Neither should get a second kerb.
      if(id===2||id===14&&side===-1)assert.equal(height(2.8),0);
      else {
        assert.ok(Math.abs(height(2.79)-.062)<.002);
        assert.ok(height(3.1)>height(2.82)&&height(3.9)>height(3.1));
      }
    }
  }
});

test('Stone follows the curve without folding at either lip or breaking batches',()=>{
  const {root}=survey(),[first]=root.children;
  const a=new THREE.Vector3(),b=a.clone(),c=a.clone();
  let triangles=0;
  for(const {geometry,material} of root.children){
    const {index,attributes:{position:p,normal:n,uv,color}}=geometry;
    triangles+=index.count/3;
    assert.equal(first.material,material);
    assert.equal(color.count,p.count);
    assert.equal(uv.count,p.count);
    for(let i=0;i<index.count;i+=3){
      a.fromBufferAttribute(p,index.getX(i));
      b.fromBufferAttribute(p,index.getX(i+1));
      c.fromBufferAttribute(p,index.getX(i+2));
      assert.ok(b.sub(a).cross(c.sub(a)).y>=-1e-6);
      assert.ok(c.fromBufferAttribute(n,index.getX(i)).length()>.99);
    }
  }
  assert.ok(triangles>100&&triangles<5000);
});
