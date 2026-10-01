import { Controller, Get, Inject, UseInterceptors } from '@nestjs/common';
import {
  CacheInterceptor,
  CacheKey,
  CacheTTL,
  CACHE_MANAGER,
} from '@nestjs/cache-manager';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import type { Cache } from 'cache-manager';
import { pipelineSleep } from './pipeline-sleep.js';

/**
 * CacheInterceptor demo on top of cache-manager v7 (Keyv stores — see the
 * CacheModule wiring in AppModule):
 * - first hit: sleeps 1.2s, result cached in Redis under `slow-timestamp`
 * - next hits within TTL: instant — response timing proves the hit
 *
 * cache-manager v7 TTL is MILLISECONDS; misses return `undefined`.
 */
@ApiTags('pipeline')
@Controller({ path: 'pipeline' })
export class CachedController {
  constructor(@Inject(CACHE_MANAGER) private readonly cacheManager: Cache) {}

  @Get('cached-slow')
  @UseInterceptors(CacheInterceptor)
  @CacheKey('slow-timestamp')
  @CacheTTL(10_000)
  @ApiOperation({ summary: 'First call ~1.2s, cached 10s after that' })
  async cachedSlow(): Promise<{ computedAt: string }> {
    await pipelineSleep(1_200);
    return { computedAt: new Date().toISOString() };
  }

  @Get('cache-raw')
  @ApiOperation({ summary: 'Direct CacheManager API (get/set, ms TTL)' })
  async cacheRaw(): Promise<{ value: string | undefined }> {
    const existing = await this.cacheManager.get<string>('raw-demo');
    if (existing) return { value: existing };
    const token = `demo-${Date.now()}`;
    await this.cacheManager.set('raw-demo', token, 5_000);
    return { value: token };
  }
}
