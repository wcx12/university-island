import assert from 'node:assert/strict';
import test from 'node:test';
import { Vector3 } from 'three';
import { createHeroGait } from './hero-gait.js';
import { createTravelModels } from './travel-models.js';

function trace(fps, velocity) {
  const gait=createHeroGait();
  const dt=1/fps, previous=[], strikes=[];
  let x=0, z=0, heading=0, minWidth=Infinity, maxSlide=0, maxTwist=0;
  for (let n=0;n<4*fps;n++) {
    const [forward,side,turn]=velocity(n*dt);
    heading+=turn*dt;
    const c=Math.cos(heading), s=Math.sin(heading);
    x+=(c*forward+s*side)*dt;
    z+=(-s*forward+c*side)*dt;
    gait.advance(dt,forward*dt,side*dt,turn*dt);
    minWidth=Math.min(minWidth,gait.feet[1].z-gait.feet[0].z);
    assert.ok(gait.feet.some(foot=>foot.y<1e-10),'one shoe bears weight');
    for (const [i,foot] of gait.feet.entries()) {
      const sample={x:x+c*foot.x+s*foot.z,z:z-s*foot.x+c*foot.z,
        yaw:heading+foot.yaw,planted:foot.y<1e-10};
      const last=previous[i];
      if (last?.planted && sample.planted) {
        maxSlide=Math.max(maxSlide,Math.hypot(sample.x-last.x,sample.z-last.z));
        const angle=sample.yaw-last.yaw;
        maxTwist=Math.max(maxTwist,Math.abs(Math.atan2(Math.sin(angle),Math.cos(angle))));
      }
      if (last && !last.planted && sample.planted) strikes.push(i);
      previous[i]=sample;
    }
  }
  return {gait,minWidth,maxSlide,maxTwist,strikes};
}

test('the planted footprint and heading stay fixed through a curve and a pivot', () => {
  for (const fps of [24,60]) {
    for (const [forward,turn] of [[1.7,1.2],[0,1.95],[0,8.5]]) {
      const result=trace(fps,()=>[forward,0,turn]);
      assert.ok(result.maxSlide<1e-6);
      assert.ok(result.maxTwist<1e-6);
      assert.ok(result.minWidth>.10);
      assert.ok(result.strikes.length>=6);
      assert.ok(result.strikes.every((foot,i,all)=>!i || all[i-1]!==foot));
    }
  }
});

test('side steps keep their order through reversals, and cadence follows speed', () => {
  for (const fps of [24,60]) {
    const sides=trace(fps,t=>[0,t<2 ? 1.5 : -1.5,0]);
    assert.ok(sides.minWidth>.12);
    assert.ok(sides.maxSlide<1e-6);
    const slow=trace(fps,()=>[.25,0,0]), fast=trace(fps,()=>[2.05,0,0]);
    assert.ok(fast.strikes.length>=slow.strikes.length+3);
    const {gait}=fast;
    for (let i=0;i<2*fps;i++) gait.advance(1/fps,0,0,0);
    assert.ok(gait.activity<.0001);
    assert.ok(gait.feet.every(foot=>foot.y<1e-8 && Math.abs(foot.x)<.075));
    gait.reset();
    assert.ok(gait.feet.every(foot=>foot.y===0 && foot.pitch===0));
  }
});

function treadHeight(shoe) {
  shoe.updateWorldMatrix(true,false);
  const position=shoe.geometry.getAttribute('position'), pt=new Vector3();
  let low=Infinity;
  for (let i=0;i<position.count;i++) {
    pt.fromBufferAttribute(position,i).applyMatrix4(shoe.matrixWorld);
    low=Math.min(low,pt.y);
  }
  return low;
}

test('each sole stands on its own world-space surface on reset and through a step', () => {
  const models=createTravelModels(), shoes=[];
  models.walk.traverse(node=>{if (node.name==='海岛步行鞋') shoes.push(node);});
  assert.equal(shoes.length,2);
  const floorOffset=(_x,z)=>z<0 ? 0 : .13;
  models.reset('walk',{floorOffset});
  for (const [i,shoe] of shoes.entries()) assert.ok(Math.abs(treadHeight(shoe)-i*.13)<.003);
  for (let i=0;i<40;i++) {
    models.animate('walk',1/60,1.5,0,0,{dx:1.5/60,dz:0,yaw:0,floorOffset});
    const heights=shoes.map((shoe,j)=>treadHeight(shoe)-j*.13);
    assert.ok(Math.min(...heights)>=-.001 && Math.min(...heights)<.003);
  }
  models.reset('walk');
  assert.ok(shoes.every(shoe=>Math.abs(treadHeight(shoe))<.003));
});
