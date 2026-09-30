# 8. @nestjs/swagger (OpenAPI)

Sinh tài liệu OpenAPI từ decorators, UI xem thử API ngay lúc dev.

## Là gì & cung cấp gì

`@nestjs/swagger` (12.0.2): `DocumentBuilder`/`SwaggerModule`, decorators `@ApiTags`,
`@ApiOperation`, `@ApiProperty`, `@ApiBearerAuth`, `PartialType` (mapped-types).

## Cài đặt

```bash
pnpm add @nestjs/swagger
```

## Cách project này dùng

- Setup: `apps/api/src/setup/swagger.ts` — `DocumentBuilder` + `addBearerAuth('access-token')`,
  UI tại **/docs**, JSON tại **/docs-json**. Gọi trong `apps/api/src/main.ts`.
- DTO: `@ApiProperty`/`@ApiPropertyOptional` **tường minh** trên mọi property
  (ví dụ `apps/api/src/modules/users/dto/create-user.dto.ts`).
- Bearer trên route: `@ApiBearerAuth()` (ví dụ `apps/api/src/modules/auth/auth.controller.ts`).

## Gotchas

- **Swagger CLI plugin KHÔNG tương thích rspack** — plugin chạy như TS transformer của
  tsc/webpack; swc-loader của rspack không chạy được (rspack#11858). Hệ quả: mọi DTO phải
  khai báo schema thủ công. Đừng thêm `compilerOptions.plugins` vào `nest-cli.json`.
- Không có plugin thì enum/nullable/format phải viết đủ trong `@ApiProperty` — thiếu là UI
  hiện kiểu sai, không lỗi build.
- `PartialType` vẫn hoạt động bình thường (runtime, không cần plugin).
- Các app microservice không mở HTTP thì không cần swagger; gateway có thể thêm tương tự nếu muốn.

## Links

- https://docs.nestjs.com/openapi/introduction
- https://docs.nestjs.com/openapi/cli-plugin (để biết nó làm gì — rồi hiểu vì sao không dùng được)
