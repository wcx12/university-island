import test from 'node:test';
import assert from 'node:assert/strict';
import {Scene, Mesh, MeshBasicMaterial, MeshStandardMaterial, OrthographicCamera, Vector3, Color} from 'three';
import {createCoastalWater} from './coastal-water.js';
import {localPeriod,bindCampusTime} from './campus-time.js';
import {createCampusDaylight,hillsideLightMode} from './daylight.js';

test('the clock uses local hours, including the midnight wrap and exact boundaries',()=>{
  assert.deepEqual([0,4,5,7,8,15,16,17,18,19,20,23].map(localPeriod),
    ['night','night','dawn','dawn','day','day','sunset','sunset','blue','blue','night','night']);
});

test('manual clock recovers from blocked storage and returns to automatic time',()=>{
  const original=['Option','localStorage'].map(k=>[k,Object.getOwnPropertyDescriptor(globalThis,k)]);
  const scene=new Scene(), select={dataset:{},value:'auto',options:[{}],add(o){this.options.push(o)}};
  try{
    Object.defineProperty(globalThis,'Option',{configurable:true,value:class{constructor(text,value){Object.assign(this,{text,value})}}});
    Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('disabled')}});
    bindCampusTime(scene,select,'zh');
    assert.equal(select.options.length,6);
    assert.equal(scene.userData.campusPeriod,select.dataset.clock);
    for(const mode of ['sunset','blue','day','night','dawn','auto']){
      select.value=mode;
      select.onchange();
      assert.equal(scene.userData.campusPeriod,mode==='auto'?select.dataset.clock:mode);
      assert.equal(select.dataset.period,scene.userData.campusPeriod);
    }
  }finally{
    for(const [key,desc] of original)if(desc)Object.defineProperty(globalThis,key,desc);else delete globalThis[key];
  }
});

test('lamps, tree light and reflections follow the story even when animation is paused',()=>{
  const scene=new Scene(),data=scene.userData;
  const bulb=new MeshStandardMaterial(),flecks=new MeshBasicMaterial(),sign=new MeshBasicMaterial();
  bulb.userData.lamplight=.7;
  flecks.userData.sunflecks=sign.userData.litSign=true;
  for(const material of [bulb,flecks,sign])scene.add(new Mesh(undefined,material));
  Object.assign(data,{lakeLights:{value:0},lakeSky:new Color(),lakeSun:new Color(),sunMotes:{},campusPeriod:'day'});
  const camera=new OrthographicCamera(),update=createCampusDaylight(scene);
  const frame=()=>update(new Vector3(),20,1,camera,false,0,true);
  frame();
  const sky=data.lakeSky.clone(),brightness=sign.color.r;
  assert.equal(flecks.opacity,.16);
  assert.equal(bulb.emissiveIntensity,0);
  data.hillsideBlueHour=true;
  frame();
  assert.equal(hillsideLightMode(scene),'blue');
  const pool=data.lakeSky.clone();
  data.hillsideMorningPhase='night';
  frame();
  assert.equal(flecks.opacity,0);
  assert.equal(bulb.emissiveIntensity,.7);
  assert.ok(sign.color.r>brightness);
  assert.equal(data.lakeLights.value,1);
  assert.ok(!sky.equals(data.lakeSky));
  data.hillsideMorningPhase='dawn';
  frame();
  assert.ok(data.sunMotes.visible);
  delete data.hillsideMorningPhase;
  delete data.hillsideBlueHour;
  data.campusPeriod='blue';
  frame();
  assert.ok(!pool.equals(data.lakeSky));
  assert.ok(!data.sunMotes.visible);
  data.campusPeriod='day';
  frame();
  assert.ok(sky.equals(data.lakeSky));
  assert.equal(data.lakeLights.value,0);
});

test('a still sea follows the sun and moon without advancing the waves',()=>{
  const scene=new Scene();
  createCoastalWater(scene,[[[0,0],[10,0],[10,10],[0,10]]]);
  const sea=scene.children[0];
  const shader={vertexShader:'',fragmentShader:'',uniforms:{}};
  sea.material.onBeforeCompile(shader);
  const {clockTime,waterLight,sunBearing,lowSun}=shader.uniforms;
  for(const period of ['dawn','sunset','day','blue','night']){
    scene.userData.campusPeriod=period;
    sea.onBeforeRender();
    assert.equal(clockTime.value,0);
    assert.equal(lowSun.value,Number(['dawn','sunset'].includes(period)));
    if(period==='sunset')assert.ok(sunBearing.value.x<0 && waterLight.value.y<1);
    if(period==='dawn')assert.ok(sunBearing.value.x>0);
    if(period==='night')assert.ok(waterLight.value.x<.1);
  }
});
