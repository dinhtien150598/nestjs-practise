# 12. nestjs-pino (structured logging)

Log JSON có request-context, hiệu năng cao — thay thế logger console của Nest.

## Là gì & cung cấp gì

`nestjs-pino` (5.2.1) + `pino` (10) + `pino-http` (11) + `pino-pretty` (13):
LoggerModule thay Nest Logger bằng pino; mỗi request có `req.id`, auto-log request/response.

## Cài đặt

```bash
pnpm add nestjs-pino pino pino-http pino-pretty
```

## Cách project này dùng

- `apps/api/src/app.module.ts` — `LoggerModule.forRootAsync`: level từ env, transport
  `pino-pretty` (dev only), `redact` authorization/cookie/password, `genReqId` (uuid +
  header `X-Request-Id`), `autoLogging.ignore` cho /health.
- `apps/api/src/main.ts` — `bufferLogs: true` + `app.useLogger(app.get(PinoLogger))`.
- Log business: `new Logger(TênClass.name)` của `@nestjs/common` sẽ đi qua pino luôn
  (context thành field) — ví dụ mọi service/filter trong repo.

## Gotchas

- **`bufferLogs: true` mà không `useLogger(...)` = mất toàn bộ log** (chúng nằm trong buffer
  chưa flush). App `worker` dùng logger mặc định, không bật bufferLogs.
- Middleware viết tay muốn log phải Guard: `req.log` của pino-http **có thể không phải
  function** tùy vòng đời — check `typeof req.log === 'function'`
  (xem `libs/common/src/middleware/request-timer.middleware.ts`; crash ERR_HEADERS_SENT
  trước đó cũng đến từ middleware set header trong sự kiện `finish`).
- Header phải set **trước** khi body bắt đầu gửi — trong `res.on('finish')` thì đã muộn.
- `redact.paths` theo đường dẫn object serialize (`req.headers.authorization`, `req.body.password`).
- pino-pretty chỉ cho dev (overhead lớn); production để JSON thuần cho log collector.

## Links

- https://github.com/iamolegga/nestjs-pino
- https://getpino.io
