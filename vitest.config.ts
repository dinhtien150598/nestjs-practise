import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

// Explicit alias map — vite's native tsconfigPaths resolves `@app/*` for
// imported modules but NOT for spec entry files, which breaks direct alias
// imports inside specs.
const app = (lib: string): string =>
  fileURLToPath(new URL(`./libs/${lib}/src/index.ts`, import.meta.url));

export default defineConfig({
  resolve: {
    tsconfigPaths: true,
    alias: {
      '@app/common': app('common'),
      '@app/database': app('database'),
      '@app/contracts': app('contracts'),
    },
  },
  test: {
    globals: true,
    root: './',
    include: ['apps/**/*.spec.ts', 'libs/**/*.spec.ts'],
    // `*.e2e-spec.ts` also matches `*.spec.ts` — keep e2e in its own run
    // (vitest.config.e2e.ts) so specs never execute twice.
    exclude: ['**/*.e2e-spec.ts', '**/node_modules/**', '**/dist/**'],
  },
});
