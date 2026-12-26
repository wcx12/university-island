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

test('sub-millisecond refresh jitter does not alternate long and short overview frames', () => {
  // An extract from a 60 Hz phone-sized overview. Each number is the time
  // between display callbacks, before deciding whether to draw.
  const intervals = [
    17.3,16,16.4,16.7,16.6,17.6,15.9,16.6,16.7,16.6,16.6,17,16.7,16.4,16.6,16.8,
    16.7,16.5,16.7,16.7,16.6,16.8,16.5,17,16.6,16.7,16.4,16.7,16.7,16.8,16.7,16.7,
    16.4,16.7,16.7,16.9,16.5,16.6,16.6,16.7,16.6,16.7,17.5,16.7,15.8,16.7,16.7,16.8,
    16.8,16.6,16.7,16.7,17.1,16.1,16.6,16.7,16.7,16.5,16.6,16.9,17.4,16,16.7,16.6,
  ];
  const step = 1000 / 30;
  for (let offset = 0; offset < 12; offset++) {
    const clock = createFrameClock();
    let time = 0, elapsed = 0;
    assert.equal(clock.sample(0, step), 0);
    for (let i = 0; i < 52; i++) {
      time += intervals[i + offset];
      const dt = clock.sample(time, step);
      if (i % 2 === 0) assert.equal(dt, null);
      else {
        assert.ok(dt > .031 && dt < .036, 'unexpected interval ' + dt);
        elapsed += dt;
      }
    }
    assert.ok(Math.abs(elapsed - time / 1000) < 1e-9);
  }
});

test('early tolerance does not apply to a short interval after a late draw', () => {
  const clock = createFrameClock();
  const step = 1000 / 30;
  assert.equal(clock.sample(0, step), 0);
  assert.equal(clock.sample(31, step), null);
  assert.equal(clock.sample(49, step), .049);
  assert.equal(clock.sample(66.5, step), null);
  assert.equal(clock.sample(82, step), .033);
  // Stay on the original timeline, including non-integral refresh ratios.
  assert.equal(clock.sample(100, step), .018);
  assert.equal(clock.sample(100, step), null);
});

test('long overview sessions follow the display without cumulative clock drift', () => {
  for (const hz of [59.94, 60, 60.06, 75, 90, 120, 144, 240]) {
    const clock = createFrameClock();
    let draws = 0, elapsed = 0, end = 0;
    const step = 1000 / 30;
    for (let i = 0; i <= Math.floor(hz * 120); i++) {
      const time = Math.round((i * 1000 / hz + .45 * Math.sin(1.183 * i)) * 10) / 10;
      const dt = clock.sample(time, step);
      if (dt === null) continue;
      if (i && hz % 30 === 0) assert.ok(dt > .031 && dt < .036, hz + ' Hz');
      draws++;
      elapsed += dt;
      end = time;
    }
    assert.ok(Math.abs(draws - 3601) <= 1, hz + ' Hz');
    assert.ok(Math.abs(elapsed - end / 1000) < 1e-8);
  }
});
