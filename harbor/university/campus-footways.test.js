import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import * as geo from './geography.js';
import {createCampusGround} from './ground.js';
import {buildFootways,walkingStreets} from './campus-footways.js';

const ground=createCampusGround();
const root=new THREE.Group();
buildFootways({...geo,ground,root},()=>{});
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);

test('both sides of every marked crossing slope down to the roadway',()=>{
  let crossings=0;
  for(const walk of walkingStreets) {
    const {points}=geo.routes.find(r=>r.kind==='paved' && distance(r.points[0],walk.from)<.1 &&
      (!walk.to || distance(r.points.at(-1),walk.to)<.1));
    for(const cut of walk.cuts??[]) {
      crossings++;
      const i=points.reduce((j,p,i)=>distance(p,cut)<distance(points[j],cut)?i:j,0);
      const [x,z]=points[i],a=points[i-1],b=points[i+1];
      const nx=(a[1]-b[1])/distance(a,b),nz=(b[0]-a[0])/distance(a,b);
      assert.equal(ground.heightAt(x,z),0);
      for(const sign of [-1,1]) {
        const height=d=>ground.heightAt(x+sign*nx*d,z+sign*nz*d);
        const lip=height(2.99),strip=height(3.34),back=height(4.6);
        assert.ok(Math.abs(lip-.058)<.003 && lip<strip && strip<back && back>.09,
          `missing ramp at ${cut} side ${sign}`);
      }
    }
  }
  assert.ok(crossings>=6);
});

test('teaching arcade, library, dining hall and court paths support walking continuously',()=>{
  for(const [x,z,endX,endZ] of [
    [3.6,-34.7,18,-34.7],[-50,-51,-24,-51],[-28.3,11.6,-28.3,24.4],[-31.7,24.42,-26.2,24.42],
  ]) {
    const steps=Math.ceil(Math.hypot(x-endX,z-endZ)/.25);
    let previous=ground.heightAt(x,z);
    for(let i=0;i<=steps;i++) {
      const px=x+(endX-x)*i/steps,pz=z+(endZ-z)*i/steps;
      const height=ground.heightAt(px,pz);
      assert.ok(height>.06 && Math.abs(height-previous)<.05,`uneven path at ${px}, ${pz}`);
      previous=height;
    }
  }
  assert.equal(ground.heightAt(15.19,-51.65),0,'keep the rear teaching wing clear');
});

test('paving clears traffic lanes and cannot fold over itself on tight bends',()=>{
  const a=new THREE.Vector3(),b=new THREE.Vector3(),c=new THREE.Vector3();
  for(const mesh of root.children) {
    const {index,attributes:{position}}=mesh.geometry;
    for(let i=0;i<position.count;i++) {
      if(position.getY(i)>.054) assert.ok(geo.roadDistance(position.getX(i),position.getZ(i))>2.72);
    }
    for(let i=0;i<index.count;i+=3) {
      a.fromBufferAttribute(position,index.getX(i));
      b.fromBufferAttribute(position,index.getX(i+1));
      c.fromBufferAttribute(position,index.getX(i+2));
      assert.ok(b.sub(a).cross(c.sub(a)).y>=-1e-6,`inverted triangle at ${a.x}, ${a.z}`);
    }
  }
});
