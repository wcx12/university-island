import test from 'node:test';
import assert from 'node:assert/strict';
import {comparison} from './memory-book-data.js';
import {createEveningState} from './evening-state.js';

function browser() {
  const data=new Map();
  return {localStorage:{getItem:key=>data.get(key)??null,setItem:(key,value)=>data.set(key,value)}};
}

test('two visits keep the drawn route, graduation keepsake and personal notes',()=>{
  const host=browser();
  const first=createEveningState(host);
  first.start();
  first.set({draft:'annotated',draftPath:'DCBA',notes:{turn:'公交站旁'}});
  const resumed=createEveningState(host);
  assert.equal(resumed.start().draftPath,'DCBA');
  resumed.finish('annotated');
  resumed.set({packed:'annotated'});
  const second=createEveningState(host);
  const night=second.start();
  assert.equal(night.draft,'none');
  assert.equal(night.deskPath,'DCBA');
  assert.equal(night.packed,'annotated');
  assert.equal(night.notes.turn,'公交站旁');
  assert.equal(second.finish('leaf').active,true);
  second.finish('key');
  assert.deepEqual(second.get().shelf,['annotated','key']);
  assert.equal(second.get().deskPath,'DCBA');
});

test('changes from separate visits merge notes and keep every collected object in the current evening',()=>{
  const host=browser(), a=createEveningState(host), b=createEveningState(host);
  a.start();
  a.set({friend:'wolf',souvenir:'ticket',notes:{meal:'汤面'}});
  b.set({friend:'sun',souvenir:'leaf',notes:{object:'杯子'}});
  assert.deepEqual(b.get().friends,['wolf','sun']);
  assert.deepEqual(b.get().souvenirs,['ticket','leaf']);
  assert.equal(b.get().notes.meal,'汤面');
  assert.equal(a.finish('ticket').deskItem,'ticket');
  assert.deepEqual(a.start().friends,[]);
});

test('an edited book keeps both recorded rankings and merges finds across visits',()=>{
  const host=browser(), first=createEveningState(host), other=createEveningState(host);
  first.start();
  const record=comparison('implementation','code');
  first.remember('lab-implementation','keep',record);
  other.remember('bells','keep');
  first.remember('lab-implementation','remove');
  first.finish('key');
  const album=first.start().album;
  assert.deepEqual(album.selected,['bells']);
  assert.deepEqual(album.experiments.implementation,record);
  assert.deepEqual(other.remember('lab-implementation','keep').album.selected,['bells','lab-implementation']);
  assert.deepEqual(createEveningState(host).get().album.found,['lab-implementation','bells']);
  first.remember('graph','find','DCBA');
  other.remember('graph','keep');
  assert.equal(createEveningState(host).get().album.graphPath,'DCBA');
});

test('old or damaged album entries cannot make up new paper rankings',()=>{
  const host=browser(), key='university-island.after-class.v1';
  host.localStorage.setItem(key,JSON.stringify({notes:{turn:'正门'}}));
  const visit=createEveningState(host), record=comparison('implementation','code');
  assert.deepEqual(visit.get().album.selected,[]);
  visit.remember('lab-implementation','keep',{...record,interest:record.interest.map(()=>record.interest[0])});
  assert.deepEqual(visit.get().album.experiments,{});
  assert.equal(visit.get().notes.turn,'正门');
});

test('a damaged or unavailable store still allows a complete evening',()=>{
  const host=browser();
  host.localStorage.setItem('university-island.after-class.v1','oops');
  host.localStorage.setItem=()=>{throw Error('disk unavailable');};
  const journey=createEveningState(host);
  let renders=0;
  const unsubscribe=journey.subscribe(()=>{renders++;});
  journey.start(); journey.start();
  journey.finish('key');
  unsubscribe();
  journey.start();
  assert.equal(renders,2);
  assert.equal(journey.get().deskItem,'key');
});
