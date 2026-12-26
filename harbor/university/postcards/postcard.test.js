import assert from 'node:assert/strict';
import test from 'node:test';
import {compose,FILE_LIMIT,INBOX,LIMIT,parseCard,pocket,readFileCard,sameCard,serializeCard} from './postcard.js';

const sample={kind:'island.postcard',version:1,from:'huanghuayuan',message:'风从江面吹上来。\nStill here? 🍂',leaf:'gold'};
const incoming=JSON.stringify(sample);
const sender='island.huanghuayuan.outbox.v1';
const oldKey='university-island.after-class.v1';
function host(){
  const values=new Map([[sender,'untouched'],[oldKey,'original']]);
  const touched=[];
  const store={full:false,locked:false,
    getItem(k){touched.push(k);if(this.locked)throw Error();return values.get(k)??null},
    setItem(k,v){touched.push(k);if(this.full||this.locked)throw Error();values.set(k,v)},
    removeItem(k){touched.push(k);if(this.locked)throw Error();values.delete(k)},
  };
  const open=()=>pocket(INBOX,()=>store);
  const check=()=>{
    assert.deepEqual([...new Set(touched)],[INBOX]);
    assert.equal(values.get(sender),'untouched');
    assert.equal(values.get(oldKey),'original');
  };
  return {values,touched,store,open,check};
}

test('Accept a v1 graduation card with Unicode, optional leaf and normalized line endings',async()=>{
  const {leaf,...bare}=sample;
  assert.deepEqual(parseCard(JSON.stringify(bare)).card,{...bare,leaf:null});
  for(const tone of [null,'green',leaf,'umber']){
    const message='\uFEFF\t 北湖\r\nSee you again! 🏀\r钟楼  ';
    const file=new Blob([JSON.stringify({...sample,message,leaf:tone})]);
    const {card}=await readFileCard(file);
    assert.equal(card.message,'北湖\nSee you again! 🏀\n钟楼');
    assert.equal(card.leaf,tone);
    assert.ok(sameCard(parseCard(serializeCard(card)).card,card));
  }
  assert.equal(compose('🍂'.repeat(LIMIT)).status,'ok');
  assert.equal(compose('🍂'.repeat(LIMIT+1)).status,'long');
});
test('Reject unsupported envelopes, extra fields, malformed UTF-8 and oversized cards before reading',async()=>{
  const invalid=[null,[],{...sample,version:2},{...sample,leaf:'../gold.svg'},{...sample,leaf:{}},
    {...sample,message:[]},{...sample,message:'\u202e温度'},{...sample,message:'\uD800'},
    {...sample,message:'   \t\u200b '},{...sample,from:'somewhere'},{...sample,link:'https://example.com/'},
    {...sample,progress:{notes:['extra']}}];
  for(const card of invalid)assert.notEqual(parseCard(JSON.stringify(card)).status,'ok');
  assert.equal((await readFileCard(new Blob([new Uint8Array([240,0,128])]))).status,'invalid');
  assert.equal((await readFileCard(new Blob([]))).status,'empty');
  let read=false;
  assert.equal((await readFileCard({size:FILE_LIMIT+1,arrayBuffer(){read=true}})).status,'oversize');
  assert.equal(read,false);
  assert.equal(parseCard('风'.repeat(4200)).status,'oversize');
});
test('A local card is explicit, independent, replaceable and safe to remove without touching the sender',()=>{
  const {values,open,check}=host();
  assert.throws(()=>pocket(sender));
  const box=open();
  assert.equal(box.card,null);assert.ok(!values.has(INBOX));
  assert.equal(box.write(sample),'ok');
  assert.equal(box.write(sample),'repeat');
  assert.equal(box.write({...sample,leaf:null}),'confirm');
  assert.equal(box.write({...sample,leaf:null},{replace:true}),'ok');
  assert.equal(open().card.leaf,null);
  assert.equal(box.write(null),'confirm');
  assert.equal(box.write(null,{replace:true}),'ok');
  assert.ok(!values.has(INBOX));check();
});
test('Do not overwrite a changed or unrecognised local card',()=>{
  const {values,open,check}=host();
  const box=open(),second=open();
  assert.equal(box.write(sample),'ok');
  assert.equal(second.write({...sample,leaf:'green'},{replace:true}),'changed');
  assert.equal(second.write(null,{replace:true}),'changed');
  second.reload();assert.deepEqual(second.card,sample);
  for(const bad of ['null','{}','',incoming.replace('"version":1','"version":2'),'not JSON']){
    values.set(INBOX,bad);
    const newer=open();
    assert.equal(newer.status,'protected');
    assert.equal(newer.write(sample,{replace:true}),'protected');
    assert.equal(newer.write(null,{replace:true}),'protected');
    assert.equal(values.get(INBOX),bad);
  }
  check();
});
test('A blocked write keeps a page copy and never claims to erase an inaccessible original',()=>{
  const {store,open,values,check}=host();
  store.locked=true;
  const temporary=open();
  assert.equal(temporary.write(sample),'temporary');
  assert.deepEqual(temporary.card,sample);assert.ok(!values.has(INBOX));
  store.locked=false;
  values.set(INBOX,incoming);store.full=true;
  const box=open();
  assert.equal(box.write({...sample,leaf:'umber'},{replace:true}),'temporary');
  assert.equal(box.card.leaf,'umber');assert.equal(values.get(INBOX),incoming);
  assert.equal(box.write(null,{replace:true}),'failed');
  store.locked=true;
  assert.equal(values.get(INBOX),incoming);check();
});
test('Retry only against the same local version and explicitly discard a temporary replacement',()=>{
  const {store,open,values,check}=host();
  values.set(INBOX,incoming);store.full=true;
  const box=open();
  const next={...sample,leaf:'green'};
  assert.equal(box.write(next,{replace:true}),'temporary');
  assert.equal(box.pending,true);
  assert.equal(box.retry(),'temporary');
  store.full=false;
  assert.equal(box.retry(),'ok');
  assert.equal(box.pending,false);
  assert.deepEqual(open().card,next);
  assert.equal(box.discard(),false);
  store.full=true;
  assert.equal(box.write(sample,{replace:true}),'temporary');
  store.full=false;
  const third={...sample,leaf:null};
  values.set(INBOX,serializeCard(third));
  assert.equal(box.retry(),'conflict');
  assert.equal(box.pending,true);
  assert.deepEqual(box.card,sample);
  assert.equal(box.discard(),true);
  assert.equal(box.pending,false);
  assert.deepEqual(box.card,third);
  assert.deepEqual(open().card,third);
  check();
});
test('A delayed storage grant cannot replace a previously hidden file',()=>{
  const {store,open,values,check}=host();
  values.set(INBOX,'a newer card');store.locked=true;
  const box=open();
  assert.equal(box.write(sample),'temporary');store.locked=false;
  assert.equal(box.retry(),'conflict');
  assert.equal(box.discard(),true);
  assert.equal(box.status,'protected');assert.equal(box.card,null);
  assert.equal(values.get(INBOX),'a newer card');check();
});
