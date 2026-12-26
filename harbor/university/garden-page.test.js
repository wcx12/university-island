import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Group,Vector3} from 'three';
import {periods} from './campus-time.js';
import {createTravelModels} from './travel-models.js';
import {createLapBook} from './lap-book.js';
import {gardenKey,isPage,createGardenPage,writeLine,poemLines,nextBench,written,gardenPassage} from './garden-page.js';
import {gardenSeats,createGardenWalk} from './garden-world.js';

const empty=()=>({v:1,lines:'----'});
function storage(){
  let full=false;
  const data=new Map(),events=new Set();
  const host={
    localStorage:{getItem:name=>data.get(name)??null,setItem(name,value){
      if(full)throw Error('quota');
      assert.equal(name,gardenKey);data.set(name,value);
    }},
    addEventListener(type,fn){if(type==='storage')events.add(fn);},
    removeEventListener(type,fn){if(type==='storage')events.delete(fn);},
  };
  return {host,data,events,block:value=>{full=value;},notify:key=>{for(const fn of events)fn({key});}};
}

test('All 16 poems work out of order, can be revised and keep the same four selectors in both languages',()=>{
  const poems={zh:new Set(),en:new Set()};
  for(let code=0;code<16;code++){
    let page=empty();
    for(const i of [3,1,0,2]){
      const before=page;
      page=writeLine(page,i,(code>>i)&1);
      assert.equal(before.lines[i],'-');
      assert.equal(written(page),written(before)+1);
      if(written(page)!==4)assert.equal(page.lines[nextBench(page,i)],'-');
    }
    for(const lang of Object.keys(poems)){
      const text=poemLines(page,lang);
      assert.ok(text.every(row=>row.length>8));
      poems[lang].add(text.join('/'));
      for(const [i,line] of text.entries()){
        const light=new Set();
        for(const [period] of periods){
          const passage=gardenPassage(page,i,period,lang);
          assert.equal(passage.lead,line);assert.equal(passage.next,(i+1)%4);
          assert.ok(passage.reply&&passage.nextName);light.add(passage.clue);
        }
        assert.equal(light.size,5);
      }
    }
    assert.equal(writeLine(page,3,Number(page.lines[3])),null);
    const revised=writeLine(page,2,1-Number(page.lines[2]));
    assert.equal(revised.lines.slice(0,2),page.lines.slice(0,2));
    assert.equal(revised.lines[3],page.lines[3]);
    assert.notEqual(revised.lines[2],page.lines[2]);
  }
  assert.equal(poems.zh.size,16);assert.equal(poems.en.size,16);
  assert.match(gardenPassage(empty(),0,'day','zh',{library:{}}).clue,/橘皮/);
  assert.doesNotMatch(gardenPassage(empty(),0,'day','zh',{court:{}}).clue,/橘皮/);
});

test('The four-line selector leaves unknown, oversized and malformed records intact',()=>{
  const {host,data}=storage();
  for(const raw of ['null','[]','broken','x'.repeat(68),...[
    {v:2,lines:'0000'},{v:1,lines:1020},{v:1,lines:'1120'},{v:1,lines:'00-1',note:'me'},
    {v:1,lines:'11001'},{v:1,lines:'111'}, {v:1,lines:null}].map(v=>JSON.stringify(v))]){
    data.set(gardenKey,raw);
    const garden=createGardenPage(host);
    assert.equal(garden.issue,'protected');
    for(let i=0;i<4;i++)assert.ok(garden.act(i,1));
    assert.equal(garden.get().lines,'1111');
    assert.equal(garden.retry(),false);assert.equal(garden.load(),false);
    assert.equal(data.get(gardenKey),raw);
    garden.dispose();
  }
  assert.equal(isPage(null),false);
  for(const id of [-1,4,.5,'1',null])assert.equal(writeLine(empty(),id,0),null);
  for(const value of [-1,'1',.5,2,null])assert.equal(writeLine(empty(),0,value),null);
});

test('Reading, refreshing and recovering a full store cannot silently replace a newer draft',()=>{
  const {host,data,notify,events,block}=storage();
  data.set('journal','leave alone');
  const a=createGardenPage(host),b=createGardenPage(host),saved=a.get();
  assert.equal(data.size,1);
  block(true);a.act(2,1);assert.equal(a.issue,'unavailable');
  assert.equal(a.act(1,0,saved),false);
  block(false);assert.ok(a.retry());
  assert.equal(data.get(gardenKey),'{"v":1,"lines":"--1-"}');
  notify(gardenKey);assert.deepEqual(a.get(),b.get());
  block(true);b.act(1,0);block(false);
  a.act(3,1);notify(null);
  assert.equal(b.issue,'conflict');assert.equal(b.retry(),false);
  assert.equal(b.get().lines,'-01-');assert.equal(a.get().lines,'--11');
  assert.ok(b.load());assert.deepEqual(a.get(),b.get());
  assert.equal(data.get('journal'),'leave alone');
  a.dispose();b.dispose();assert.equal(events.size,0);
});

test('Seated hands meet the cover edges, turning the paper does not move the reader or either shoe',()=>{
  const models=createTravelModels(),root=new Group(),dt=1/60;
  root.add(models.walk);
  models.sit(.419,dt,()=>0,1,null,0,false,true);
  const book=createLapBook(root);
  book.place(.419);root.updateMatrixWorld(true);
  const group=root.getObjectByName('Borrowed book · reading garden');
  const face=models.walk.getObjectByName('hero-face'),point=new Vector3();
  const original=face.getWorldPosition(new Vector3());
  for(const sign of [-1,1]){
    const hand=models.walk.getObjectByName('hero-hand-relaxed'+(sign>0?'+z':'-z'));
    hand.localToWorld(point.set(0,-.052,0));
    group.worldToLocal(point);
    assert.ok(Math.abs(point.x)<.05);
    assert.ok(Math.abs(point.z-sign*.21)<.018);
    assert.ok(point.y>.002&&point.y<.058);
  }
  const positions=models.walk.getObjectsByProperty('name','海岛步行鞋')
    .map(n=>[n,n.getWorldPosition(new Vector3())]);
  assert.equal(positions.length,2);
  const sheet=group.children.at(-1);
  book.turn();book.update(.385,false);assert.ok(sheet.children[0].visible);
  assert.ok(sheet.rotation.x<-.9&&sheet.rotation.x>-1.8);
  book.update(.001,true);assert.ok(!sheet.children[0].visible);
  assert.ok(original.distanceTo(face.getWorldPosition(point))<1e-7);
  for(const [shoe,p] of positions)assert.ok(shoe.getWorldPosition(point).distanceTo(p)<1e-7);
  book.dispose();assert.equal(root.children.length,1);
});

test('The walk uses the exact bench support, leaves old checkpoints alone and exposes only reachable stops',()=>{
  const world={obstacles:[-36,-46,-50,111].map((readingGarden,i)=>({readingGarden,x:10*i,z:6})),heightAt:()=>.16};
  const traveler={root:new Group(),canWalkAt:(x,z)=>x<30&&z<6,isSeated:false,
    standUp(){this.isSeated=false;return true;},
    sitAt(x,z,yaw,h,options){
      this.isSeated=true;
      assert.equal(x,0);assert.equal(z,6);assert.equal(yaw,0);
      assert.ok(Math.abs(h-.419)<.00001);
      assert.equal(options.support,world.obstacles[0]);assert.ok(options.reading);
      assert.ok(options.exit.z<6);return true;
    }};
  const {host}=storage(),garden=createGardenPage(host);
  const seats=gardenSeats(world,traveler);
  assert.equal(seats[3],null);
  assert.equal(seats[0].support,world.obstacles[0]);
  const walk=createGardenWalk({traveler,world,garden,lang:'en',scene:{userData:{campusPeriod:'day'}}});
  const sites=walk.interactions();
  assert.equal(sites.length,3);assert.ok(sites.every(s=>s.skipCheckpoint&&s.passive));
  sites[0].act();assert.ok(traveler.isSeated);
  walk.interactions()[0].choices[1].act();
  assert.equal(walk.current(),'garden-1');
  walk.interactions()[0].act();assert.equal(traveler.isSeated,false);
  walk.dispose();garden.dispose();assert.equal(traveler.root.children.length,0);
});

test('Both folded trouser legs clear the open book on the limestone, at the kerb and on lower grass',()=>{
  const models=createTravelModels(),root=new Group(),point=new Vector3();
  root.add(models.walk);
  const book=createLapBook(root);
  book.place(.419);
  const group=root.getObjectByName('Borrowed book · reading garden');
  for(const floor of [()=>0,()=>-.16,(_x,z)=>z>0?0:-.16]){
    models.sit(.419,1/60,floor,1,null,0,false,true);
    root.updateMatrixWorld(true);
    let legs=0;
    models.walk.traverse(mesh=>{
      if(!mesh.isMesh)return;
      // Each continuous trouser mesh contains the knee and the ankle.
      const bounds=new Box3().setFromObject(mesh,true);
      if(bounds.min.y>.15||bounds.max.y<.54||bounds.max.x-bounds.min.x<.35)return;
      const pos=mesh.geometry.attributes.position;
      let under=0;
      for(let i=0;i<pos.count;i++){
        point.fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld);
        group.worldToLocal(point);
        if(Math.abs(point.x)>.150||Math.abs(point.z)>.225)continue;
        assert.ok(point.y-.155*Math.abs(point.z)<-.016,'Leave clearance beneath both covers');
        under++;
      }
      assert.ok(under>130);legs++;
    });
    assert.equal(legs,2);
  }
  book.dispose();
});
