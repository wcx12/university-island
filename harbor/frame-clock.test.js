import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFrameClock } from './frame-clock.js';

function displayFrames(hz, seconds) {
  return Array.from({ length: hz * seconds + 1 }, (_, i) => i * 1000 / hz + (i % 2) * .7);
}

test('active animation draws every display callback and preserves elapsed time on common refresh rates', () => {
  for (const hz of [24, 30, 60, 75, 90, 120, 144]) {
    const clock = createFrameClock();
    const times = displayFrames(hz, 5);
    let elapsed = 0;
    for (const t of times) {
      const dt = clock.sample(t);
      assert.notEqual(dt, null);
      elapsed += dt;
    }
    assert.ok(Math.abs(elapsed - (times.at(-1) - times[0]) / 1000) < 1e-9);
    assert.equal(clock.sample(times.at(-1)), null);
  }
});

test('overview and dialogue retain their low drawing budgets without rounding to a slower display divisor', () => {
  for (const hz of [60, 75, 90, 120, 144]) {
    for (const interval of [1000/30, 180]) {
      const clock = createFrameClock();
      const times = displayFrames(hz, 9);
      let draws = 0;
      for (const t of times) if (clock.sample(t,interval) !== null) draws++;
      assert.ok(Math.abs(draws - (1 + 9000/interval)) <= 1);
    }
  }
});

test('resuming control discards paused time and bounds the first step after a long stall', () => {
  const clock = createFrameClock();
  assert.equal(clock.sample(0,180), 0);
  assert.equal(clock.sample(16,180), null);
  assert.equal(clock.sample(80), 0);
  assert.equal(clock.sample(96), .016);
  assert.equal(clock.sample(196), .1);
  assert.equal(clock.sample(5000), .15);
  clock.reset();
  assert.equal(clock.sample(9000), 0);
  assert.equal(clock.sample(9016), .016);
});
