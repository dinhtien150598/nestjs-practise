# 15. @nestjs/schedule (cron / interval / timeout)

Chạy việc định kỳ ngay trong process — khai báo decorator hoặc thêm/xoá lúc runtime.

## Là gì & cung cấp gì

`@nestjs/schedule` (12.0.2): `ScheduleModule.forRoot()`, decorator `@Cron` / `@Interval` /
`@Timeout`, và `SchedulerRegistry` để quản lý job động.

## Cài đặt

```bash
pnpm add @nestjs/schedule
```

## Cách project này dùng

- `apps/worker/src/worker.module.ts` — `ScheduleModule.forRoot()`; app chạy bằng
  `NestFactory.createApplicationContext` (không HTTP) trong `apps/worker/src/main.ts`.
- `apps/worker/src/schedules/schedules.service.ts`:
  - `@Cron('3 * * * * *', { name: 'minute-mark', timeZone: 'Asia/Ho_Chi_Minh' })`,
  - `@Interval('analytics-tick', 20_000)` — tự emit event cho listener demo,
  - `@Timeout('boot-banner', 1_500)`,
  - `onApplicationBootstrap` — `schedulerRegistry.addInterval('dynamic-demo', setInterval(...))`.
- Producer dùng luôn `@Interval` trong `apps/worker/src/analytics/analytics.producer.service.ts`.

## Gotchas

- **Đặt `name` cho mọi job** — không name thì không xoá/đọc được qua SchedulerRegistry.
- Tránh mốc `:00`/`:30` trong cron — cả thế giới chạy đúng lúc đó; dùng `3 * * * * *` kiểu vậy.
- `@Interval`/`@Timeout` nhận ms; `@Cron` nhận cron expression 6 trường (có giây).
- App không HTTP dùng `createApplicationContext` — process sống nhờ timers/workers,
  `enableShutdownHooks()` vẫn cần cho tắt sạch.
- Timezone đặt trong options, không nằm trong expression.

## Links

- https://docs.nestjs.com/techniques/task-scheduling
- https://crontab.guru (soạn expression)
