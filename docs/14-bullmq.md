# 14. BullMQ (queues trên Redis)

Background jobs bền bỉ: retry, backoff, delay, rate, flow cha-con.

## Là gì & cung cấp gì

`bullmq` (6.3.10) + `@nestjs/bullmq` (12.0.0): `Queue` (producer), `Worker`/`@Processor`
(consumer), job events, FlowProducer. Queue `email` — job gửi mail qua Mailpit.

## Cài đặt

```bash
pnpm add @nestjs/bullmq bullmq ioredis
```

## Cách project này dùng

- Consumer: `apps/worker/src/queues/email.processor.ts` — `@Processor('email', { concurrency: 2 })`
  extends `WorkerHost`; `process(job)` gửi SMTP (nodemailer → Mailpit :1025);
  `@OnWorkerEvent('completed'|'failed')`; `onApplicationShutdown` đóng worker.
- Đăng ký: `apps/worker/src/queues/queues.module.ts` — `BullModule.forRootAsync` (connection
  url từ env) + `BullModule.registerQueue({ name: 'email' })`.
- Producer: `apps/api/src/app.module.ts` cần **`BullModule.forRootAsync` riêng** (api chỉ add job),
  `apps/api/src/modules/posts/posts.module.ts` có `BullModule.registerQueue({ name: 'email' })`;
  enqueue trong `apps/api/src/modules/posts/cqrs/schedule-notification.command.ts`:
  ```ts
  await this.emailQueue.add('post-created-email', data,
    { attempts: 3, backoff: { type: 'exponential', delay: 2_000 }, removeOnComplete: 50 });
  ```

## Gotchas

- **App nào add job thì app đó phải `forRootAsync`** — thiếu thì job "biến mất im lặng"
  (add resolve thành công nhưng Redis không có gì; chính project đã mất 30 phút vì này).
- `@Processor` cần class là provider trong module import `BullModule.registerQueue` cùng tên queue.
- `removeOnComplete: N` giữ N job gần nhất để xem lịch sử — không set là completed bị xoá ngay.
- Retry/backoff đặt trên **job options** lúc add (producer quyết định), không phải processor.
- Shutdown phải `worker.close()` (`onApplicationShutdown`) — nếu không, job đang chạy bị
  coi stalled khi process tắt.
- Worker chạy `createApplicationContext` (không HTTP) — process sống nhờ worker/timers.
- Warning `TimeoutNegativeWarning` trên macOS là cosmetic (bullmq + clock); không chặn công việc.

## Links

- https://docs.nestjs.com/techniques/queues
- https://docs.bullmq.io
