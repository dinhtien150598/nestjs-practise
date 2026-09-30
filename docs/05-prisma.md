# 5. Prisma 7 (shop domain)

ORM schema-first, type-safe đầu cuối — client sinh ra từ `schema.prisma`.

## Là gì & cung cấp gì

`prisma` (CLI, 7.0.1) + `@prisma/client` (7.0.1) + `@prisma/adapter-pg` (7.0.1): schema DSL,
migrate, client TS sinh ra (ESM) với type infer toàn bộ model. Bảng `shop_*` trong **schema
postgres riêng `shop`** (TypeORM ở `public`).

## Cài đặt — PIN CHÍNH XÁC, không dùng `^`

```bash
pnpm add -D --save-exact prisma@7.0.1
pnpm add --save-exact @prisma/client@7.0.1 @prisma/adapter-pg@7.0.1
pnpm db:generate   # prisma generate -> libs/database/src/generated/ (đã gitignore)
```

## Cách project này dùng

- `libs/database/prisma/schema.prisma` — generator `prisma-client` với
  `output` + `moduleFormat = "esm"` + `runtime = "nodejs"`; `datasource schemas = ["shop"]`;
  model `@@schema("shop")` + `@@map("shop_*")`.
- `prisma.config.ts` (root, **bắt buộc ở v7**): schema path, migrations path, seed command,
  `datasource.url` — thêm `?schema=shop` (Prisma chỉ quản lý schema đó, không đụng `public`).
- `libs/database/src/shop/prisma.service.ts` — `PrismaService extends PrismaClient` với
  **driver adapter bắt buộc**: `new PrismaPg({ connectionString })`; `onModuleInit/$connect`,
  `onModuleDestroy/$disconnect` (v7 không tự lắp shutdown hook).
- Base repository: `libs/database/src/shop/base-prisma.repository.ts` (paged find, strict fetch,
  `withTransaction`); kế thừa: `libs/database/src/shop/repositories/*.repository.ts`.
- Migrate + seed: `pnpm db:migrate:shop --name init`, `pnpm db:seed:shop`.

## Gotchas

- **CLI 7.10 là "Prisma Developer Platform"** — KHÔNG còn `generate`/`migrate dev`/`db seed`
  (đổi thành contract/migration plan/db migrate). Pin 7.0.1 để giữ CLI ORM cổ điển.
- **Client và CLI lệch version nổ runtime**: client 7.10 + CLI 7.0.1 →
  `param-graph ... reading 'graph'` lúc new PrismaClient. Luôn đúng bộ 3 cùng version.
- **Env không tự load** — `prisma.config.ts` phải `import 'dotenv/config'` và thiếu
  `DATABASE_URL` là CLI lỗi ngay.
- v7 **bắt buộc driver adapter** (`new PrismaClient({ adapter })`) — config url trong
  PrismaClient không còn tác dụng.
- Chạy 2 ORM chung 1 DB: Prisma ở schema `shop` (`@@schema` + `?schema=shop`) — nếu không,
  `migrate dev` thấy bảng TypeORM ở `public` là đòi **reset database** (P3005).
- Generated client là **file .ts** trong `libs/database/src/generated/prisma/` — nhớ gitignore,
  `pnpm db:generate` trước khi `type-check`.

## Links

- https://www.prisma.io/docs/orm
- https://www.prisma.io/docs/orm/more/upgrade-guides/upgrading-versions/upgrading-to-prisma-7
- https://www.prisma.io/docs/orm/prisma-driver-adapters
