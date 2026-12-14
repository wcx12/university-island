import test from 'node:test';
import assert from 'node:assert/strict';
import {Group,Scene,Vector3} from 'three';
import {createResidentGlance} from './resident-glance.js';
import {createElevenModel} from './eleven-model.js';
import {elevenPlots} from './eleven-places.js';
import {createSunModel} from './sun-model.js';
import {sunTablePlot} from './sun-table.js';
import {createWolfModel} from './wolf-model.js';
import {createWolfBehavior} from './wolf-behavior.js';
import {stops} from './content.js';
import * as geography from './geography.js';

const dt=1/60;
const walk={active:true,mode:'walk'};

test('glances are local to the resident, bounded, and do not restart at the approach radius',()=>{
  const root=new Group(), glance=createResidentGlance(root);
  root.rotation.y=Math.PI-.1;
  const visitor={x:0,z:3};
  assert.equal(glance(visitor,dt).weight,0); // behind
  visitor.z=-3; visitor.x=-3;
  for(let i=0;i<60;i++) glance(visitor,dt);
  const pose=glance(visitor,dt);
  assert.ok(pose.weight>.99 && pose.yaw>.68 && pose.yaw<=.7);
  visitor.z=-4;
  for(let i=0;i<180;i++) glance(visitor,dt);
  assert.ok(pose.age>4 && pose.weight<.02);
  visitor.z=-3;
  glance(visitor,dt);
  assert.ok(pose.age>4);
  visitor.z=-6;
  assert.equal(glance(visitor,dt).age,0);
});

test('Eleven nods only once while carrying lunch, with his palm on the same tray corner',t=>{
  const {host,stand}=elevenPlots.canteen;
  const model=createElevenModel(new Scene(),host);
  t.after(()=>model.dispose());
  const head=model.root.getObjectByName('Eleven · glasses and parted hair');
  const state={...walk,...stand,trayTarget:new Vector3(0,1.16,.33)};
  for(let i=1;i<=120;i++){
    model.update(i*dt,dt,state);
    const point=model.root.worldToLocal(model.hand.localToWorld(new Vector3(0,-.071,.024)));
    assert.ok(point.distanceTo(new Vector3(.197,1.144,.262))<.0001);
    if(i===28) assert.ok(head.rotation.x>.15);
    if(i>=60) assert.ok(head.rotation.x<0 && head.rotation.y<-.15);
  }
  model.update(2,dt,{...state,reduced:true});
  assert.equal(head.rotation.x,.075);
  assert.equal(head.rotation.y,-.065);
});

test('Sun turns the tile once, freezes on pause and yields to the player’s chosen tile',t=>{
  const model=createSunModel(new Scene(),sunTablePlot.seat);
  t.after(()=>model.dispose());
  const head=model.root.getObjectByName('sun123zxy · head');
  const hand=model.root.getObjectByName('sun123zxy · tile hand');
  const player={...walk,...sunTablePlot.stand};
  for(let i=1;i<=60;i++) model.update(i*dt,dt,player);
  assert.ok(head.rotation.y<-.29 && head.rotation.x<0 && hand.rotation.z>.22);
  const turn=hand.rotation.clone();
  model.update(7,dt,{...player,paused:true});
  assert.ok(hand.rotation.equals(turn));
  model.react('draw',8);
  for(let i=1;i<=37;i++) model.update(1+i*dt,dt,player,false);
  assert.ok(head.rotation.y>.7 && hand.rotation.x>.13);
  model.update(2,dt,{...player,reduced:true});
  assert.equal(head.rotation.x,.12);
  assert.equal(hand.rotation.y,0);
});

test('a walking visitor gets a glance from Wolf without turning his feet or interrupting a greeting',()=>{
  const home=stops.find(s=>s.id==='home');
  const appearance={stopId:'home',x:home.parkX,z:home.parkZ};
  const model=createWolfModel(new Scene(),appearance);
  const companion=createWolfBehavior({model,appearance,stops,geography,obstacles:[],random:()=>.4});
  const visitor={root:new Group(),mode:'walk'};
  visitor.root.position.set(appearance.x+1.6,0,appearance.z+1.5);
  for(let i=1;i<=60;i++) companion.update(i*dt,dt,visitor);
  const head=model.root.getObjectByName('Lang Erxia · head');
  assert.ok(head.rotation.y>.65);
  assert.equal(model.root.rotation.y,0);
  assert.ok(companion.beginGreeting());
  for(let i=1;i<=60;i++) companion.update(1+i*dt,dt,visitor);
  assert.ok(model.root.rotation.y>.7 && Math.abs(head.rotation.y)<.08);
});
