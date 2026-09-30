# 7. argon2 (hash mật khẩu)

Hàm băm mật khẩu thắng Password Hashing Competition — mặc định hiện đại.

## Là gì & cung cấp gì

`argon2` (0.45.1): `hash()` (argon2id, salt tự sinh), `verify()` (constant-time).
Native module nhưng có prebuilt binaries cho macOS/Linux phổ biến.

## Cài đặt

```bash
pnpm add argon2
# pnpm-workspace.yaml cần:
# allowBuilds: { argon2: true }
```

## Cách project này dùng

- `apps/api/src/modules/auth/password.service.ts` — wrapper `hash`/`verify`, service inject
  vào `AuthService` (không gọi argon2 trực tiếp trong business code).
- Seed tạo user với hash thật: `libs/database/src/blog/blog.seed.ts`.
- Đăng nhập test: `admin@nest.local` / `Password123!`.

## Gotchas

- pnpm ≥10 **chặn postinstall** — thiếu `argon2: true` trong `allowBuilds` (pnpm-workspace.yaml,
  KHÔNG phải package.json#pnpm) là script build bị bỏ qua. May mắn: argon2 nạp prebuilt từ
  package nên vẫn import được; nhưng cứ allow cho chuẩn.
- Smoke test nhanh sau install:
  `node --input-type=module -e "import('argon2').then(m=>m.default.hash('x')).then(console.log)"`
- `hash()` trả Promise — quên `await` là so sánh Promise với string, luôn false.
- Nền tảng lạ (Alpine musl cũ…) không có prebuilt → cần toolchain build; phương án thay thế
  nhẹ nhàng: `bcryptjs` (pure JS, chậm hơn nhưng không native).

## Links

- https://github.com/ranisalt/node-argon2
- https://argon2-cffi.readthedocs.io/en/stable/argon2.html
