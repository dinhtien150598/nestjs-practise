# NestJsPractise — NestJS 12 Learning Reference Monorepo

Project tham khảo & học tập **toàn bộ tính năng của NestJS 12**: mỗi tính năng có demo chạy được, cấu trúc monorepo chuẩn, cấu hình sạch tuyệt đối (**0 warning / 0 lỗi** khi build/lint/type-check/test), dữ liệu demo có sẵn, tài liệu tiếng Việt cho từng thư viện.

| Tài liệu                     | Nội dung                                                                                          |
| ---------------------------- | ------------------------------------------------------------------------------------------------- |
| [FEATURES.md](./FEATURES.md) | ✅ Checklist ~100 tính năng chia 12 phase — roadmap + tick tiến độ                                |
| [docs/](./docs/README.md)    | 27 file — mỗi thư viện 1 file: cung cấp gì, cách project dùng (kèm file refs), gotchas thực chiến |

## Stack

| Lớp       | Công nghệ                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------- |
| Framework | NestJS 12 — **ESM** (`"type": "module"`, import `.js`, `import.meta`)                                                     |
| Build     | **rspack** (bundler mặc định monorepo của Nest 12) + ForkTsChecker type-check                                             |
| Monorepo  | Nest CLI workspace: 4 apps + 3 libs, aliases `@app/*`                                                                     |
| Test      | Vitest 4 (unit + e2e supertest), oxlint type-aware, prettier                                                              |
| DB        | **TypeORM 1.x** (blog domain `blog_*`, public schema) + **Prisma 7** (shop domain, schema `shop`) — chung 1 PostgreSQL 17 |
| Infra     | Redis 8 · RabbitMQ 4 · NATS 2.14 · Kafka (Redpanda) · Mailpit (SMTP giả)                                                  |
| Realtime  | Socket.IO (+ Redis adapter) · SSE · GraphQL subscriptions (graphql-ws)                                                    |

## Kiến trúc & luồng demo

```
browser ──REST──▶ gateway (:3002, BFF)
                     │ NATS request/response
                     ▼
       api (:3000 REST + TCP:4001 + gRPC:4002 + NATS server)  ◀── hybrid app
         │  saga (CQRS)
         ├─ RabbitMQ emit ──▶ notification-service (:3001 RMQ server)
         │                       ├─ Socket.IO gateway (+ Redis adapter, JWT handshake)
         │                       └─ SSE stream
         ├─ BullMQ enqueue ─▶ worker (email processor → Mailpit :8025)
         └─ Kafka (worker producer) ──▶ notification-service (RegExp pattern /analytics\./)
```

| App                    | Port                         | Vai trò                                             |
| ---------------------- | ---------------------------- | --------------------------------------------------- |
| `api`                  | 3000 (+4001 TCP, +4002 gRPC) | REST chính + **hybrid** microservice endpoints      |
| `notification-service` | 3001                         | RMQ microservice + WebSocket + SSE + Kafka consumer |
| `worker`               | — (standalone)               | BullMQ processors + cron + Kafka producer           |
| `gateway`              | 3002                         | BFF proxy qua NATS tới `api`                        |

Libs dùng chung: `@app/common` (decorators/filters/guards/pipes/interceptors/DTO), `@app/database` (TypeORM blog + Prisma shop, BaseRepository cho cả 2), `@app/contracts` (message patterns + zod schemas).

## Quickstart

```bash
pnpm install
cp .env.example .env

# 1. Infra (postgres, redis, rabbitmq, nats, redpanda, mailpit — có healthchecks)
pnpm infra:up

# 2. Database + demo data (3 users, 10 posts, 40 comments / 9 categories, 18 products, 8 orders)
pnpm db:migrate:blog && pnpm db:seed:blog
pnpm db:generate && pnpm db:migrate:shop --name init && pnpm db:seed:shop

# 3. Chạy apps (mỗi app 1 terminal)
pnpm start:api                    # REST :3000 — Swagger tại /docs
pnpm start:notification-service   # WS/SSE :3001 + RMQ + Kafka consumer
pnpm start:worker                 # BullMQ + cron + Kafka producer
pnpm start:gateway                # BFF :3002
```

**Đăng nhập demo:** `admin@nest.local` / `Password123!` (cả `writer@` và `reader@`).

## Bản đồ tính năng → code

| Tính năng                                        | Code tham khảo                                                                               |
| ------------------------------------------------ | -------------------------------------------------------------------------------------------- |
| Providers/DI/lifecycle/scope                     | `apps/api/src/app.module.ts`, `apps/api/src/modules/**`                                      |
| Middleware, guards, pipes, filters, interceptors | `libs/common/src/**` + `apps/api/src/modules/pipeline/`                                      |
| Standard Schema (Nest 12)                        | `apps/api/src/modules/zod-demo/`, `libs/common/src/pipes/standard-schema-validation.pipe.ts` |
| TypeORM + BaseRepository                         | `libs/database/src/blog/` (base, repositories, migrations)                                   |
| Prisma 7 + driver adapter                        | `libs/database/src/shop/`, `prisma.config.ts`                                                |
| Auth (JWT + refresh rotation + RBAC)             | `apps/api/src/modules/auth/`                                                                 |
| Observability agent (`@nestjs/observe`)          | `apps/api/src/observe/` (bật theo env — off mặc định)                                        |
| Health checks                                    | `apps/api/src/modules/health/` (API mới của Terminus 12)                                     |
| Uploads / HTTP client                            | `apps/api/src/modules/media/`, `apps/api/src/modules/http-demo/`                             |
| GraphQL + DataLoader                             | `apps/api/src/modules/graphql/`                                                              |
| CQRS + Saga                                      | `apps/api/src/modules/posts/cqrs/`                                                           |
| Hybrid microservices (TCP/NATS/gRPC)             | `apps/api/src/micro/`, `apps/api/src/main.ts`                                                |
| RabbitMQ/Kafka handlers, WS, SSE                 | `apps/notification-service/src/`                                                             |
| BullMQ, cron, event-emitter                      | `apps/worker/src/`                                                                           |
| BFF qua ClientProxy                              | `apps/gateway/src/`                                                                          |

## Scripts

| Lệnh                                                    | Ý nghĩa                                                |
| ------------------------------------------------------- | ------------------------------------------------------ |
| `pnpm build` / `build:<app>`                            | Build (rspack + type-check)                            |
| `pnpm start:<app>`                                      | Dev watch từng app                                     |
| `pnpm lint` / `pnpm format`                             | oxlint type-aware / prettier                           |
| `pnpm type-check`                                       | `tsc --noEmit` cho 4 apps                              |
| `pnpm test` / `pnpm test:e2e`                           | Vitest unit / e2e (e2e cần infra)                      |
| `pnpm infra:up` / `infra:down`                          | Docker compose infra                                   |
| `pnpm db:migrate:blog[:revert]` / `db:seed:blog`        | TypeORM CLI + seed                                     |
| `pnpm db:generate` / `db:migrate:shop` / `db:seed:shop` | Prisma 7                                               |
| `pnpm docs:compodoc`                                    | API reference (compodoc) cho 4 apps → `documentation/` |

Git hooks (husky, cài tự động khi `pnpm install`): pre-commit chạy lint-staged
(prettier + oxlint trên file staged), commit-msg ép Conventional Commits
(commitlint). CI (`.github/workflows/ci.yml`): job `gate` (lint · format ·
type-check · build · unit + redis service) + job `e2e` (compose infra → migrate
→ seed → e2e).

## Quy ước quan trọng (ESM + rspack)

1. **Relative import phải có đuôi `.js`** (`import { X } from './x.js'` dù file là `.ts`).
2. **`import.meta.dirname`** thay cho `__dirname`.
3. **Swagger CLI plugin KHÔNG chạy với rspack** → viết `@ApiProperty()` tường minh trên mọi DTO.
4. **Không viết decorator trực tiếp trong file `*.spec.ts`** (bug upstream vitest#9876) — đặt class decorated vào file helper rồi import.
5. **ClientProxy `emit()`/`send()` trả cold Observable** — phải subscribe mới thực sự gửi.
6. Chi tiết đầy đủ: [docs/24-tooling.md](./docs/24-tooling.md).
