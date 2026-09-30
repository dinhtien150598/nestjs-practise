import { defineConfig } from 'vitest/config';

export default defineConfig({
  // Vite ≥7 resolves the `@app/*` path aliases from tsconfig.json natively.
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    globals: true,
    root: './',
    include: ['apps/*/test/**/*.e2e-spec.ts'],
    exclude: ['**/node_modules/**', '**/dist/**'],
    // The suites share one postgres/redis instance — run files sequentially.
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
    setupFiles: ['test/setup-e2e.ts'],
  },
});
