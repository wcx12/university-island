import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rollKey,readRoll,saveRoll,locateFrames} from './last-roll-state.js';

function desk(){
  const old='university-island.after-class.v1';
  const store=new Map([[old,'{"notes":{"graduation":"old"},"future":2027}']]);
  const writes=[];
  return {store,old,writes,host:{localStorage:{getItem:k=>store.get(k)??null,
    setItem(k,v){writes.push(k);store.set(k,v);}}}};
}
const first=['gate','chalk-strangers','group'],second=['leaf-gold','photo-vents','return'];
test('Three references survive a new visit without copying a picture or text into the graduation slot',()=>{
  const {old,store,writes,host}=desk();
  const previous=store.get(old),blank=readRoll(host);
  assert.equal(blank.frames,null);
  const kept=saveRoll(blank,first,host);
  assert.deepEqual(readRoll(host).frames,first);
  assert.equal(store.get(rollKey),'{"v":1,"frames":["gate","chalk-strangers","group"]}');
  assert.equal(saveRoll(kept,first,host).status,'ok');
  assert.deepEqual(writes,[rollKey]);
  assert.equal(saveRoll(blank,second,host).status,'conflict');
  assert.deepEqual(readRoll(host).frames,first);
  const next=saveRoll(kept,second,host);
  assert.deepEqual(next.frames,second);
  assert.equal(saveRoll(next,null,host).frames,null);
  assert.equal(store.get(old),previous);
});
test('Malformed, foreign and future rolls are read-only, including if they arrive in another tab',()=>{
  for(const raw of ['x'.repeat(201),'{','{}','{"v":1,"frames":null,"draft":1}',JSON.stringify({v:2,frames:first}),
    JSON.stringify({v:1,frames:['gate','photo-404','home']})]){
    const {host,writes,store}=desk(),base=readRoll(host);
    store.set(rollKey,raw);
    assert.equal(readRoll(host).status,'protected');
    assert.equal(saveRoll(base,second,host).status,'protected');
    assert.equal(store.get(rollKey),raw);assert.deepEqual(writes,[]);
  }
});
test('A failed edit can retry after quota recovery but cannot erase another tab’s choice',()=>{
  const {host,writes,store}=desk();
  const blocked={get localStorage(){throw Error('disabled');}};
  const empty=readRoll(blocked);
  assert.equal(empty.status,'unavailable');
  assert.equal(saveRoll(empty,first,blocked).status,'unavailable');
  const set=host.localStorage.setItem;
  host.localStorage.setItem=()=>{throw Error('full');};
  assert.equal(saveRoll(empty,first,host).status,'unavailable');
  assert.equal(store.has(rollKey),false);
  host.localStorage.setItem=set;
  assert.equal(saveRoll(empty,first,host).status,'ok');
  assert.equal(saveRoll(empty,second,host).status,'conflict');
  const current=readRoll(host);
  for(const invalid of [['gate','photo-table'],['gate','group','group'],[null,'x','home'],['gate','data:abc','home'],{},'']){
    assert.equal(saveRoll(current,invalid,host).status,'invalid');
  }
  assert.deepEqual(writes,[rollKey]);
});
test('A removed postcard, rubbing or group photo cannot masquerade as a different trip',()=>{
  const deck=first.map(id=>[{id}]);
  const chosen=locateFrames(deck,first);
  assert.deepEqual(chosen.map(c=>c.id),first);
  deck[2]=[{id:'home'}];
  assert.equal(locateFrames(deck,first),null);
  assert.equal(locateFrames(deck,second),null);
});
