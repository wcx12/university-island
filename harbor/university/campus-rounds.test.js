import test from 'node:test';
import assert from 'node:assert/strict';
import {periods,readingPeriod} from './campus-time.js';
import {createRounds,nextVisit,visitRemark} from './campus-rounds.js';
import {elevenMeetingPlaces} from './content.js';

test('all five time slots lead through all four real meetings in distinct orders',()=>{
  const routes=new Set();
  for(const [period] of periods){
    const timetable=createRounds(period);
    const order=[timetable.first];
    for(let i=0;i<3;i++) order.push(timetable.next(order.at(-1)));
    assert.equal(timetable.next(order.at(-1)),order[0]);
    assert.deepEqual(new Set(order),new Set(elevenMeetingPlaces.map(p=>p.id)));
    for(const id of order){
      assert.match(visitRemark(id,'zh'),/[\u4E00-\u9FFF]/);
      assert.match(visitRemark(id,'en'),/[A-Za-z]/);
    }
    routes.add(order.join());
  }
  assert.equal(routes.size,periods.length);
});

test('a time change honours meetings, does not skip failed paths, and ignores stale stops',()=>{
  const rounds=createRounds('day'),attempts=[];
  const request=ok=>id=>{attempts.push(id);return ok;};
  const here=rounds.first;
  rounds.reserve();
  rounds.update('sunset',90,here,false,request(true));
  rounds.update('dawn',58,here,false,request(true));
  rounds.update('night',15,here,true,request(true));
  assert.deepEqual(attempts,[]);
  rounds.update('night',.1,here,false,request(false));
  assert.deepEqual(attempts,['center']);
  rounds.update('night',10,here,false,request(true));
  assert.equal(attempts.length,1);
  rounds.update('night',3,here,false,request(true));
  assert.deepEqual(attempts,['center','center']);
  rounds.update('night',78,'center',false,request(true));
  assert.equal(attempts.at(-1),nextVisit('night','center'));
});

test('the illustrated edition reads the chosen period without writing, including with blocked storage',()=>{
  for(const [period] of periods) {
    const host={localStorage:{getItem:key=>key==='university-island.campus-time'?period:null}};
    assert.equal(readingPeriod(host,0),period);
    assert.equal(nextVisit(period),createRounds(period).first);
  }
  assert.equal(readingPeriod({get localStorage(){throw Error('denied');}},6),'dawn');
  assert.equal(readingPeriod({localStorage:{getItem:()=>'<img>'}},17),'sunset');
});
