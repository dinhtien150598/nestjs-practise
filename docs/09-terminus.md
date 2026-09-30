# 9. @nestjs/terminus (health checks)

Endpoint `/health` tổng hợp tình trạng mọi dependency — thứ k8s/monitoring poll.

## Là gì & cung cấp gì

`@nestjs/terminus` (12.1.0): `HealthCheckService`, indicator có sẵn (DB, memory, disk…) và —
quan trọng ở v12 — **API indicator mới**: `HealthIndicatorService`.

## Cài đặt

```bash
pnpm add @nestjs/terminus
```

## Cách project này dùng

- `apps/api/src/modules/health/health.indicators.ts` — 4 custom indicator viết bằng API mới:
  ```ts
  this.healthIndicatorService.check('typeorm')
    .attempt(async () => { await ds.query('SELECT 1'); return { database: '...' }; })
    .withTimeout(2_000);
  ```
  TypeORM (SELECT 1), Prisma (`$queryRaw`), Redis (PING client tạm, tôn trọng AbortSignal),
  + indicator demo `degraded`/`down`.
- `apps/api/src/modules/health/health.controller.ts` — `GET /health` (3 indicator thật),
  `GET /health/demo` (degraded = 200, down = 503).
- Indicators đăng ký là `providers` của `HealthModule`, `TerminusModule` import vào.

## Gotchas

- **API cũ đã xoá ở v12**: không còn `HealthIndicator` base class, không còn
  `HealthCheckError`. Đổi hẳn sang `HealthIndicatorService` — code mẫu StackOverflow cũ
  gần như chắc chắn là API đã chết.
- **Không dùng option `{ timeout }`** trên built-in indicator (deprecated, phát warning) —
  dùng `.withTimeout(ms)` của builder.
- `attempt()` trả builder (PromiseLike) — chain `.withTimeout()`/`.cacheFor()` rồi return.
- `degraded` vẫn HTTP 200 (overall `degraded`); chỉ `down` mới 503 — phân biệt để alarm đúng.
- Quên đăng ký indicator vào `providers` của module = `UnknownDependenciesException` ở controller.

## Links

- https://docs.nestjs.com/recipes/terminus
- https://github.com/nestjs/terminus
