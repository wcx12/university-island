import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sqliteState} from './local-sqlite.mjs';
import {ChatBudget} from './budget.mjs';

const bucketA = 'a'.repeat(64);
const bucketB = 'b'.repeat(64);
const reserve = (limiter, bucket) => limiter.fetch(new Request('https://limiter.internal/reserve', {method: 'POST', body: bucket}));

test('reserves atomically, retains both limits across instance replacement, and resets at UTC midnight', async t => {
  t.mock.timers.enable({apis: ['Date'], now: Date.UTC(2026, 10, 28, 23, 59, 58)});
  const ctx = sqliteState(), env = {WOLF_IP_DAILY_LIMIT: '2', WOLF_DAILY_LIMIT: '3'};
  const worker = new ChatBudget(ctx, env);
  const calls = await Promise.all(Array.from({length: 8}, () => reserve(worker, bucketA)));
  assert.equal(calls.filter(r => r.status === 204).length, 2);
  assert.equal(calls.filter(r => r.status === 429).length, 6);
  assert.equal(calls.find(r => r.status === 429).headers.get('Retry-After'), '2');
  const restarted = new ChatBudget(ctx, env);
  assert.equal((await reserve(restarted, bucketA)).status, 429);
  assert.equal((await reserve(restarted, bucketB)).status, 204);
  assert.equal((await reserve(restarted, bucketB)).status, 429);
  t.mock.timers.tick(2_000);
  assert.equal((await reserve(restarted, bucketA)).status, 204);
  assert.deepEqual(ctx.storage.sql.exec('SELECT bucket FROM counters ORDER BY bucket').toArray().map(row => row.bucket), [bucketA, 'global']);
});

test('rejects malformed buckets without spending budget and lets the owner pause either limit', async () => {
  const ctx = sqliteState();
  const worker = new ChatBudget(ctx, {WOLF_DAILY_LIMIT: '1'});
  assert.equal((await reserve(worker, '192.0.2.1')).status, 400);
  assert.equal((await reserve(worker, bucketB)).status, 204);
  for (const key of ['WOLF_DAILY_LIMIT', 'WOLF_IP_DAILY_LIMIT']) {
    const paused = new ChatBudget(sqliteState(), {[key]: '0'});
    assert.equal((await reserve(paused, bucketA)).status, 429);
  }
});
