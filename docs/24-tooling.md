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

## Links

- https://pnpm.io/settings
- https://docs.nestjs.com/cli/monorepo
- https://oxc.rs/docs/guide/usage/linter
- https://rspack.dev
