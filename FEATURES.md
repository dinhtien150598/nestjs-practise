# FEATURES.md — Bản đồ tính năng NestJS 12

Checklist học tập: mỗi mục = 1 tính năng của NestJS hoặc thư viện đi kèm. Tick `[x]` khi xong.
Mỗi phase kết thúc bằng gate: `pnpm build && pnpm lint && pnpm type-check && pnpm test` — phải 0 error / 0 warning.

> Stack: NestJS 12 (ESM + Vitest) · pnpm monorepo (rspack builder) · TypeORM 1.x + Prisma 7 · PostgreSQL 17 · Redis 8 · RabbitMQ 4 · NATS 2.14 · Kafka (Redpanda) · gRPC · Socket.IO · GraphQL (Apollo 5)

---

## P0 — Nền tảng & tooling

- [x] Scaffold `nest new` ESM (Vitest + oxlint type-aware)
- [x] Monorepo mode: 4 apps (`api`, `notification-service`, `worker`, `gateway`) + 3 libs (`common`, `database`, `contracts`) — `nest-cli.json`
- [x] Builder **rspack** cho mọi app (bắt buộc cho ESM + `@app/*` paths) + `fork-ts-checker-webpack-plugin` (type-check lúc build)
- [x] Path aliases `@app/common|database|contracts` trỏ entry file `index.ts`
- [x] ESM conventions: import đuôi `.js`, `import.meta.dirname`, `"type": "module"`
- [x] Vitest: unit (`vitest.config.ts`) + e2e (`vitest.config.e2e.ts`, exclude overlap, `fileParallelism: false`) — resolve aliases native `resolve.tsconfigPaths`
- [x] oxlint type-aware (`.oxlintrc.json`) + prettier + `.editorconfig` — tách linter khỏi formatter
- [x] Scripts: `build` / `build:<app>` / `start:<app>` / `lint` / `format` / `type-check` / `test` / `test:e2e` / `infra:up|down`
- [x] `.env.example`, `.gitignore`, `pnpm-workspace.yaml` (`allowBuilds` cho argon2/prisma…)
- [x] Git init + commit đầu
- [x] `FEATURES.md` + README
- [ ] (Tuỳ chọn) husky + lint-staged + commitlint
- [ ] (Tuỳ chọn) GitHub Actions CI

## P1 — Contracts + Common + Config

- [x] `libs/contracts`: `MESSAGE_PATTERNS` + `EVENTS` constants, zod payload schemas, types dùng chung
- [x] `libs/common`: `AllExceptionsFilter` (dùng `errorCode` của HttpExceptionOptions — Nest 12) + catch-all filter
- [x] `libs/common`: `TransformInterceptor` (response envelope) + `LoggingInterceptor`
- [x] `libs/common`: `ZodValidationPipe` + ValidationPipe preset (class-validator)
- [x] `libs/common`: custom param decorator `@CurrentUser()` + `Reflector.createDecorator()` `@Public()`
- [x] `libs/common`: pagination DTOs (`PageOptionsDto`, `PageMetaDto`, `PageDto`)
- [x] `apps/api/config`: `registerAs` namespaced (app/database/redis/rabbitmq/nats/kafka/jwt) + typed `ConfigType`
- [x] `apps/api/config`: zod **Standard Schema** validation cho env, fail-fast khi thiếu biến
- [x] nestjs-pino: request logging, redact password, pino-pretty dev

## P2 — TypeORM 1.x (blog domain)

- [x] `BlogModule`: `TypeOrmModule.forRootAsync` qua ConfigService + naming strategy snake_case (bảng `blog_*`)
- [x] Entities: `UserEntity`, `PostEntity` (slug, status enum, publishedAt), `CommentEntity`, `TagEntity` (M-N `post_tags`), `RefreshTokenEntity` — relations object syntax
- [x] `BaseEntity` (id uuid, createdAt, updatedAt, deletedAt) + soft-delete convention
- [x] `BaseRepository<T> extends Repository<T>`: `findPage`, `findOneStrict`, `exists`, `softDeleteById`, `withTransaction`, where-builder strip `undefined`
- [x] Kế thừa: `UserRepository` / `PostRepository` extends BaseRepository (findByEmail, search…) — đăng ký `getRepositoryToken`
- [x] Pagination offset (`PageDto`) + demo cursor-based
- [x] Migrations: `blog.data-source.ts` (ESM) + generate/run/revert scripts
- [x] Subscribers: audit log khi insert/update
- [x] Transactions: demo `transaction()` + QueryRunner
- [x] Seed demo data (faker, idempotent): 3 users, 10 posts, 40 comments, 6 tags
- [x] CRUD `/blog/posts` + `/blog/users` với e2e smoke

## P3 — Prisma 7 (shop domain)

- [x] `schema.prisma`: generator `prisma-client` ESM + output vào `libs/database/src/generated` (gitignore)
- [x] `prisma.config.ts` (Prisma 7 bắt buộc): datasource url từ env, seed script
- [x] `PrismaService extends PrismaClient` + **PrismaPg driver adapter** + onModuleInit/shutdown
- [x] Models: `Category` (self-relation), `Product`, `Order`, `OrderItem` — `@@map("shop_*")` chung DB với blog
- [x] `BasePrismaRepository<T>` + kế thừa `ProductRepository` / `OrderRepository`
- [x] Migrate + seed (5 categories, 25 products, 8 orders)
- [x] CRUD `/shop/products` + `/shop/orders` + unit spec PrismaService (mock client)

## P4 — Request pipeline showcase

- [ ] Middleware: functional + class + route-scoped + global (`AppLoggerMiddleware`)
- [ ] Guards: global `JwtAuthGuard` whitelist `@Public()` (preview) + `RolesGuard` + throttle behind-proxy guard
- [ ] Pipes: `ValidationPipe` (whitelist/transform) + custom pipe (TrimPipe) + `ParseArrayPipe`
- [ ] **Standard Schema (Nest 12)**: `@Body({ schema })`, `@Param({ schema })` với zod — module `zod-demo`
- [x] Exception filters: `HttpExceptionFilter` + `AllExceptionsFilter` global với `errorCode`
- [ ] Interceptors: Transform + Logging + Timeout + Error interceptor (thứ tự thực thi)
- [ ] Custom decorators: `createParamDecorator` (@CurrentUser), `applyDecorators` (compose @ApiPaginated+@HttpCode), `Reflector.createDecorator` (@Public)
- [ ] `@SetMetadata` + `Reflector.get` (roles metadata)
- [ ] Serialization: `ClassSerializerInterceptor` + `@Expose`/`@Exclude`/`@Transform`
- [ ] Cookies (cookie-parser) + session (express-session) demo endpoints
- [ ] `@nestjs/throttler`: global limit + per-route override (`Throttle`)
- [ ] `@nestjs/cache-manager` + **Keyv Redis store** (`KeyvCacheableMemory` + `createKeyv`) — TTL ms + `CacheInterceptor` + `@CacheKey`/`@CacheTTL` + custom `trackBy` + unit test round-trip Redis

## P5 — Auth

- [ ] argon2 hash/verify (`PasswordService`)
- [ ] Passport local strategy (`/auth/login`)
- [x] Passport JWT strategy + access token (JwtModule registerAsync)
- [ ] Refresh token rotation (jti trong Redis) + logout/revoke
- [ ] `RolesGuard` + `@Roles('admin')` + permission matrix demo
- [ ] Feature-flag guard đọc từ config
- [ ] Throttle riêng cho login route
- [ ] Swagger bearer auth integration
- [ ] e2e auth flow: login → refresh → logout, 401/403 paths

## P6 — OpenAPI + Health + Uploads + HTTP + Shutdown

- [ ] Swagger per app: `DocumentBuilder`, bearer scheme, tags — `@ApiProperty` tường minh trên mọi DTO (CLI plugin không chạy với rspack)
- [ ] Terminus API mới (Nest 12): `HealthIndicatorService.check().attempt().withTimeout()` — custom indicators: TypeORM/Prisma/Redis/ping
- [ ] Multer: memory + disk storage, file filter, size limit, `FileInterceptor`
- [ ] Streaming download + static `/uploads` serving
- [ ] `@nestjs/axios`: HttpModule typed, timeout + retry interceptor, demo module gọi external API
- [ ] `enableShutdownHooks()` + Express graceful drain ở mọi HTTP apps
- [ ] `@nestjs/observe`: `ObserveInstrument` (experimental)

## P7 — GraphQL (code-first)

- [ ] `@nestjs/graphql` 14 + Apollo 5 + graphql 17, GraphiQL (dev)
- [ ] ObjectType/InputType từ blog entities, resolvers posts/comments + `@Args` validation
- [ ] DataLoader request-scoped (fix N+1 author/comments)
- [ ] Subscriptions `graphql-ws` (postCreated)
- [ ] Auth context + guard trên GraphQL

## P8 — CQRS + Events

- [ ] `@nestjs/cqrs`: `CreatePostCommand` + handler, `GetPostQuery` + handler
- [ ] EventBus + event handler (`PostCreatedEvent` từ contracts)
- [ ] Saga: post published → schedule notification
- [ ] Unit specs command/query handlers (in-memory fakes)

## P9 — Microservices topology

- [ ] api **hybrid app**: `connectMicroservice` TCP (4001) + NATS + gRPC (4002)
- [ ] gRPC: `.proto` assets + proto-loader config + `GrpcExceptionFilter` (Nest 12) + `grpcurl` smoke
- [ ] notification-service: RabbitMQ microservice bootstrap (`@MessagePattern` + `@EventPattern`)
- [ ] api: ClientProxy RMQ (send/emit) + timeout/error handling pattern
- [ ] Kafka (kafkajs + Redpanda): worker emit → notification consumer group + **RegExp patterns** (Nest 12)
- [ ] WebSocket: Socket.IO gateway + **Redis adapter** (multi-instance) + rooms + JWT handshake auth
- [ ] SSE: `@Sse` endpoint (RxJS) cùng event stream
- [ ] gateway BFF: REST proxy qua NATS `ClientProxy`
- [ ] Integration spec: emit event → WS client nhận

## P10 — Worker (queues + schedules)

- [ ] `@nestjs/bullmq`: queue registration + `WorkerHost` processors (email → mailpit, image stub)
- [ ] Job options: attempts, backoff, delay, priority + FlowProducer parent/child
- [ ] Queue events listener (`@OnWorkerEvent`)
- [ ] api: `@nestjs/bullmq` producer (enqueue email khi post published)
- [ ] `@nestjs/schedule`: `@Cron` + `@Interval` + `@Timeout` + dynamic `SchedulerRegistry` (thêm/xoá job qua controller)
- [ ] `@nestjs/event-emitter`: emit + `@OnEvent` + wildcard
- [ ] Graceful worker shutdown (drain queues trong `onApplicationShutdown`)

## P11 — Testing + E2E hardening

- [ ] Unit specs: service (mock repo), controller, guard, pipe, interceptor, filter
- [ ] Unit specs: BullMQ processor (fake Job), scheduler (fake timers)
- [ ] e2e supertest: api CRUD + auth flow; 4 HTTP surfaces tổng
- [ ] Redis store round-trip spec; WS integration spec
- [ ] Coverage config + audit unhandled-rejection
- [ ] Testing conventions docs (decorator không viết trong file spec — vitest#9876)

## P12 — Docker + Docs + Sweep

- [ ] `docker-compose.yml`: postgres 17 + redis 8 + rabbitmq 4 (management) + nats 2.14 + redpanda + mailpit — healthchecks, volumes, network
- [ ] `docker/Dockerfile`: multi-stage (pnpm fetch → build → prod runtime, ESM)
- [ ] `docs/` 27 file (1 file/thư viện, tiếng Việt, có file refs vào project)
- [ ] README hoàn chỉnh: quickstart, bản đồ tính năng → file, kiến trúc
- [ ] Audit zero-warning cuối: build/lint/type-check/test + boot logs sạch deprecation
- [ ] (Tuỳ chọn) compodoc
