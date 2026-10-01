# 24. Tooling: pnpm 12 + rspack + oxlint + prettier + ESM

Bộ khung chất lượng: monorepo Nest CLI, builder rspack, lint 0-warning, chuẩn ESM.

## Là gì & cung cấp gì

- `pnpm` (12.3): cài nhanh, strict node_modules, script build chạy trong `pnpm-workspace.yaml` settings.
- Nest CLI 12 + **rspack** builder (mặc định monorepo; webpack deprecated) + tsconfig paths.
- `oxlint` (1.86) + `oxlint-tsgolint` — lint type-aware rất nhanh; `prettier` (3.4) format riêng.
- `typescript` **6.0.3** (TS 7 native chưa phải target của Nest 12).

## Cài đặt / cấu hình

- `pnpm-workspace.yaml`: `allowBuilds` (argon2/prisma/esbuild/msgpackr-extract/protobufjs) —
  pnpm ≥10 chặn postinstall mặc định, **settings nằm ở đây chứ không phải package.json#pnpm**.
- `nest-cli.json`: `monorepo: true`, 4 apps + 3 libs, mọi app `"builder": "rspack"`,
  api có `assets` copy `**/*.proto`.
- `fork-ts-checker-webpack-plugin` **phải cài** — rspack/swc không type-check; có plugin thì
  build tự chạy type-check (thử viết lỗi type: build phải fail).
- `tsconfig.json` root solution-style (`files: []` + references), ESM:
  `module/moduleResolution: nodenext`, `target: ES2023`, `strict: true`.
- Scripts: `build` (4 app), `lint` = `oxlint --type-aware apps libs test`,
  `type-check` = `tsc -p <app> --noEmit` × 4, `format` tách riêng.
- `packageManager: "pnpm@12.3.4"` trong package.json — corepack/CI đọc để pin đúng
  pnpm version (`pnpm/action-setup` không cần truyền version).

## Git hooks: husky + lint-staged + commitlint

- `husky` 9: `prepare: "husky"` trong package.json (chạy lúc `pnpm install`) — set
  `core.hooksPath=.husky/_`; hook thật nằm ở `.husky/pre-commit`, `.husky/commit-msg`
  (script shell thuần, không cần shebang như husky ≤8).
- `lint-staged` (`.lintstagedrc.mjs`): pre-commit chỉ chạm **file staged** —
  `prettier --write` + `oxlint --type-aware --fix` cho `.ts`; json/md/yml chỉ prettier.
  Bổ sung cho gate full-repo, không thay thế.
- `commitlint` (`commitlint.config.mjs`): extends `@commitlint/config-conventional` —
  ép Conventional Commits (`feat(p12): ...`). Đã tắt `body-max-line-length`
  (commit body dán prose tiếng Việt, limit 100 cột không mua được gì).
- Gotcha tự gặp: hook file **không có exec bit bị git bỏ qua âm thầm** (không lỗi
  nào báo) — `chmod +x .husky/pre-commit .husky/commit-msg` nếu tạo/tay đụng vào.
- Test hook không cần commit thật: `echo "feat: x" | pnpm exec commitlint`.

## GitHub Actions CI (`.github/workflows/ci.yml`)

Gate trong FEATURES.md biến thành contract, 2 job trên `ubuntu-latest` (node 24,
pnpm từ field `packageManager`, cache pnpm):

- **gate**: `db:generate` (client prisma bị gitignore — checkout mới phải generate)
  → `lint` → `format:check` → `type-check` → `build` → `test`. Job có **service
  container redis:8** — spec round-trip redis chỉ _tự skip_ khi không có redis,
  có service thì nó chạy thật.
- **e2e**: `infra:up` (compose đủ 6 service, `--wait` theo healthcheck) → migrate +
  seed cả 2 domain → `test:e2e`. Trình tự này y hệt quickstart trong README.
- `concurrency` cancel run cũ cùng branch/PR. Không gắn badge vì repo chưa có remote.

## compodoc (`pnpm docs:compodoc`)

- `scripts/build-compodoc.mjs` chạy `compodoc -p apps/<app>/tsconfig.app.json` × 4
  app → `documentation/<app>/` (gitignored — generate, đừng commit).
- compodoc đọc 1 tsconfig/lần nên monorepo phải chạy từng app; spec files bị loại
  sẵn qua `exclude` của tsconfig.app.json.
- Gotcha tự gặp: ghi `**/*spec.ts` trong **block comment** của file `.mjs` làm
  comment đóng sớm ở `*/` → SyntaxError khi `node` chạy script.

## Quy ước ESM (bắt buộc nhớ)

1. Relative import **phải có đuôi `.js`** (`./x.js` dù file là `.ts`).
2. `import.meta.dirname` thay `__dirname`; không `require()` (dùng `createRequire` nếu cực cần).
3. Alias `@app/*` trỏ tới **entry file** `libs/<x>/src/index.ts` (không trỏ thư mục) —
   chỉ chạy đúng với builder rspack (TsconfigPathsPlugin); builder `tsc` sẽ vỡ lúc runtime.
4. Mỗi lib có literal `tsconfig.json` extends `tsconfig.lib.json` (vite/oxc chỉ tìm tên đó).
5. Prettier tách khỏi linter — không `plugin:prettier`; `endOfLine: 'auto'`.

## Gotchas

- `pnpm -s <script>` không còn — gọi `pnpm <script>` thường.
- Cài/xoá package nhiều lần có thể để lại **symlink lỏng** trong `node_modules/@nestjs/*` —
  sửa: `ln -s ../.pnpm/<đúng-thư-mục-có-peer-hash>/node_modules/<pkg> node_modules/@nestjs/<pkg>`.
- Swagger CLI plugin + rspack: không tương thích (xem docs/08).
- oxlint type-aware: giữ `no-floating-promises` ở mức error và **fix hết** — warning cũng là bẩn.
- Gate chất lượng của project (chạy sau mỗi thay đổi):
  `pnpm build && pnpm lint && pnpm type-check && pnpm test` — phải 0 error 0 warning.
  CI (`.github/workflows/ci.yml`) chạy thêm `format:check` — format code trước khi commit.
- `.prettierignore` chặn `dist/ coverage/ documentation/ libs/database/src/generated/`
  — **không format code do tool generate**, gây churn vô nghĩa mỗi lần regenerate.

## Links

- https://pnpm.io/settings
- https://docs.nestjs.com/cli/monorepo
- https://oxc.rs/docs/guide/usage/linter
- https://rspack.dev
- https://huskyjs.github.io · https://commitlint.js.org · https://compodoc.app
