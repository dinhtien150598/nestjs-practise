# 11. helmet / compression / cookie-parser / express-session

Bộ middleware HTTP "bắt buộc nhớ tên": security headers, nén response, cookie, session.

## Là gì & cung cấp gì

- `helmet` (8.3.0): đặt loạt header security (CSP, HSTS, X-Frame-Options…).
- `compression` (1.8.2): gzip/deflate response.
- `cookie-parser` (1.4.7): parse `Cookie` header → `req.cookies` / `req.signedCookies`.
- `express-session` (1.19.0): session dựa cookie (mặc định MemoryStore).

## Cài đặt

```bash
pnpm add helmet compression cookie-parser express-session
pnpm add -D @types/compression @types/cookie-parser @types/express-session
```

## Cách project này dùng

- cookie-parser + session đăng ký trong **MiddlewareConsumer**:
  `apps/api/src/app.module.ts` — `configure(consumer)` dùng
  `consumer.apply(cookieParser(), session({...})).forRoutes({ path: '{*splat}', method: ALL })`
  — chạy trước mọi thứ đọc `req.cookies`.
- Cookie demo: `apps/api/src/modules/pipeline/pipeline.controller.ts` —
  `@Res({ passthrough: true })` + `response.cookie(...)`, đọc lại bằng `@Session()`.
- Session counter: cùng file, `GET /pipeline/session` đếm visit theo session.
- helmet/compression: cài sẵn trong deps; bật ở `main.ts` (`app.use(helmet())`,
  `app.use(compression())`) khi expose thật — để nguyên nếu muốn xem header thô khi debug.

## Gotchas

- Express 5 (Nest 12): wildcard route là **`{*splat}`** chứ không còn `'*'` trong `forRoutes`.
- `MemoryStore` của express-session leak + mất session khi restart, KHÔNG dùng production —
  production dùng `connect-redis`.
- `@Res()` thường mode hijack response (handler phải tự trả) — dùng
  `@Res({ passthrough: true })` khi vẫn muốn Nest serialize return value.
- Thứ tự middleware quan trọng: cookie-parser phải chạy trước bất kỳ thứ gì đọc cookie
  (pino redact `req.headers.cookie` thì không cần parse).
- Session cookie cần `httpOnly` (đã đặt) và `secure: true` khi chạy HTTPS.

## Links

- https://github.com/helmetjs/helmet
- https://github.com/expressjs/session
- https://docs.nestjs.com/techniques/cookies
