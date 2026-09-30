# 6. Passport + JWT (auth hoàn chỉnh)

Xác thực local (email/password) + JWT access/refresh có rotation, RBAC theo roles.

## Là gì & cung cấp gì

`@nestjs/passport` (12.0.0) + `passport` (0.7) + `passport-local` (1.0) + `passport-jwt` (4.0.1)
+ `@nestjs/jwt` (12.0.2): strategy pattern cho xác thực, guard gắn strategy, JwtService ký/verify.

## Cài đặt

```bash
pnpm add @nestjs/passport passport passport-local passport-jwt @nestjs/jwt
pnpm add -D @types/passport-local @types/passport-jwt
```

## Cách project này dùng

- Service: `apps/api/src/modules/auth/auth.service.ts` — issue cặp token, **refresh rotation**:
  jti sống trong Redis (`auth:refresh:<jti>`), rotate xoá jti cũ; mọi refresh token lưu thêm
  bản ghi hash sha256 vào `blog_refresh_tokens` (audit + revoke).
- Strategies: `apps/api/src/modules/auth/strategies/local.strategy.ts` (đọc field `email`),
  `jwt.strategy.ts` (bearer, claims → `request.user`).
- Guards: `apps/api/src/modules/auth/guards/` — `JwtAuthGuard` (global qua APP_GUARD,
  opt-out bằng `@IsPublic()`), `RolesGuard` + `@Roles(['admin'])`
  (`libs/common/src/decorators/roles.decorator.ts`), `FeatureFlagGuard`.
- Flow: `apps/api/src/modules/auth/auth.controller.ts` — `/auth/login` (LocalAuthGuard,
  throttle 5/phút), `/auth/refresh`, `/auth/logout`, `/auth/me` (`@CurrentUser`).
- Config secret/TTL: `apps/api/src/config/jwt.config.ts` (type `StringValue` của `ms`).

## Gotchas

- **Global guard chạy cả GraphQL resolver** — passport trong Apollo context không có
  `switchToHttp().getRequest()`; guard phải override `getRequest()` trả
  `GqlExecutionContext.create(context).getContext().req` (xem `jwt-auth.guard.ts`).
- **`session: false`** cho JWT stateless — tránh passport đòi `req.logIn` (nổ
  `Cannot read properties of undefined (reading 'logIn')` dưới GraphQL).
- `@IsPublic()` built từ `Reflector.createDecorator()` — check cả handler lẫn class.
- Thứ tự APP_GUARD: JwtAuthGuard → RolesGuard → FeatureFlagGuard (auth trước authz).
- Thông báo lỗi đăng nhập phải giống nhau cho "sai email" và "sai mật khẩu" (chống probing).
- Rotation sai một bước làDoS chính mình: luôn verify type === 'refresh', luôn kiểm tra jti
  còn "sống" trong Redis trước khi cấp cặp mới.

## Links

- https://docs.nestjs.com/security/authentication
- https://docs.nestjs.com/security/authorization
- https://www.passportjs.org/packages/passport-jwt/
