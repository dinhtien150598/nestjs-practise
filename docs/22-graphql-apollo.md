# 22. @nestjs/graphql + Apollo 5 (code-first GraphQL)

GraphQL trên cùng domain REST — resolver, DataLoader chống N+1, subscription.

## Là gì & cung cấp gì

`@nestjs/graphql` (14.0.3) + `@nestjs/apollo` (14.0.3) + `@apollo/server` (5.5.1) +
`graphql` (17) + `@as-integrations/express5` (1.1.2) + `graphql-ws` (6.3) +
`graphql-subscriptions` (3.0) + `dataloader` (2.2): schema code-first từ decorator,
GraphiQL mặc định, subscription qua graphql-ws.

## Cài đặt

```bash
pnpm add @nestjs/graphql @nestjs/apollo @apollo/server graphql graphql-ws \
  graphql-subscriptions dataloader @as-integrations/express5
```

## Cách project này dùng

- `apps/api/src/modules/graphql/graphql.module.ts` — `forRootAsync(ApolloDriverConfig)`:
  `autoSchemaFile: true`, `subscriptions: { 'graphql-ws': true }`, context factory trả
  `{ req, res, loaders }` (**bắt buộc forward req/res** — guards/throttler đọc từ đó),
  `imports: [UsersModule]` ngay trong forRootAsync (async provider có injector riêng).
- Types tách entity: `apps/api/src/modules/graphql/blog.objects.ts` (@ObjectType契约 riêng).
- N+1: `apps/api/src/modules/graphql/data-loader.registry.ts` — DataLoader batch
  `findBy({ id: In(ids) })` theo request; resolver dùng `@Context('loaders')`
  (`posts.resolver.ts`, `comments.resolver.ts`).
- Subscription: `apps/api/src/modules/graphql/pubsub.provider.ts` (PubSub in-memory,
  đổi Redis pub/sub khi multi-replica) + `@Subscription` trong posts.resolver.
- Auth/custom context decorator: `current-user-graphql.decorator.ts` —
  `context.getType() === 'graphql'` → `getArgByIndex(2).req.user`.

## Gotchas

- **Thiếu `@as-integrations/express5` là crash ngay khi boot** (Apollo 5 trên Express 5).
- **Global guards/filters chạy cả resolver** — AllExceptionsFilter phải rethrow khi
  `host.getType() === 'graphql'` (HTTP response không tồn tại); ThrottlerGuard cần bản
  GraphQL-aware (`apps/api/src/setup/app-throttler.guard.ts`); JwtAuthGuard cần override
  `getRequest()` (xem docs/06).
- Context factory **thay thế** context mặc định — không forward `req/res` là throttler/
  passport nổ `reading 'ip'/'logIn'`.
- Resolver class không được dán `@IsPublic()` toàn class nếu muốn mutation có auth —
  đặt theo từng Query.
- `@RelationId` không where được (TypeORM) — lọc qua relation trong service trước khi map sang ObjectType.
- Tách ObjectType khỏi entity để contract REST/GraphQL độc lập — đừng expose entity trực tiếp.

## Links

- https://docs.nestjs.com/graphql/quick-start
- https://www.apollographql.com/docs/apollo-server/
- https://github.com/graphql/dataloader
- https://the-guild.dev/graphql/ws (graphql-ws)
