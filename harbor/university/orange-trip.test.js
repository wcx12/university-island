import {test} from 'node:test';
import assert from 'node:assert/strict';
import {periods} from './campus-time.js';
import {createOrangeTrip,moveOrange,orangeKey,orangeStop} from './orange-trip.js';
import {orangeBookmark,orangeScene} from './orange-story.js';

function desk(){
  let blocked=false;
  const data=new Map([['university-island.after-class.v1','{"other":0}']]);
  const writes=[];
  const host={localStorage:{
    getItem:key=>data.get(key)??null,
    setItem(key,value){
      if(blocked)throw Error('full');
      writes.push(key);data.set(key,value);
    },
  }};
  return {host,data,writes,deny:value=>{blocked=value;}};
}

test('Both errands have localized first, middle and final stops for all five periods',()=>{
  for(const lang of ['zh','en'])for(const [hour] of periods)for(const stop of ['library','court'])for(const way of ['whole','share']){
    const {host,writes,data}=desk();
    const here=state=>orangeScene(state,orangeStop(state),hour,lang);
    let trip=createOrangeTrip(host);
    assert.equal(orangeStop(trip.get()),'residence');
    assert.equal(writes.length,0);
    const start=trip.get();
    assert.deepEqual(here(start).choices.map(c=>c.id),['library','court']);
    assert.equal(trip.act('tell',hour),false);
    assert.equal(trip.act(stop,hour),true);
    assert.equal(trip.act(way,hour,start),false);
    assert.equal(orangeScene(trip.get(),'residence',hour,lang).choices[0].id,'go');
    trip=createOrangeTrip(host);
    assert.equal(orangeStop(trip.get()),stop);
    assert.deepEqual(here(trip.get()).choices.map(c=>c.id),['share','whole']);
    assert.equal(trip.act(way,hour),true);
    const answer=orangeScene(trip.get(),stop,hour,lang);
    assert.equal(answer.choices[0].id,'go');
    trip=createOrangeTrip(host);
    assert.equal(orangeStop(trip.get()),'residence');
    assert.equal(here(trip.get()).choices[0].id,'tell');
    assert.ok(here(trip.get()).hint.includes(answer.hint));
    trip.act('tell',hour);
    assert.equal(trip.get().stage,'done');
    const bookmark=orangeBookmark(stop,trip.get().kept[stop],lang);
    assert.equal(answer.hint,bookmark.reply);
    assert.ok(bookmark.title&&bookmark.source&&bookmark.line);
    assert.deepEqual(writes,[orangeKey,orangeKey,orangeKey]);
    assert.equal(data.get('university-island.after-class.v1'),'{"other":0}');
  }
});

test('Coming back a different way still keeps the first bookmark at each place',()=>{
  const {host,data}=desk();
  const trip=createOrangeTrip(host);
  for(const stop of ['court','library','court']){
    const again=Object.hasOwn(trip.get().kept,stop);
    for(const k of [stop,again?'whole':'share','tell','again'])assert.ok(trip.act(k,again?'night':'dawn'));
  }
  assert.deepEqual(createOrangeTrip(host).get().kept,{
    library:{way:'share',light:'dawn'},court:{way:'share',light:'dawn'}});
  assert.ok(data.get(orangeKey).length<230);
  for(const bad of ['drop','__proto__','share','again','tell',''])assert.equal(moveOrange(trip.get(),bad,'day'),null);
});

test('A full device retries against its original snapshot and cannot overwrite a concurrent return',()=>{
  const {host,data,deny}=desk(),a=createOrangeTrip(host),b=createOrangeTrip(host);
  deny(true);
  assert.equal(a.act('library','dawn'),true);
  assert.equal(a.issue,'unavailable');assert.equal(a.temporary,true);
  deny(false);assert.ok(a.retry());
  const saved=data.get(orangeKey);
  b.act('court','day');assert.equal(b.issue,'conflict');
  assert.equal(b.retry(),false);assert.equal(data.get(orangeKey),saved);
  assert.equal(b.load(),true);assert.deepEqual(a.get(),b.get());
  a.act('share','blue');b.refresh();assert.deepEqual(a.get(),b.get());
});

test('Unreadable and future editions stay playable without discarding their records',()=>{
  const {host,data,writes}=desk(),base=createOrangeTrip(host).get();
  const invalid=[null,{}, {...base,extra:1},{...base,stage:'done',way:'whole',light:'day',stop:'court'},
    {...base,v:2},{...base,kept:{court:{way:'share',light:'rain'}}},{...base,kept:[]},'x'.repeat(400)];
  for(const value of invalid){
    const raw=JSON.stringify(value);
    data.set(orangeKey,raw);
    const trip=createOrangeTrip(host);
    assert.equal(trip.issue,'protected');
    for(const id of ['court','whole','tell'])assert.ok(trip.act(id,'blue'));
    assert.equal(trip.get().stage,'done');assert.equal(trip.load(),false);
    assert.deepEqual(writes,[]);assert.equal(data.get(orangeKey),raw);
  }
  const trip=createOrangeTrip({get localStorage(){throw Error('blocked');}});
  for(const id of ['library','share','tell'])trip.act(id,'night');
  assert.ok(trip.get().kept.library);
  assert.equal(trip.issue,'unavailable');
});
