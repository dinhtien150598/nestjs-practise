# 26. @nestjs/observe (observability — experimental)

Agent APM chính thức của Nest: tự instrument traces/errors/logs/jobs quanh request
lifecycle, ship về collector của Nest (observe.nestjs.com).

## Là gì & cung cấp gì

`@nestjs/observe` (0.3.3, **0.x — experimental**). Khác OpenTelemetry: không cần
collector tự chạy, span được đặt tên theo **class/method của bạn** (agent nhìn thấy
Nest từ bên trong, không wrap từ ngoài).

Tự thu mà không viết code span nào:

- HTTP request, GraphQL operation, RPC (TCP/NATS/gRPC), WebSocket gateway message,
  BullMQ job, cron/interval/timeout job của `@nestjs/schedule`.
- Database query span (pg/mysql2/mongodb — TypeORM được cover, **Prisma Rust engine thì chưa**).
- Outbound HTTP (`fetch`/axios) — forward `x-request-id` hiện tại nên trace kéo dài
  qua service khác cũng chạy agent.
- Trace id xuyên queue: job BullMQ được enqueue trong request carries trace id của request đó.
- Errors (fingerprint + source frame), runtime metrics, log correlation.

Telemetry serialize trên worker thread riêng — request path không chạm vào reporting.

## API 0.3.3 (đừng nhầm với bài viết cũ)

`createObserveModule()` trả về **cả hai nửa** agent cần:

```ts
const { ObserveModule, ObserveInstrument } = createObserveModule();
// ObserveModule  — DynamicModule, import trong AppModule (chứa options/credentials)
// ObserveInstrument — truyền vào NestFactory.create qua app option `instrument`
//                    (instrumentation hook mới của Nest 12)
```

⚠️ API cũ trong một số bài viết — `new ObserveInstrument({...})` — **không tồn tại**
ở 0.3.3. Đừng copy mù từ bài cũ, xem README của package đúng version đã pin.

## Cách project dùng

File: `apps/api/src/observe/observe.setup.ts` — tạo 1 lần, export cả hai + 2 hàm gate:

- `isObserveConfigured()` — `true` khi có **cả** `OBSERVE_APP_KEY` + `OBSERVE_APP_SECRET`.
- `observeModule()` — trả `ObserveModule.forRoot({...})` khi bật, `null` khi tắt.

Gắn vào app (mỗi chỗ 1 dòng, có gate chung):

```ts
// main.ts — instrument lúc create app
const app = await NestFactory.create<NestExpressApplication>(AppModule, {
  bufferLogs: true,
  ...(isObserveConfigured() ? { instrument: ObserveInstrument } : {}),
});

// app.module.ts — module trong imports
const observe = observeModule(); // module load time
imports: [...(observe ? [observe] : []), /* ... */],
```

Options đang đặt: `serviceId` (mặc định `nestjs-practise-api`), `serviceVersion`,
`skipSpans: [400, 401, 403, 404]` — request bị từ chối có chủ đích vẫn hiện trên
chart + Errors page, nhưng bỏ span tree (mỗi span là 1 event tính tiền).

**Bật thử:** lấy key/secret tại observe.nestjs.com (free 300k events/tháng), bỏ
comment 4 dòng `OBSERVE_*` trong `.env.example` sang `.env`, restart api — log
bootstrap sẽ có `observe agent enabled — telemetry streaming`.

**Tắt:** xoá 2 env key → app boot y hệt trước khi có observe (cam kết boot sạch
của repo được giữ nguyên vì agent không đăng ký gì cả).

## Gotchas

- **Gate ở module-load time**: `observeModule()` chạy lúc evaluate decorator của
  `AppModule`, TRƯỚC `ConfigModule.forRoot`. Vì vậy file này tự `import 'dotenv/config'`
  để `.env` có sẵn — nếu đọc env qua ConfigService ở đây sẽ luôn `undefined`.
- **0.x = breaking change bất kỳ lúc nào** — pin version; nâng cấp thì đọc changelog
  - chạy lại gate + smoke boot (log phải sạch warning).
- **Prisma chưa được trace** (Rust engine không đi qua pg driver) — shop domain chỉ
  thấy span ở tầng service, không thấy query. TypeORM (blog) thấy đủ.
- Mở rộng sang app khác (worker là ứng viên tốt — BullMQ processor + cron là chỗ
  agent rất mạnh): copy pattern `observe.setup.ts` sang app đó, thêm 2 dòng
  tương tự ở `main.ts` + module của app. Chưa làm trong repo này cho gọn.
- Creds sai → collector trả 401 và drop batch — agent không crash app, nhưng đừng
  bật với creds giả trong môi trường thật.
- Gate chất lượng vẫn áp dụng: bật observe mà build/boot ra warning mới = vi phạm
  cam kết zero-warning.

## Unit spec

`apps/api/src/observe/observe.setup.spec.ts` — pin contract "không creds → null /
có đủ 2 creds → DynamicModule" để sửa sau này không vô tình bật agent cho mọi người.

## Links

- https://observe.nestjs.com (đăng ký + dashboard + live demo)
- https://github.com/nestjs/nest (thư mục packages/observe)
- https://opentelemetry.io/docs/languages/js/ (khi cần vendor-neutral)
