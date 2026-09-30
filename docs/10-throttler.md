# 10. @nestjs/throttler (rate limiting)

Giới hạn số request theo tracker (IP) — chống abuse, đặt hạn mức per-route.

## Là gì & cung cấp gì

`@nestjs/throttler` (6.7.1): global guard + decorator `@Throttle`/`@SkipThrottle`,
header `x-ratelimit-*`, storage in-memory (mặc định) hoặc Redis.

## Cài đặt

```bash
pnpm add @nestjs/throttler
```

## Cách project này dùng

- `apps/api/src/app.module.ts` — `ThrottlerModule.forRootAsync` (TTL/limit từ env, TTL là **ms**),
  guard toàn cục qua **`AppThrottlerGuard`** (xem dưới), KHÔNG dùng ThrottlerGuard gốc.
- Per-route: `apps/api/src/modules/pipeline/pipeline.controller.ts` —
  `@Throttle({ default: { limit: 2, ttl: 10_000 } })` trên `GET /pipeline/strict`
  (request thứ 3 trong 10s → 429). Login cũng throttle 5/phút ở auth.controller.
- **GraphQL-aware**: `apps/api/src/setup/app-throttler.guard.ts` — override
  `getRequestResponse()` lấy req/res từ `GqlExecutionContext` khi `context.getType() === 'graphql'`.

## Gotchas

- **Base gọi `getRequestResponse(context)` KHÔNG await** — override PHẢI là method đồng bộ.
  Đặt `async` là destructuring ra `undefined` → `req.ip` nổ `Cannot read properties of undefined`
  ở mọi request GraphQL.
- Guard gốc đọc request qua `switchToHttp` — dưới Apollo context rỗng, bắt buộc guard con
  (như trên) nếu app có GraphQL.
- TTL v6 tính **ms** (không phải giây như v4).
- Tracker mặc định `req.ip` — đứng sau proxy cần `app.set('trust proxy', ...)` hoặc
  custom `getTracker`, kẻo rate-limit cả NAT gateway.
- Throttle toàn cục làm e2e "vemilitary" — login 5/phút là đủ để suite e2e ăn 429 nếu
  chạy nhiều lần liên tiếp; thiết kế route login throttle riêng và test tính chuyện đó.

## Links

- https://docs.nestjs.com/security/rate-limiting
- https://github.com/nestjs/throttler
