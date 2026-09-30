# 16. @nestjs/event-emitter (event trong process)

Pub/sub trong memory cùng process — tách module mà không gọi chéo service.

## Là gì & cung cấp gì

`@nestjs/event-emitter` (12.0.1): `EventEmitterModule.forRoot()`, `EventEmitter2`
(di được), `@OnEvent('tên.sự.kiện')`, hỗ trợ wildcard khi bật option.

## Cài đặt

```bash
pnpm add @nestjs/event-emitter
```

## Cách project này dùng

- api: `apps/api/src/app.module.ts` — `EventEmitterModule.forRoot({ wildcard: true, ignoreErrors: true })`.
- Bridge từ CQRS: `apps/api/src/modules/posts/cqrs/create-post.command.ts` — sau khi
  `eventBus.publish(event)` còn `eventEmitter.emit('post.created', payload)` cho listener
  ngoài hệ CQRS.
- Listener: `apps/worker/src/events/tick.listener.ts` — `@OnEvent('worker.tick')` +
  `@OnEvent('**')` (wildcard, nhờ `wildcard: true`).
- notification-service: `apps/notification-service/src/notification-service.module.ts`
  forRoot() — RMQ/Kafka handler emit vào bus để **SSE stream** đọc
  (`apps/notification-service/src/sse/notifications-sse.controller.ts`).

## Gotchas

- EventEmitter2 **chỉ trong 1 process** — chạy 3 replica thì listener chỉ nhận event của
  replica nhận emit; cần fan-out đa instance hãy dùng broker (RMQ/Kafka) hoặc Redis pub/sub.
- `ignoreErrors: true` để listener nổ không sập emitting call-site; kèm theo là lỗi im lặng —
  log trong listener.
- Wildcard dùng dấu `.` làm delimiter (`worker.*`), bật bằng option `wildcard: true` ở module.
- Handler `@OnEvent` chạy tuần tự mặc định; dùng `@OnEvent(id, { async: true })` hoặc
  `suppressErrors` tuỳ nhu cầu ordering.
- Phân biệt rõ: event-emitter = in-process; CQRS EventBus cũng in-process nhưng có saga/
  handler discovery; ra khỏi process = ClientProxy (xem docs/19).

## Links

- https://docs.nestjs.com/techniques/events
- https://github.com/alexcc4/nestjs-event-emitter (EventEmitter2 docs)
