import test from 'node:test';
import assert from 'node:assert/strict';
import {createEveningState} from './evening-state.js';
import {homeMementos,packingMementos} from './evening-home-items.js';
import {graphRoutes,nextVertices,graphPrompt} from './graph-walk.js';
import {createSixPuzzle,seats} from './six-puzzle.js';
import {advanceMeal,getMeal,grillResult,fishReaction} from './dining-state.js';
import {explainRank,sampleReaders} from './recommendation-study.js';

const zh=(en,cn)=>cn;
function memory(){
  const m=new Map();
  return {localStorage:{getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)}};
}
test('discussion offers all starts, real dead ends, both directions and resumable annotations',()=>{
  const found=[];
  function walk(path){
    const next=nextVertices(path);
    if(path.length===4) found.push(path.join(''));
    else if(!next.length) assert.match(graphPrompt(path,zh),/遗漏/);
    for(const v of next)walk([...path,v]);
  }
  walk([]);
  assert.deepEqual(found.sort(),[...graphRoutes].sort());
  assert.deepEqual(found,['ABCD','BACD','DCAB','DCBA']);
  for(const route of found){
    const host=memory(),s=createEveningState(host);s.start();
    s.set({draft:'annotated',draftPath:route});s.remember('graph','find',route);
    s.finish('annotated');
    const saved=createEveningState(host).get();
    assert.equal(saved.album.graphPath,route);assert.equal(saved.deskPath,route);
  }
});
test('selecting a fourth seat does not silently replace one, new tables remain solvable',()=>{
  const p=createSixPuzzle();
  for(const id of 'ABCD')p.pick(id);
  assert.deepEqual(p.selected,['A','B','C']);
  p.pick('A');p.pick('D');assert.deepEqual(p.selected,['B','C','D']);
  for(let i=0;i<12;i++){
    p.next();let solved=false;
    for(const [a] of seats)for(const [b] of seats)for(const [c] of seats)if(a<b&&b<c){
      const count=[p.know(a,b),p.know(b,c),p.know(a,c)].filter(Boolean).length;
      if(!count||count===3) solved=true;
    }
    assert.ok(solved);
  }
});
test('a failed checkpoint retains the new draft, exposes failure and can retry without losing a concurrent note',()=>{
  const host=memory(),s=createEveningState(host),events=[];
  s.watchSaving(p=>events.push(p));s.start();
  const write=host.localStorage.setItem;
  host.localStorage.setItem=()=>{throw Error('quota');};
  s.set({draft:'sketch'});assert.equal(s.retry(),false);
  host.localStorage.setItem=write;
  createEveningState(host).saveNote('meal','rice');
  assert.ok(s.retry());
  const loaded=createEveningState(host).get();
  assert.equal(loaded.draft,'sketch');assert.equal(loaded.notes.meal,'rice');
  assert.deepEqual(events,[false,true,false]);
});
test('souvenirs from friends and different print jobs survive the desk and suitcase',()=>{
  for(const id of ['wolf','eleven','sun','graphCopy','routeSlip']){
    const host=memory(),s=createEveningState(host);s.start();
    if(id==='routeSlip'||id==='graphCopy')s.set({souvenir:id,copyPath:'BACD',routeMark:'lake'});
    else s.set({friend:id});
    assert.ok(homeMementos(s.get()).includes(id));s.finish(id);s.set({packed:id});
    const next=createEveningState(host).start();
    assert.equal(next.packed,id);assert.ok(packingMementos(next).includes(id));
    if(id==='graphCopy')assert.equal(next.copyPath,'BACD');
    if(id==='routeSlip')assert.equal(next.routeMark,'lake');
  }
});
test('marinade and flip order change the result, spice changes the reaction',()=>{
  const act=(action,now=0)=>assert.ok(advanceMeal('grill',action,now),action);
  function cook(kind,first){
    act('ticket');act('marinade-'+kind);act('sit',9500);act('lay-meat');
    for(const i of new Set([first,0,1,2]))act('flip-'+i);
    const meal=getMeal('grill');act('eat-meat');act('again');return grillResult(meal,zh);
  }
  assert.notEqual(cook('honey',1),cook('honey',2));
  assert.notEqual(cook('honey',1),cook('cumin',1));
  assert.equal(new Set(['hot','mild','medium'].map(s=>fishReaction(s,zh))).size,3);
  assert.match(explainRank(sampleReaders[1],'visual-code',zh),/3 → 2.*数据/);
});
