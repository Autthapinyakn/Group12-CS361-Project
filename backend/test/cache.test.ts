import { test } from 'node:test';
import assert from 'node:assert/strict';
import { beginRequest, cached, cacheStats, invalidate } from '../src/lib/cache';

function counter() {
  let calls = 0;
  return { load: async () => ++calls, calls: () => calls };
}

test('caches within the TTL and counts hits', async () => {
  process.env.CACHE_TTL_SECONDS = '60';
  invalidate();
  beginRequest({ bypass: false });
  const c = counter();
  assert.equal(await cached('k1', c.load), 1);
  assert.equal(await cached('k1', c.load), 1);
  assert.equal(c.calls(), 1);
  assert.deepEqual(cacheStats(), { cacheHits: 1, cacheMisses: 1 });
});

test('TTL 0 disables the cache (V6 baseline)', async () => {
  process.env.CACHE_TTL_SECONDS = '0';
  invalidate();
  const c = counter();
  await cached('k2', c.load);
  await cached('k2', c.load);
  assert.equal(c.calls(), 2);
});

test('?fresh=1 requests bypass the cache; invalidate drops entries', async () => {
  process.env.CACHE_TTL_SECONDS = '60';
  invalidate();
  const c = counter();
  beginRequest({ bypass: false });
  await cached('k3', c.load);
  beginRequest({ bypass: true });
  assert.equal(await cached('k3', c.load), 2);
  beginRequest({ bypass: false });
  invalidate('k3');
  assert.equal(await cached('k3', c.load), 3);
});

test('null results are not cached (unknown curriculum may be created later)', async () => {
  process.env.CACHE_TTL_SECONDS = '60';
  invalidate();
  beginRequest({ bypass: false });
  let calls = 0;
  const load = async () => { calls++; return null; };
  await cached('k4', load);
  await cached('k4', load);
  assert.equal(calls, 2);
});
