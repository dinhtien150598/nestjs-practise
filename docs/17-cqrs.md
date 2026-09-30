# 17. @nestjs/cqrs (Command / Query / Event / Saga)

Tách write/read theo CQRS轻: command mutate qua bus, query đọc qua bus, event phát side-effect, saga điều phối.

## Là gì & cung cấp gì

`@nestjs/cqrs` (12.1.0): `CommandBus`/`QueryBus` (execute → handler duy nhất),
`EventBus` (publish → nhiều `@EventsHandler` + sagas), `@Saga` (observable orchestration).

## Cài đặt

```bash
pnpm add @nestjs/cqrs rxjs
```

## Cách project này dùng

Toàn bộ ở domain posts, side-by-side với REST controller thường:

- `apps/api/src/modules/posts/cqrs/create-post.command.ts` — `CreatePostCommand` +
  `CreatePostHandler` (gọi service, publish `PostCreatedEvent`, bridge event-emitter).
- `apps/api/src/modules/posts/cqrs/get-posts.query.ts` — `GetPostsQuery` + `QueryHandler`.
- `apps/api/src/modules/posts/cqrs/post-created.event.ts` — event có `toPayload()`
  chạy **zod schema của `libs/contracts`** — producer tự chứng minh payload đúng hợp đồng.
- `apps/api/src/modules/posts/cqrs/post-notification.saga.ts` — `@Saga()` lọc event
  `published` → emit `SchedulePostNotificationCommand`.
- `apps/api/src/modules/posts/cqrs/schedule-notification.command.ts` — handler RMQ emit
  + BullMQ enqueue (transport ở rìa, logic trong saga/handler).
- Controller dùng bus: `apps/api/src/modules/posts/posts-cqrs.controller.ts`
  (`/posts-cqrs` — so sánh trực tiếp với `/posts`).
- Unit spec handler: `apps/api/src/modules/posts/cqrs/create-post.handler.spec.ts`.

## Gotchas

- **`@Saga()` phải là property của class provider** (`PostsSagas` với arrow-function property).
  Saga là bare function export rồi cung cấp qua `useFactory` **không được explorer phát hiện** —
  im lặng không chạy (project đã dính).
- Bus là per-module-instance: handler/saga và người emit phải nằm trong cùng cây injector
  (cùng module hoặc module export nhau).
- `EventBus.publish` → handler chạy async; lỗi trong handler không rollback command —
  thiết kế idempotent, dùng transaction/outbox khi cần chắc chắn.
- Command handler trả value qua `commandBus.execute()` — kiểu generic của
  `ICommandHandler<C, R>` phải khớp.

## Links

- https://docs.nestjs.com/recipes/cqrs
- https://github.com/nestjs/cqrs
