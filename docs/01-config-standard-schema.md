# 1. @nestjs/config + Standard Schema (zod) cho env

Config tập trung, namespaced, validate fail-fast lúc bootstrap — không rải `process.env` khắp code.

## Là gì & cung cấp gì

`@nestjs/config` (12.0.1): nạp `.env` vào `ConfigService`; hỗ trợ namespace qua `registerAs`,
custom validate/load factories, `{ infer: true }` cho typed access. Nest 12 cho phép
`validationSchema` nhận **mọi** Standard Schema (zod/valibot/joi≥18) — project dùng
`validate` fn với zod để kiểm soát hoàn toàn thông báo lỗi.

## Cài đặt

```bash
pnpm add @nestjs/config zod dotenv
```

## Cách project này dùng

- `apps/api/src/config/env.validation.ts` — `envSchema` (zod 4) + `validateEnv()`:
  `z.coerce.number()` cho port, `.default()` cho mọi biến, lỗi gộp 1 message lúc boot.
- `apps/api/src/config/*.config.ts` — `registerAs('app'|'database'|'redis'|'rabbitmq'|'nats'|'kafka'|'jwt')`,
  mỗi file export thêm `type XConfig` dùng ở chỗ cần kiểu.
- `apps/api/src/app.module.ts` — `ConfigModule.forRoot({ isGlobal, cache, load: [...], validate })`;
  `validate` trả `{ ...raw, ...parsed }` để vừa có namespace vừa có flat key.
- Đọc giá trị: `config.get('database', { infer: true })` (object) hoặc
  `config.get<string>('jwt.accessSecret')` (path phẳng).

## Gotchas

- **`get('x', { infer: true })` trả về kiểu factory-host** (`(() => T) & ConfigFactoryKeyHost<T>`),
  không phải `T` thuần — gán vào biến kiểu `XConfig` cần `as unknown as XConfig`, hoặc đọc
  path phẳng rồi tự đảm bảo kiểu (xem `apps/api/src/modules/auth/auth.service.ts`, getter `jwtConfig`).
- `typeof registerAs(...)` **không phải** kiểu object config — đó là kiểu hàm factory.
  Muốn interface phẳng, tự khai báo (xem `apps/api/src/config/jwt.config.ts`).
- Env **KHÔNG tự áp default** nếu không qua `validate`/schema — mọi biến bắt buộc phải có
  entry trong `envSchema`, không sẽ vỡ runtime lúc 3h sáng.
- `.env` không được commit; `.env.example` là nguồn chân lý về danh sách biến.

## Links

- https://docs.nestjs.com/techniques/configuration
- https://zod.dev
- https://github.com/standard-schema/standard-schema
