# 25. Docker Compose (hạ tầng dev)

6 service hạ tầng, đều có healthcheck — `pnpm infra:up` chỉ return khi mọi thứ sẵn sàng thật sự.

## Là gì & cung cấp gì

`docker-compose.yml` (root, project name `nestjs-practise`): postgres 17 (2 domain DB),
redis 8 (cache/queue/adapter), rabbitmq 4 + management UI, nats 2.14, redpanda (Kafka API,
1 broker), mailpit (SMTP giả + UI). Volumes bền, network chung, healthcheck từng service.

## Cài đặt / sử dụng

```bash
pnpm infra:up     # docker compose up -d --wait (chờ healthcheck xanh)
pnpm infra:down   # docker compose down
```

| Service | Image | Port | Dùng cho |
|---|---|---|---|
| postgres | postgres:17-alpine | 5432 | `blog_*` (public) + schema `shop` (Prisma) |
| redis | redis:8-alpine | 6379 | cache, BullMQ, WS adapter, refresh-jti |
| rabbitmq | rabbitmq:4-management-alpine | 5672 / 15672 | microservice transport + UI (nest/nest) |
| nats | nats:2.14-alpine | 4222 / 8222 | gateway↔api + monitor UI |
| redpanda | redpandadata/redpanda | 9092 / 9644 | Kafka cho analytics demo |
| mailpit | axllent/mailpit | 1025 / 8025 | SMTP sink + UI xem mail |

## Cách project này dùng

- `.env` trỏ thẳng vào `localhost:<port>` — apps chạy trên host, không nằm trong compose
  (dev mode). Dockerfile multi-stage production nằm ở `docker/Dockerfile`:
  stage build cài deps + `prisma generate` + `pnpm build`; stage runtime copy
  `package.json + node_modules + dist` (rspack externalize node_modules nên
  runtime vẫn cần node_modules) — chạy `node dist/apps/<app>/main.js`, chọn app
  bằng `--build-arg APP=<tên>`.
- Kafka demo cần topic tự tạo (auto-create được bật mặc định ở redpanda).

## Gotchas

- **`--wait` chỉ hiệu lực khi mỗi service có `healthcheck`** — không có là compose coi
  "started" = "sẵn sàng" và e2e、migration nối sớm → lỗi kết nối ngẫu nhiên.
- **Redpanda advertise address**: container advertise `redpanda:9092` thì client ngoài
  (chạy trên host) nhận metadata đó và `ENOTFOUND redpanda` → crash cả app
  (KafkaJSNonRetriableError). Phải advertise `PLAINTEXT://localhost:9092` cho client host.
- `docker compose down -v` xoá volume — mất toàn bộ seed data; `down` thường thì giữ.
- Mailpit UI (8025) xem email demo; RabbitMQ UI (15672) xem queue/consumer — mở khi debug
  luồng message không chạy.
- Port conflict: dừng postgres/redis local trước khi `infra:up` (5432/6379 trùng là thường).

## Links

- https://docs.docker.com/compose/
- https://redpanda.com/documentation
- https://rabbitmq.com/docs/management/
