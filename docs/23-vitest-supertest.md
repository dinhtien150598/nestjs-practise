# 23. Vitest + supertest (unit / e2e)

Test runner nhanh cho ESM; supertest cho HTTP e2e — không cần ts-jest.

## Là gì & cung cấp gì

`vitest` (4.1.11) + `@vitest/coverage-v8` (4.1.11): test ESM native, globals, watch nhanh.
`supertest` (7.3): gọi HTTP app trong test. `@nestjs/testing`: `Test.createTestingModule`.

## Cài đặt

```bash
pnpm add -D --save-exact vitest@4.1.11 @vitest/coverage-v8@4.1.11 supertest vite-tsconfig-paths
pnpm add -D socket.io-client   # test WS
```

## Cách project này dùng

- `vitest.config.ts` (unit, root): `resolve.tsconfigPaths: true` + **alias tường minh
  `@app/*` → libs/*/src/index.ts** — native tsconfigPaths resolve import trong module
  nhưng KHÔNG resolve spec entry; `exclude` rõ `**/*.e2e-spec.ts` (glob `*.spec.ts`
  match cả e2e — chạy đúp nếu không exclude).
- `vitest.config.e2e.ts`: include `apps/*/test/**/*.e2e-spec.ts`, `fileParallelism: false`
  (dùng chung DB), timeout 30s, `setupFiles: ['test/setup-e2e.ts']`.
- Unit mẫu: `apps/api/src/modules/posts/cqrs/create-post.handler.spec.ts` (fake deps,
  assert side effect + contract payload), `apps/api/src/modules/pipeline/cache.redis.spec.ts`
  (tự skip khi thiếu infra).
- E2E mẫu: `apps/api/test/auth.e2e-spec.ts` (login→rotate→logout, RBAC 403; tự tạo data
  để chạy lặp lại được), `apps/gateway/test/app.e2e-spec.ts` (overrideProvider stub client).

## Gotchas

- **PIN vitest 4.1.11 chính xác** — 4.1.x có regression upstream (vitest#9876): decorator
  viết TRỰC TIẾP trong file `.spec.ts` → `SyntaxError: Invalid or unexpected token`.
  Không downgrade 4.0 (mất emitDecoratorMetadata → DI hỏng ngầm).
- Vì rule trên: **không viết decorator trong spec** — class decorated (mock có
  `@Injectable()`) đặt vào file helper thường rồi import.
- Mỗi lib cần **file đúng tên `tsconfig.json`** (extends tsconfig.lib) — vite/oxc chỉ nhận
  tên đó khi tìm nearest-config, thiếu là decorator transform sai trong lib.
- e2e chạm broker (NATS/RMQ) → `overrideProvider('API_NATS').useValue({ send: () => of(...) })`.
- `afterAll` phải đóng app + redis + ws (unhandled rejection từ connection treo).
- Chạy: `pnpm test` (unit, không cần infra trừ cache spec có skip), `pnpm test:e2e` (cần
  `pnpm infra:up`).

## Links

- https://vitest.dev
- https://github.com/ladjs/supertest
- https://docs.nestjs.com/fundamentals/testing
- https://github.com/vitest-dev/vitest/issues/9876
