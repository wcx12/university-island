import {test} from 'node:test';
import assert from 'node:assert/strict';
import {chalkPrefix,chalkPages,keepChalk,pressChalk} from './chalk-rubbings.js';

const first={seats:'ABD',kind:'friends'},second={seats:'DEF',kind:'strangers'};
const pair={first,second},reverse={first:second,second:first};
const left=chalkPrefix+'friends',right=chalkPrefix+'strangers';
const old='university-island.after-class.v1';
function desk(){
  const saved=new Map([[old,'{"v":7, "unknown":"sample"}']]);
  const writes=[];
  const host={localStorage:{
    getItem:key=>saved.get(key)??null,
    setItem(key,data){writes.push(key);saved.set(key,data);},
  }};
  return {host,saved,writes};
}

test('Both opening orders fit in two independent records without changing an old desk or the first print',()=>{
  const {host,saved,writes}=desk();
  assert.deepEqual(chalkPages(host),[]);
  assert.equal(pressChalk(pair,host),'saved');
  assert.equal(pressChalk(pair,host),'known');
  assert.equal(pressChalk({...pair,second:{...second,seats:'CEF'}},host),'first');
  assert.equal(pressChalk(reverse,host),'saved');
  assert.deepEqual(writes,[left,right]);
  assert.equal(saved.get(old),'{"v":7, "unknown":"sample"}');
  assert.deepEqual(JSON.parse(saved.get(left)),{v:1,a:'ABD',b:'DEF'});
  assert.deepEqual(JSON.parse(saved.get(right)),{v:1,a:'DEF',b:'ABD'});
  assert.deepEqual(chalkPages({localStorage:host.localStorage}).map(p=>p.style),['friends','strangers']);
  assert.match(keepChalk(pair,'en',host),/Journal/);
  assert.match(keepChalk(pair,'zh',host),/手记/);
});
test('The last classmate remembers both opening orders and stops asking for a duplicate',()=>{
  for(const [a,b] of [[pair,reverse],[reverse,pair]]){
    for(const lang of ['zh','en']){
      const {host,writes}=desk();
      assert.match(keepChalk(a,lang,host),/下回|Next time/);
      assert.match(keepChalk(b,lang,host),/两张拓片|Both prints/);
      assert.match(keepChalk(a,lang,host),/两种开局|both of your first/);
      assert.equal(writes.length,2);
    }
  }
});
test('Newer, malformed or conflicting records stay byte-for-byte intact',()=>{
  for(const raw of ['{','{}','{"v":2,"a":"ABD","b":"DEF"}','{"v":1,"a":"ABD","b":"ABF"}',
    '{"v":1,"a":"ABD","b":"DEF","extra":1}','x'.repeat(97)]){
    const {host,saved,writes}=desk();saved.set(left,raw);
    assert.deepEqual(chalkPages(host),[]);
    assert.equal(pressChalk(pair,host),'locked');
    assert.equal(chalkPages(host)[0].temporary,true);
    assert.equal(chalkPages(host)[0].locked,true);
    assert.equal(saved.get(left),raw);assert.deepEqual(writes,[]);
  }
});
test('Denied storage is temporary, a quota error can be retried, and arbitrary content cannot enter the saved diagram',()=>{
  const denied={get localStorage(){throw Error('blocked');}};
  assert.equal(pressChalk(pair,denied),'temporary');
  assert.equal(chalkPages(denied)[0].temporary,true);
  const {host,writes}=desk(),set=host.localStorage.setItem;
  for(const seats of ['ACD','ABB','A\nB','A B D','XYZ',123,[]]){
    assert.equal(pressChalk({first,second:{...second,seats}},host),'invalid');
  }
  assert.deepEqual(writes,[]);
  host.localStorage.setItem=()=>{throw Error('quota');};
  assert.equal(pressChalk(pair,host),'temporary');
  host.localStorage.setItem=set;
  assert.equal(pressChalk(pair,host),'saved');
  assert.equal(chalkPages(host)[0].temporary,false);
  assert.deepEqual(writes,[left]);
});
