import test from 'node:test';
import assert from 'node:assert/strict';
import {researchDraw, researchFamilies, researchHand, researchOrders, researchShortHand, researchWaits} from './nine-gates-research.js';

// Independent finite check: construct every winning hand by ADDING sets and
// a pair, then remove a tile. There is no four-copy cap or canonical scan.
// Each count is a single digit in a base larger than the entire hand.
function enumerateFullWaits(n, m) {
  const ranks = 3*n, base = 3*m+3;
  const place = Array.from({length:ranks}, (_,i)=>base**i);
  const sets = place.map(unit=>3*unit);
  for (let i=0; i<ranks-2; i++) sets.push(place[i]+place[i+1]+place[i+2]);
  const wins = new Set();
  function addSets(start, left, hand) {
    if (left === 0) {
      for (const unit of place) wins.add(hand+2*unit);
      return;
    }
    for (let i=start; i<sets.length; i++) addSets(i,left-1,hand+sets[i]);
  }
  addSets(0,m,0);
  const waiting = new Map();
  for (const win of wins) {
    for (const [i,unit] of place.entries()) {
      if (Math.floor(win/unit)%base === 0) continue;
      const hand = win-unit;
      waiting.set(hand, (waiting.get(hand) ?? 0) | (1<<i));
    }
  }
  const full = [];
  for (const [hand,mask] of waiting) {
    if (mask === (1<<ranks)-1) full.push(place.map(unit=>Math.floor(hand/unit)%base).join(','));
  }
  return full.sort();
}

test('the theorem families are exactly the full waits in each playable order, including hands exceeding four copies', () => {
  for (const n of researchOrders) {
    for (let m=0; m<=n; m++) assert.deepEqual(enumerateFullWaits(n,m), []);
    const predicted = researchFamilies.map(id=>researchHand(n,id).join(',')).sort();
    assert.deepEqual(enumerateFullWaits(n,n+1), predicted);
  }
});

test('every abstract draw and live draw has the right multiplicities, pair and melds', () => {
  for (const n of researchOrders) {
    for (const id of researchFamilies) {
      const counts = researchHand(n,id);
      const ranks = counts.map((_,i)=>i+1);
      assert.equal(counts.length,3*n);
      assert.equal(counts.reduce((sum,count)=>sum+count),3*(n+1)+1);
      assert(Math.max(...counts)<=4);
      const waits = researchWaits(counts);
      assert.deepEqual(waits.abstract,ranks);
      assert.deepEqual(waits.live,ranks.filter(rank=>counts[rank-1]<4));
      assert.equal(waits.live.length,ranks.length-(id==='A' ? 0 : id==='E' ? 2 : 1));
      for (const draw of ranks) {
        const completed = counts.slice();
        completed[draw-1]++;
        const {pair,melds,held,remaining,abstract,live} = researchDraw(counts,draw);
        assert(abstract);
        assert.equal(live,Math.max(...completed)<=4);
        assert.equal(held,completed[draw-1]-1);
        assert.equal(remaining,4-held);
        assert.equal(melds.length,n+1);
        const reconstructed = Array(3*n).fill(0);
        reconstructed[pair-1]=2;
        for (const [a,b,c] of melds) {
          assert((a===b && b===c) || (a+1===b && b+1===c));
          for (const rank of [a,b,c]) reconstructed[rank-1]++;
        }
        assert.deepEqual(reconstructed,completed);
      }
    }
  }
});

test('unavailable draws can still have a structural witness, and valid draws can fail structurally', () => {
  const b = researchHand(3,'B');
  const fifth = researchDraw(b,6);
  assert.equal(fifth.held,4); assert.equal(fifth.remaining,0);
  assert(fifth.abstract && !fifth.live);
  assert.deepEqual(researchHand(2,'E'),[0,1,4,4,1,0]);
  const altered = [3,1,1,2,0,1,1,1,3];
  assert.deepEqual(researchWaits(altered),{abstract:[1,4,5],live:[1,4,5]});
  assert.deepEqual(researchDraw(altered,2),{draw:2,held:1,remaining:3,abstract:false,live:false,pair:null,melds:[]});
  assert.equal(researchHand(1,'A'),null);
  assert.equal(researchHand(3,'not-a-family'),null);
  assert.equal(researchDraw(b,10),null);
  assert.equal(researchDraw([1,2],1),null);
  assert.equal(researchDraw(b.map(()=>4),2),null);
});

test('taking 1-2-3 out of Nine Gates loses the full wait despite four copies of rank 2 being available', () => {
  for (const n of researchOrders) {
    const shorter = researchShortHand(n);
    const expected = [1,...Array.from({length:n},(_,i)=>(i+1)*3)];
    assert.equal(shorter.reduce((sum,count)=>sum+count),3*n+1);
    assert.deepEqual(researchWaits(shorter),{abstract:expected,live:expected});
    assert.equal(researchDraw(shorter,2).remaining,4);
    assert.equal(researchDraw(shorter,2).abstract,false);
    for (const rank of expected) assert.equal(researchDraw(shorter,rank).melds.length,n);
  }
});
