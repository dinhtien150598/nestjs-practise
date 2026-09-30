# 4. TypeORM 1.x + @nestjs/typeorm (blog domain)

ORM kiểu "active community" — repository pattern kế thừa được, relations khai báo decorator.

## Là gì & cung cấp gì

`typeorm` (1.1.1) + `@nestjs/typeorm` (12.0.2) + `pg` (8.23): DataSource, entities decorator,
Repository, QueryBuilder, migrations, subscribers. Bảng `blog_*` (public schema).

## Cài đặt

```bash
pnpm add typeorm @nestjs/typeorm pg
pnpm add -D ts-node   # CLI ESM cần
```

## Cách project này dùng

- Kết nối: `libs/database/src/blog/blog-typeorm.module.ts` — `TypeOrmModule.forRootAsync` đọc
  ConfigService, `synchronize: false` (migration là nguồn chân lý), naming strategy riêng.
- **BaseRepository kế thừa**: `libs/database/src/blog/base/base.repository.ts` —
  `BaseRepository<T> extends Repository<T>`: `findPage`, `findOneStrict`, `existsStrict`,
  `softDeleteById`, `withTransaction`, where-guard strip `undefined`.
- Kế thừa thật sự: `libs/database/src/blog/repositories/user.repository.ts` —
  `UserRepository extends BaseRepository<UserEntity>`; đăng ký bằng
  `{ provide: getRepositoryToken(UserEntity), useClass: UserRepository }`
  (xem `apps/api/src/modules/users/users.module.ts` — nhớ export provider cho module khác inject).
- Entities 1 chiều: `libs/database/src/blog/entities/` (User ← Post ← Comment; Post ⇄ Tag M-N owning side).
- Migrations: `libs/database/src/blog/blog.data-source.ts` + scripts
  `db:migrate:blog[:revert|:generate]` (package.json), chạy bằng `typeorm-ts-node-esm`.
- Seed: `libs/database/src/blog/blog.seed.ts` (`pnpm db:seed:blog`).

## Gotchas (đắt máu nhất của project)

- **Repository subclass PHẢI có constructor riêng** `constructor(dataSource: DataSource) { super(Entity, dataSource) }`.
  Constructor implicit `super(...args)` sẽ đẩy `dataSource` vào tham số `entity` → lỗi
  `createEntityManager of undefined` lúc DI.
- **`DataSource` phải là value import** (`import { DataSource } from 'typeorm'`) — `import type`
  bị xoá lúc compile → swc không emit `design:paramtypes` → DI nhận undefined.
  Tương tự mọi class inject cần `@Injectable()` để có metadata.
- **`invalidWhereValuesBehavior` mặc định `throw`** — `where` chứa `undefined` nổ runtime.
  BaseRepository strip `undefined` tập trung (giữ `FindOperator` nguyên vẹn).
- `relations` **bắt buộc object syntax** `{ author: true }` — string array đã bị xoá.
  Không còn `findByIds`/`findOneById` → dùng `findBy({ id: In([...]) })`; `exists()` không phải `exist()`.
- **`@RelationId` là virtual** — không `where` theo được; lọc qua relation: `{ post: { id } }`.
- **SnakeNamingStrategy bị xoá khỏi 1.x** — tự viết: `libs/database/src/naming/snake-naming.strategy.ts`.
- **Entity graph 1 chiều** (không import ngược) — cycle User↔Post↔Comment↔Tag gây TDZ
  `Cannot access 'UserEntity' before initialization` khi rspack bundle ESM. Inverse side bỏ đi,
  relation vẫn query được từ owning side.
- Seed qua **tsx** phải `--tsconfig libs/database/tsconfig.json` — tsx 4.23 tự detect tsconfig sai,
  decorator bị compile stage-3 → nổ `object.constructor` trong decorator TypeORM.

## Links

- https://typeorm.io
- https://docs.nestjs.com/techniques/database
- https://typeorm.io/docs/releases/1.0/upgrading-from-0.3
