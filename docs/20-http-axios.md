# 20. @nestjs/axios (HttpModule / outbound HTTP)

Gọi HTTP ra ngoài với DI, interceptor và error mapping — không `fetch` rải rác.

## Là gì & cung cấp gì

`@nestjs/axios` (12.0.1) + `axios` (1.20): `HttpModule.register(...)` cấu hình instance,
`HttpService` bọc axios thành Observable (rxjs) — timeout/retry/retry-after dùng rxjs operators.

## Cài đặt

```bash
pnpm add @nestjs/axios axios
```

## Cách project này dùng

- Module: `apps/api/src/modules/http-demo/http-demo.module.ts` —
  `HttpModule.register({ timeout: 5_000, maxRedirects: 3, headers: { 'User-Agent': ... } })`.
- Client có kiểu: `apps/api/src/modules/http-demo/github.client.ts` —
  `this.http.get<GithubRepo>(url).pipe(rxTimeout(5_000), catchError(...))`,
  `firstValueFrom` để await; lỗi map thành
  `ServiceUnavailableException(..., { errorCode: 'UPSTREAM_UNAVAILABLE' })`.
- Route demo: `apps/api/src/modules/http-demo/http-demo.controller.ts` —
  `GET /http-demo/repo/:owner/:name` (Express 5: mỗi param 1 segment — `nestjs/nest`
  là 2 params riêng, không nhét vào 1).

## Gotchas

- `HttpService.get()` trả **Observable** — bắt buộc `firstValueFrom`/subscribe, quên là
  không có request nào được gửi (tương tự gotcha ClientProxy).
- `axios timeout` chỉ tính tới "phản hồi đầu"; sau khi có response stream thì không áp —
  cần hard deadline thì thêm `rxTimeout`.
- Phân biệt lỗi: `AxiosError.code === 'ECONNABORTED'` (timeout axios) vs `TimeoutError`
  của rxjs — map riêng để trả message đúng.
- Response lỗi 4xx/5xx mặc định throw AxiosError — không có `validateStatus` config;
  bắt trong `catchError` rồi map thành exception Nest để `errorCode` nhất quán.
- Gọi API ngoài trong e2e = flaky test — route demo này không có e2e, chỉ manual.

## Links

- https://docs.nestjs.com/techniques/http-module
- https://axios-http.com/docs/interceptors
