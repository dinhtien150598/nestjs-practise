# 2. class-validator + class-transformer (DTO layer)

Validate + biến đổi body/query/param thành DTO instance có kiểu — pipeline chuẩn REST của Nest.

## Là gì & cung cấp gì

- `class-validator` (0.15.1): decorator ràng buộc (`@IsEmail`, `@MinLength`…).
- `class-transformer` (0.5.1): `plainToInstance` (plain object → DTO class), `@Expose`/`@Exclude`
  (serialization), `@Type` (nested/convert).
- `@nestjs/swagger` (12.0.2) `PartialType`/`mapped-types`: kế thừa DTO thành bản partial.

## Cài đặt

```bash
pnpm add class-validator class-transformer
```

## Cách project này dùng

- Global pipe (DI-friendly): `apps/api/src/app.module.ts` —
  `APP_PIPE = new ValidationPipe({ whitelist: true, transform: true })`.
  `whitelist` xoá property lạ; `transform` biến payload thành instance DTO để `@Type` hoạt động.
- DTO mẫu có `@ApiProperty` tường minh: `apps/api/src/modules/users/dto/create-user.dto.ts`,
  `apps/api/src/modules/posts/dto/create-post.dto.ts`.
- Partial update: `apps/api/src/modules/users/dto/update-user.dto.ts` —
  `class UpdateUserDto extends PartialType(CreateUserDto) {}`.
- Response shape: `apps/api/src/modules/users/dto/user-response.dto.ts` —
  `@Expose` + `plainToInstance(UserResponseDto, instanceToPlain(entity))`.

## Gotchas

- **Viết `@ApiProperty` thủ công trên mọi DTO** — Swagger CLI plugin (tự sinh từ TS types)
  KHÔNG chạy được với builder rspack (swc-loader không chạy TS transformer). Thêm
  `compilerOptions.plugins` vào `nest-cli.json` là tự đào hố.
- Không có `transform: true` thì `@Type(() => Number)` vô dụng — query param vẫn là string.
- `whitelist` xoá property thừa im lặng; muốn 400 thay vì xoá thì thêm `forbidNonWhitelisted: true`.
- Sau `transform`, body là **instance** class — spread `{ ...dto }` làm mất prototype
  (oxlint `no-misused-spread` sẽ bắt, ví dụ trong `apps/api/src/modules/posts/posts.controller.ts`).
- `@Exclude()` đặt trên entity (`libs/database/src/blog/entities/user.entity.ts` → `passwordHash`)
  chỉ có tác dụng khi `ClassSerializerInterceptor` đang bật (project đăng ký global qua `APP_INTERCEPTOR`).

## Links

- https://docs.nestjs.com/techniques/validation
- https://github.com/typestack/class-transformer
- https://docs.nestjs.com/openapi/mapped-types
