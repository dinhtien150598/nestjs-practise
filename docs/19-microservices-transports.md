# 19. @nestjs/microservices (TCP / NATS / gRPC / RabbitMQ / Kafka)

Microservice theo Nest: một handler, nhiều transport — hybrid app chạy REST + microservice chung process.

## Là gì & cung cấp gì

`@nestjs/microservices` (12.1.1): `connectMicroservice` (server), `ClientsModule` (client),
`@MessagePattern` (request/response), `@EventPattern` (fire-and-forget), `@GrpcMethod`,
RegExp patterns cho Kafka (mới ở 12). Client NATS: `@nats-io/transport-node` (3.4.0) — **không
phải** package `nats` cũ. RMQ dùng `amqplib` + `amqp-connection-manager` (5.0).

## Cài đặt

```bash
pnpm add @nestjs/microservices @nats-io/transport-node amqplib amqp-connection-manager \
  kafkajs @grpc/grpc-js @grpc/proto-loader
```

## Cách project này dùng

- **Hybrid api** — `apps/api/src/main.ts`: 3× `app.connectMicroservice(...)` (TCP :4001,
  NATS :4222, gRPC :4002) với `{ inheritAppConfig: true }`, rồi `app.startAllMicroservices()`.
- Handler chung 3 transport: `apps/api/src/micro/micro.controller.ts`
  (`@MessagePattern` + `@GrpcMethod('BlogService', 'FindPost')`).
- Proto: `apps/api/src/assets/proto/blog.proto`; nest-cli assets copy vào dist —
  resolve bằng `import.meta.dirname` + fallback path (copy giữ nguyên path gốc).
- RMQ server: `apps/notification-service/src/main.ts` (queue `notifications`,
  `noAck: false`, `prefetchCount: 10`, **`wildcards: true`**).
- RMQ + Kafka client: `apps/api/src/modules/posts/posts.module.ts` (NOTIFICATIONS_RMQ),
  `apps/worker/src/worker.module.ts` (ANALYTICS_KAFKA, `producerOnlyMode`).
- Kafka RegExp consumer: `apps/notification-service/src/handlers/notification.handler.ts` —
  `@EventPattern(/^analytics\./)`.
- BFF: `apps/gateway/src/gateway.controller.ts` — `send()` + rx timeout + map 404.

## Gotchas — mỗi dòng là một lần thật

- **RMQ v12: server PHẢI `wildcards: true`** — nếu không, server KHÔNG bind routing key
  nào cho pattern (chỉ có binding rỗng) → mọi message publish đi vào hư không.
- **Client KHÔNG đặt `noAck: false`** — reply queue của client cần auto-ack; đặt manual ack
  → `PRECONDITION_FAILED - reply consumer cannot acknowledge` + channel chết dây chuyền.
- **`emit()`/`send()` là cold Observable** — không `.subscribe()` thì KHÔNG có gì được gửi
  (vẫn log "đã gửi" như thường!). Wrap `catchError(...).subscribe()`.
- `@nats-io/transport-node` thay `nats` từ v12; deserializer nhận full message → `msg.json()`.
- Redpanda/Kafka advertise address phải là hostname client resolve được — từ host machine
  dùng `--advertise-kafka-addr=PLAINTEXT://localhost:9092` (để `redpanda` là crash cả app sau
  khi retry hết — KafkaJSNonRetriableError unhandled).
- `inheritAppConfig: true` kéo **global guards** vào handler microservice — handler nội bộ
  cần `@IsPublic()` nếu không muốn JWT (JWT qua transport thường vô nghĩa).
- Client là lazy-connect: app boot được cả khi broker chưa lên; lỗi xuất hiện lúc gọi đầu tiên.
- Gateway/proxy call cần rx `timeout()` — downstream treo biến thành 504, không phải request treo.

## Links

- https://docs.nestjs.com/microservices/basics
- https://docs.nestjs.com/microservices/rabbitmq
- https://github.com/nats-io/nats.js (v3 client)
