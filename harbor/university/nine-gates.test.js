import test from 'node:test';
import assert from 'node:assert/strict';
import {rounds, solveDraw, winningDraws} from './nine-gates.js';

test('all nine classical draws and the three altered waits have exact tile witnesses', () => {
  const expected = [[1, 2, 3, 4, 5, 6, 7, 8, 9], [1, 4, 5]];
  for (const [i, round] of rounds.entries()) {
    const hand = Object.freeze([...round.hand].reverse());
    assert.deepEqual(winningDraws(hand), expected[i]);
    for (const draw of expected[i]) {
      const {pair, melds} = solveDraw(hand, draw);
      assert.equal(melds.length, 4);
      for (const [a, b, c] of melds) {
        assert.ok((a === b && b === c) || (a + 1 === b && b + 1 === c));
      }
      const sorted = ranks => ranks.sort((a, b) => a - b);
      assert.deepEqual(sorted([pair, pair, ...melds.flat()]), sorted([...hand, draw]));
    }
  }
});

test('rejects impossible draws, fifth copies and wins outside the table rules', () => {
  assert.equal(solveDraw(rounds[0].hand, '3'), null);
  assert.equal(solveDraw(rounds[0].hand, 0), null);
  assert.equal(solveDraw(rounds[0].hand.slice(1), 1), null);
  assert.equal(solveDraw([0, ...rounds[0].hand.slice(1)], 2), null);
  assert.equal(solveDraw([1, 1, 1, 1, 2, 3, 4, 5, 6, 7, 8, 9, 9], 1), null);
  assert.equal(solveDraw([1, 1, 2, 2, 3, 3, 4, 4, 6, 6, 8, 8, 9], 9), null);
});
