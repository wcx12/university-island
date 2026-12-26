import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createSixPuzzle,seats} from './six-puzzle.js';
import {createChalkRelay,triangles,suggestSeat} from './chalk-relay.js';

test('A dashed opening and a solid opening both lead to a second, opposite triangle without moving seats',()=>{
  const puzzle=createSixPuzzle();
  assert.deepEqual(triangles(puzzle),[{seats:'ABD',kind:'friends'},{seats:'DEF',kind:'strangers'}]);
  for(const [lead,reply] of [['BAD','FDE'],['DEF','ADB']]){
    const relay=createChalkRelay(puzzle,'zh');
    const play=letters=>{for(const letter of letters)relay.pick(letter);};
    play(lead);
    assert.equal(relay.action,'pass');
    assert.equal(relay.act(),null);
    assert.deepEqual(puzzle.selected,[]);
    assert.equal(relay.first.seats,[...lead].sort().join(''));
    play(lead);
    assert.equal(relay.action,'ask');
    assert.equal(relay.pair,null);
    relay.act();
    assert.ok(relay.marker.erase);
    play(lead);
    play(reply);
    const pair=relay.act();
    assert.equal(relay.action,'keep');
    assert.ok(relay.summary.includes([...reply].sort().join(' · ')));
    assert.doesNotMatch(relay.summary,/再找/);
    assert.equal(pair.second.kind,relay.target);
    assert.notEqual(pair.first.kind,pair.second.kind);
    assert.deepEqual(relay.pair,pair);
    play(reply);
    assert.equal(relay.pair,null);
  }
});

test('Classmates give a legal single move from every partial choice on shuffled seating charts',()=>{
  const puzzle=createSixPuzzle();
  const labels=seats.map(([id])=>id);
  const set=state=>{
    for(const label of puzzle.selected)puzzle.pick(label);
    for(const label of state)puzzle.pick(label);
  };
  for(let layout=0;layout<12;layout++){
    const answers=triangles(puzzle);
    assert.deepEqual(new Set(answers.map(a=>a.kind)),new Set(['friends','strangers']));
    for(const goal of ['','friends','strangers'])for(let mask=0;mask<64;mask++){
      const start=labels.filter((_,i)=>mask&(1<<i));
      if(start.length>3)continue;
      set(start);
      let moves=0;
      while(!(goal?puzzle.result===goal:['friends','strangers'].includes(puzzle.result))){
        const original=puzzle.selected.slice();
        const clue=suggestSeat(puzzle,goal);
        assert.deepEqual(puzzle.selected,original);
        assert.equal(clue.erase,original.includes(clue.label));
        assert.ok(clue.keep.every(x=>original.includes(x)));
        assert.ok(++moves<=6);
        puzzle.pick(clue.label);
      }
      assert.equal(suggestSeat(puzzle,goal),null);
    }
    puzzle.next();
  }
});

test('A hint never picks a seat or gives the player a print. Shuffling clears the copied triangle',()=>{
  const puzzle=createSixPuzzle(),relay=createChalkRelay(puzzle,'en');
  for(const id of 'ABC')relay.pick(id);
  relay.act();
  assert.deepEqual(puzzle.selected,['A','B','C']);
  assert.equal(relay.marker.label,'C');
  assert.match(relay.prompt,/Blue hoodie/);
  relay.pick('C');relay.act();
  assert.equal(relay.marker.label,'D');
  relay.pick('D');relay.act();
  assert.equal(relay.target,'strangers');assert.match(relay.summary,/A · B · D/);
  relay.next();
  assert.equal(relay.first,null);
  assert.equal(relay.marker,null);
  assert.equal(relay.summary,'');
  assert.equal(relay.prompt,'');
  assert.equal(relay.action,'ask');
  assert.deepEqual(puzzle.selected,[]);
});
