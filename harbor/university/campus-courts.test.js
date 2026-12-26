import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {courts,courtGeometry,beds,paveCourts} from './campus-courts.js';
import {createCampusGround} from './ground.js';
import {routes,squaredDistance} from './geography.js';
import {batchStatic} from '../batch.js';

function sample(){
  const root=new THREE.Group(),ground=createCampusGround();
  const surfaces={pavers:color=>new THREE.MeshStandardMaterial({color,map:new THREE.Texture()})};
  paveCourts({root,ground,surfaces});
  return {root,ground};
}

test('Courtyard edges meet the pavement behind the gutter, never the painted cycle lane',()=>{
  const nearby=routes.filter(r=>r.kind==='paved').flatMap(({points})=>points.slice(1).map((b,i)=>[points[i],b]))
    .filter(([[x,z]])=>x>0&&x<75&&z>-64&&z<18);
  let gap=Infinity;
  for(const court of courts){
    const {index,attributes:{position:p,normal:n}}=courtGeometry(court);
    const y=court.rect[4]??.079;
    for(let i=0;i<index.count;i+=3){
      const [a,b,c]=[0,1,2].map(j=>index.getX(i+j));
      if(n.getY(a)>.99){
        for(const k of [a,b,c])assert.ok(Math.abs(p.getY(k)-y)<.000001);
        continue;
      }
      assert.ok(Math.abs(n.getY(a))<1e-5);
      if(p.getY(a)<0||p.getY(b)<0)continue;
      // March along the top rim, including the inside of each bend.
      const dx=p.getX(b)-p.getX(a),dz=p.getZ(b)-p.getZ(a);
      const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.12));
      for(let j=0;j<=steps;j++){
        const x=p.getX(a)+dx*j/steps,z=p.getZ(a)+dz*j/steps;
        for(const [u,v] of nearby)gap=Math.min(gap,squaredDistance(x,z,u,v));
      }
    }
  }
  assert.ok(Math.sqrt(gap)>3.05,'closest edge '+Math.sqrt(gap));
});

test('The original entrances, raised landings and tree wells keep their walking heights',()=>{
  const {ground}=sample();
  for(const [x,z,height] of [[13,6.7,.079],[12.45,10,.074],[16,-30,.085],[35,-23.3,.079],[33.4,-46,.079],
    [32.1,-51.6,.079],[36.4,-39.2,.079],[22.95,-30.3,.085],[20.55,6.3,.079]]){
    assert.ok(Math.abs(ground.heightAt(x,z)-height)<1e-6,'ground at '+[x,z]);
  }
  for(const [x,z] of [[31.22,-37.99],[32.02,-37.55],[54.31,-32.06]]){
    assert.equal(ground.heightAt(x,z),0,'cycle lane at '+[x,z]);
  }
  for(const [x,z] of beds)assert.ok(ground.heightAt(x,z)>.078,'flower bed '+[x,z]);
});

test('Baked recesses and stone skirts use one shared atlas and a bounded mesh',()=>{
  const {root}=sample();
  const mat=root.children[0].material;
  let triangles=0;
  for(const {material,geometry} of root.children){
    assert.equal(material,mat);
    const {normal,color,position,uv}=geometry.attributes;
    assert.equal(color.count,position.count);assert.equal(uv.count,position.count);
    for(let i=0;i<position.count;i++){
      assert.ok(Math.abs(new THREE.Vector3().fromBufferAttribute(normal,i).length()-1)<1e-5);
      assert.ok(color.getX(i)>.38&&color.getX(i)<=1);
      if(normal.getY(i)>.99){
        assert.equal(uv.getX(i),position.getX(i));assert.equal(uv.getY(i),-position.getZ(i));
      }
    }
    triangles+=geometry.index.count/3;
  }
  assert.ok(triangles<=1500);
  batchStatic(root,64);
  assert.equal(root.children.length,2,'one batch per occupied cell');
  assert.ok(root.children.every(m=>m.material.map===mat.map&&m.geometry.attributes.color));
});
