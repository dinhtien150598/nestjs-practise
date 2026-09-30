# NestJsPractise — NestJS 12 Learning Reference Monorepo

Project tham khảo & học tập **toàn bộ tính năng của NestJS 12**: mỗi tính năng có demo chạy được, cấu trúc monorepo chuẩn, config sạch tuyệt đối (0 warning/0 lỗi khi build/lint/test), docs tiếng Việt cho từng thư viện.

> **Roadmap chi tiết:** xem [FEATURES.md](./FEATURES.md) — checklist từng tính năng, tick theo phase.
> **Docs thư viện:** xem [docs/](./docs/README.md) — mỗi thư viện 1 file.

## Stack

| Lớp | Công nghệ |
|---|---|
| Framework | NestJS 12 — **ESM** (`"type": "module"`, import `.js`, `import.meta`) |
| Build | **rspack** (bundler mặc định monorepo của Nest 12) + ForkTsChecker type-check |
| Monorepo | Nest CLI workspace: 4 apps + 3 libs, aliases `@app/*` |
| Test | Vitest 4 (unit + e2e supertest), oxlint type-aware, prettier |
| DB | **TypeORM 1.x** (blog domain `blog_*`) + **Prisma 7** (shop domain `shop_*`) trên chung PostgreSQL 17 |
| Infra | Redis 8 (cache/BullMQ/WS adapter) · RabbitMQ 4 · NATS 2.14 · Kafka (Redpanda) · gRPC · Mailpit |
| Realtime | Socket.IO (+ Redis adapter) · SSE · GraphQL subscriptions (graphql-ws) |

## Apps

| App | Port | Vai trò |
|---|---|---|
| `api` | 3000 (+TCP 4001, gRPC 4002) | REST chính + **hybrid** microservice endpoints (TCP/NATS/gRPC) |
| `notification-service` | 3001 | RabbitMQ microservice + WebSocket + SSE + Kafka consumer |
| `worker` | — | BullMQ processors + cron schedules + event-emitter |
| `gateway` | 3002 | BFF proxy qua NATS tới `api` |

## Quickstart

```bash
pnpm install
cp .env.example .env

# infra (postgres, redis, rabbitmq, nats, redpanda, mailpit)
pnpm infra:up

# database
pnpm db:migrate:blog && pnpm db:seed:blog     # TypeORM blog domain
pnpm db:generate && pnpm db:migrate:shop && pnpm db:seed:shop   # Prisma shop domain

# chạy app
pnpm start:api                 # hoặc start:notification-service / start:worker / start:gateway
```

## Scripts

| Lệnh | Ý nghĩa |
|---|---|
| `pnpm build` | Build cả 4 apps (rspack + type-check) |
| `pnpm lint` | oxlint type-aware (0 warning) |
| `pnpm type-check` | `tsc --noEmit` cho 4 apps |
| `pnpm test` / `pnpm test:e2e` | Vitest unit / e2e |
| `pnpm infra:up` / `infra:down` | Docker compose infra |

## Quy ước quan trọng (ESM + rspack)

1. **Relative import phải có đuôi `.js`** (`import { X } from './x.js'` dù file là `.ts`).
2. **`import.meta.dirname`** thay cho `__dirname`.
3. **Không thêm `compilerOptions.plugins` (Swagger CLI plugin) vào nest-cli.json** — không tương thích rspack; viết `@ApiProperty()` tường minh.
4. **Không viết decorator trực tiếp trong file `*.spec.ts`** — bug upstream vitest#9876; đặt class decorated vào file helper thường rồi import.
5. Chi tiết kỹ thuật khác: [docs/24-tooling.md](./docs/24-tooling.md).
