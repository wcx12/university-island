import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Scene,Group,Vector3} from 'three';
import {createClassChange} from './class-change.js';
import {createOrangeWalk,passPosition} from './orange-world.js';
import {createOrangeTrip} from './orange-trip.js';
import {createTravelModels} from './travel-models.js';
import {roadDistance} from './geography.js';

test('A wave can only invite the pair on this walk, on this floor and in sight',()=>{
  const scene=new Scene(),world={obstacles:[],heightAt:()=>.115};
  const crowd=createClassChange(scene,world);
  assert.equal(crowd.meet('elsewhere'),undefined);
  for(const [i,id] of ['residence','library','court'].entries()){
    const [one,two]=scene.children.slice(i*2);
    const from=one.position.clone().lerp(two.position,.5),p=from.clone();
    p.x+=1.58;
    const visitor={root:new Group(),mode:'walk'};
    visitor.root.position.copy(p);
    assert.equal(crowd.meet(id,{...p,y:3.4}),null);
    assert.equal(crowd.meet(id,{...p,z:from.z+8}),null);
    world.obstacles.push({x:from.x+.8,z:from.z,halfX:.13,halfZ:.13});
    assert.equal(crowd.meet(id,p),null);
    world.obstacles.pop();
    const visit=crowd.meet(id,p);
    assert.equal(visit.x,p.x);assert.equal(visit.z,p.z);
    assert.ok(Math.hypot(visit.cx-from.x,visit.cz-from.z)<1e-5);
    assert.equal(crowd.meet(id),visit);
    const initial=one.position.clone();
    for(let n=0;n<90;n++)crowd(n*.03,.03,visitor,false);
    assert.ok(initial.distanceTo(one.position)<1e-4);
    const palm=visit.hand(new Vector3());
    assert.ok(palm.y>1.02&&palm.y<1.7);
    // The walker's origin is at the soles. Measure forward reach in the
    // ground plane and the offered height independently.
    assert.ok(Math.hypot(palm.x-p.x,palm.z-p.z)<Math.hypot(one.position.x-p.x,one.position.z-p.z)-.21);
    visit.release();
    for(let n=0;n<140;n++)crowd(n*.03,.03,null,false);
    assert.ok(initial.distanceTo(one.position)>.16);
  }
});

test('The three meeting points stay on pavement along the entire patrol, with space to pass',()=>{
  const crowd=createClassChange(new Scene(),{obstacles:[],heightAt:()=>0});
  for(let n=0;n<95;n++){
    for(let j=0;j<6;j++)crowd(n*.6+j*.1,.1,null,false);
    for(const stop of ['residence','library','court']){
      const m=crowd.meet(stop);
      assert.ok(roadDistance(m.x,m.z)>3.66);
      const gap=Math.hypot(m.x-m.cx,m.z-m.cz);
      assert.ok(gap>1.56&&gap<1.67);
      assert.ok(Math.abs(Math.cos(m.yaw)-(m.cx-m.x)/gap)<1e-5);
      m.release();
    }
  }
});

test('The fruit follows a bounded arc between palms without shifting either endpoint',()=>{
  const a=new Vector3(-2,1,0),b=new Vector3(2,1.2,1),out=new Vector3();
  assert.deepEqual(passPosition(out,a,b,-1),a);
  assert.deepEqual(passPosition(out,a,b,2),b);
  assert.deepEqual(passPosition(out,a,b,.5),new Vector3(0,1.1+.195,.5));
  assert.deepEqual(a,new Vector3(-2,1,0));assert.deepEqual(b,new Vector3(2,1.2,1));
});

test('Only the carrying pose cups the fruit; a release restores the walk and the other wrist',()=>{
  const first=createTravelModels(),second=createTravelModels(),point=new Vector3();
  const palm=m=>m.walk.getObjectByName('hero-hand-relaxed+z').localToWorld(point.set(.006,-.077,-.051)).clone();
  first.holdFruit(true);
  for(let i=0;i<30;i++)for(const m of [first,second])m.animate('walk',.033,0);
  const p=palm(first);
  assert.ok(p.x>.3&&p.y>1.08&&p.z>0);
  assert.ok(p.distanceTo(palm(second))>.2);
  first.holdFruit(false);
  for(const m of [first,second])m.animate('walk',.033,0);
  assert.ok(palm(first).distanceTo(palm(second))<1e-6);
});

test('A physical errand reserves one existing pair, releases an abandoned stop and never moves a friend',()=>{
  const scene=new Scene();scene.userData.campusPeriod='sunset';
  const world={updateClassChange:createClassChange(scene,{obstacles:[],heightAt:()=>.12})};
  const traveler={root:new Group(),canWalkAt:()=>true,reachToward(){}};
  const activities={},guides=[];
  const oranges=createOrangeTrip({localStorage:{getItem:()=>null,setItem(){}}});
  const game=createOrangeWalk({oranges,scene,world,traveler,lang:'zh',activities,guideToFieldStation:id=>{
    activities.trip={field:id};guides.push(id);
  }});
  const site=game.prepare();
  assert.equal(site.id,'orange-residence');
  assert.equal(site.choices[0].id,'orange-court');
  site.choices[0].act();
  site.act(); // a stale primary button must not share the fruit
  assert.equal(oranges.get().stage,'carry');assert.equal(oranges.get().stop,'court');
  game.interactions()[0].act();
  assert.deepEqual(guides,['orange-court']);
  const player={x:site.x,z:site.z,active:true,speed:0,mode:'walk',reduced:true};
  game.update(0,.05,player);
  assert.equal(game.interactions()[0].id,'orange-court');
  activities.trip=null;game.update(.05,.05,player);
  assert.deepEqual(game.interactions(),[]);
  assert.equal(game.wave(),null);
  const second=game.prepare();assert.equal(second.id,'orange-court');
  second.choices[0].act();assert.equal(oranges.get().way,'whole');
  assert.equal(oranges.get().light,'sunset');
  game.dispose();assert.equal(scene.children.length,6);
});
