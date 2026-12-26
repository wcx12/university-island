import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prints} from './campus-post-data.js';
import {rollDeck,rollCoda} from './last-roll-deck.js';
import {locateFrames,saveRoll,readRoll} from './last-roll-state.js';
import {fitPhoto} from './last-roll-art.js';

const group={v:1,pose:'wave',front:'lamp',strip:['lamp','flame','board'],pinned:true};
const entries=Object.fromEntries(prints.map(({id})=>[id,{step:'printed',source:'sheet',period:'day',echo:''}]));
const state={deskPath:'DCAB',notes:{graduation:'NOT FOR THE CONTACT SHEET'}};
const chalk=[{style:'strangers',a:'DEF',b:'ABD'},{style:'friends',a:'ABD',b:'DEF'}];
const lake=['ducks','fish','alpaca'].map(id=>({id,label:id,shot:null,crop:[0,0,.3,.3]}));
const ids=pool=>pool.map(c=>c.id);

test('Only acquired and printed memories join the scenery. No confirmed letter means no envelope',()=>{
  const changed={...entries,lamp:{step:'ready'},board:{step:'asked'}};
  const [first,mid,last]=rollDeck({lang:'zh',post:{group,entries:changed}});
  assert.deepEqual(ids(first),['gate','island']);
  assert.deepEqual(ids(last),['return','home','terrace']);
  assert.deepEqual(ids(mid),['books','science','residence','lake','photo-books','photo-flame','photo-vents','photo-table']);
  assert.deepEqual(ids(rollDeck({lang:'en',leaf:null})[0]),['gate','island','letter']);
  assert.deepEqual(ids(rollDeck({lang:'en',leaf:'__proto__'})[0]),ids(first));
});

test('Each bilingual edit is reachable and persists as three references without player text',()=>{
  for(const lang of ['zh','en'])for(const leaf of [null,'green','gold','umber']){
    const deck=rollDeck({lang,state,post:{group,entries},chalk,leaf,lake});
    assert.deepEqual(deck.map(pool=>pool.length),[3,16,4]);
    for(const pool of deck)for(const card of pool){
      assert.ok(card.title&&card.line&&card.source);
      assert.doesNotMatch(JSON.stringify(card),/NOT FOR/);
    }
    let saved=null;
    const desk={localStorage:{getItem:()=>saved,setItem(_,data){saved=data;}}};
    for(const a of deck[0])for(const b of deck[1])for(const c of deck[2]){
      const frames=[a.id,b.id,c.id];
      const result=saveRoll(readRoll(desk),frames,desk);
      assert.equal(result.status,'ok');
      const cards=locateFrames(deck,result.frames);
      assert.deepEqual(ids(cards),frames);
      assert.ok(saved.length<82);
      const line=rollCoda(cards,state,lang);
      assert.ok(line);assert.doesNotMatch(line,/NOT FOR/);
    }
  }
});

test('Bookends, the two leaves and a shared portrait subject each have a distinct ending',()=>{
  const deck=rollDeck({lang:'en',state,post:{group,entries},leaf:'gold'});
  const end=(frames,packed='leaf')=>rollCoda(locateFrames(deck,frames),{...state,packed},'en');
  assert.match(end(['gate','books','return']),/four years/);
  assert.match(end(['leaf-gold','science','terrace']),/One leaf/);
  assert.match(end(['island','photo-lamp','group']),/lamp on/);
  assert.match(end(['island','photo-flame','group'],'annotated'),/D → C → A → B/);
  assert.match(end(['island','photo-flame','home'],null),/envelope open/);
});

test('Keep the entire camera frame and the exact crop of every narrow reading negative',()=>{
  for(const {frame} of prints.concat([{frame:[0,0,1,1]}])){
    const [x,y,w,h,dx,dy,dw,dh]=fitPhoto(1080,568,frame,756,504,false);
    assert.deepEqual([x,y,w,h],[1080*frame[0],568*frame[1],1080*frame[2],568*frame[3]]);
    assert.ok(dx>=-1e-8&&dy>=-1e-8&&dx+dw<=756.0001&&dy+dh<=504.0001);
    assert.ok(Math.abs(w/h-dw/dh)<1e-8);
    assert.ok(Math.abs(dx)<1e-8||Math.abs(dy)<1e-8);
  }
});
