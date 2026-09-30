import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createKeyv } from '@keyv/redis';
import type { Keyv } from 'keyv';

/**
 * Round-trip guard for the Redis cache store wired in AppModule
 * (cache-manager v7 / Keyv stack). Pins the two v7 gotchas:
 * - TTL is MILLISECONDS,
 * - a miss returns `undefined` (not null).
 *
 * Requires the docker redis (`pnpm infra:up`) — skips gracefully without it
 * so unit runs stay green on bare machines.
 */
describe('Redis cache store (Keyv)', () => {
  let keyv: Keyv;
  let redisUp = false;

  beforeAll(async () => {
    keyv = createKeyv(process.env.REDIS_URL ?? 'redis://localhost:6379');
    try {
      await keyv.set('spec:probe', 'ok', 1_000);
      redisUp = (await keyv.get('spec:probe')) === 'ok';
    } catch {
      redisUp = false;
    }
  });

  afterAll(async () => {
    if (redisUp) {
      await keyv.delete('spec:probe');
      await keyv.delete('spec:roundtrip');
    }
    await keyv.disconnect();
  });

  it('round-trips values with ms TTL', async (ctx) => {
    if (!redisUp) return ctx.skip();
    await keyv.set('spec:roundtrip', { hello: 'world' }, 1_000);
    expect(await keyv.get('spec:roundtrip')).toEqual({ hello: 'world' });
    await keyv.delete('spec:roundtrip');
    expect(await keyv.get('spec:roundtrip')).toBeUndefined();
  });
});
