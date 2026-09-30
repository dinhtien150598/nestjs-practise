# 3. zod 4 + Standard Schema

Schema validation theo chuẩn ngôn ngữ (Standard Schema) — một schema dùng được ở nhiều nơi: env, request, response, contracts.

## Là gì & cung cấp gì

`zod` (4.6.5) implement interface **Standard Schema** (`~standard.validate`). Nest 12 nhận
Standard Schema ở 2 chỗ:

1. **Response serializer** (ĐÃ ship trong 12.1): `@SerializeOptions({ schema })` +
   `StandardSchemaSerializerInterceptor` — validate/transform response đi ra.
2. **Route binding** (`@Body({ schema })`, `@Param('id', { schema })`) — **CHƯA có trong
   12.1.x** dù tài liệu Trilon quảng cáo. Đến khi official ship, đổi qua là 1 dòng.

## Cài đặt

```bash
pnpm add zod @standard-schema/spec
```

## Cách project này dùng

- Pipe dùng chung cho MỌI thư viện Standard Schema:
  `libs/common/src/pipes/standard-schema-validation.pipe.ts` — gọi
  `schema['~standard'].validate(value)`, lỗi → 400 kèm `issues[]`.
  Kiểu output: `StandardSchemaOutput<Schema>` (infer từ generic thứ 2 của `StandardSchemaV1`).
- Demo request-side: `apps/api/src/modules/zod-demo/zod-demo.controller.ts`
  (`@Body(new StandardSchemaValidationPipe(createGadgetSchema))`, `@Query(...)`, `@Param(...)`).
- Demo response-side (official): cùng file — `@UseInterceptors(StandardSchemaSerializerInterceptor)`
  + `@SerializeOptions({ schema: gadgetResponseSchema })`.
- Contract dùng chung producer/consumer: `libs/contracts/src/schemas.ts` —
  handler CQRS gọi `.parse()` phía producer (`.../posts/cqrs/post-created.event.ts`).

## Gotchas

- Đừng nhầm: `StandardSchemaSerializerInterceptor` export từ `@nestjs/common`, cần
  `Reflector` inject — dùng dạng class reference trong `@UseInterceptors(...)` để Nest DI xử lý.
- `StandardSchemaV1.Output` **không tồn tại** trong `@standard-schema/spec` — output lấy bằng
  `Schema extends StandardSchemaV1<infer _I, infer O> ? O : never`.
- zod 4 đổi tên API so với zod 3 (`z.uuid()`, `z.email()` là hàm riêng, không còn `z.string().uuid()` dùng kiểu cũ...).
- `z.coerce.number()` biến `"5"` → `5` lúc **validate** — hữu ích cho query/env, cẩn thận với `"abc"` → NaN pass qua `.coerce`+`.int()` sẽ fail đúng chỗ.

## Links

- https://zod.dev
- https://github.com/standard-schema/standard-schema
- https://docs.nestjs.com/techniques/validation#schema-first-validation-with-standard-schema
