# 13. @nestjs/cache-manager + cache-manager v7 (Keyv)

Cache đa tầng (memory LRU + Redis) qua API thống nhất, có interceptor cho GET.

## Là gì & cung cấp gì

`@nestjs/cache-manager` (12.0.0) + `cache-manager` (7.2.9) + `keyv` (5.6.0) + `@keyv/redis`
(5.1.6) + `cacheable` (2.5.0): v7 đổi model sang **Keyv stores** — store đầu là chính,
các store sau là fallback.

## Cài đặt

```bash
pnpm add @nestjs/cache-manager cache-manager keyv @keyv/redis cacheable
```

## Cách project này dùng

- `apps/api/src/app.module.ts` — `CacheModule.registerAsync`:
  ```ts
  stores: [
    new Keyv({ store: new KeyvCacheableMemory({ ttl: 60_000, lruSize: 500 }) }),
    createKeyv(redisUrl),
  ]
  ```
  (L1 memory trước, Redis phía sau — đúng docs chính thức.)
- Interceptor: `apps/api/src/modules/pipeline/cached.controller.ts` —
  `@UseInterceptors(CacheInterceptor)` + `@CacheKey('slow-timestamp')` + `@CacheTTL(10_000)`
  (ms!) trên `GET /pipeline/cached-slow`.
- API trực tiếp: cùng file `GET /pipeline/cache-raw` — `cacheManager.get/set(key, value, 5_000)`.
- Guard round-trip: `apps/api/src/modules/pipeline/cache.redis.spec.ts` — unit test set/get/delete
  qua Keyv Redis, tự skip khi không có infra.

## Gotchas

- **TTL là MILLISECONDS** ở cache-manager v7 (v4 cũ là giây) — `set(k, v, 60)` = 60ms.
- **Miss trả `undefined`**, không phải `null`.
- Có báo cáo lỗi flaky (nestjs/nest#14580) — pin version + giữ unit test round-trip làm
  nghi thức sau mỗi lần nâng cấp.
- `CacheInterceptor` chỉ cache GET và bỏ qua response không cache được (stream…); route cần
  `@CacheKey` riêng nếu cùng path nhưng query khác nhau (custom `trackBy` khi cần).
- Auth hoá cache: response kèm dữ liệu user-private thì đừng dùng interceptor toàn cục —
  key phải phân theo user (`trackBy`).

## Links

- https://docs.nestjs.com/techniques/caching
- https://github.com/jaredwray/cacheable (cache-manager v7 + Keyv)
- https://github.com/jaredwray/keyv
