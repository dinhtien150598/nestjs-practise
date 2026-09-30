import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Vite ≥7 resolves the `@app/*` path aliases from tsconfig.json natively
  // (no vite-tsconfig-paths plugin needed).
  resolve: {
    tsconfigPaths: true,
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
