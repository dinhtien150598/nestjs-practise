// Shared bootstrap for every e2e run (vitest.config.e2e.ts -> setupFiles).
// Keeps one place to load env and later assert that the infra services the
// suite depends on (postgres/redis/...) are reachable.
process.env.NODE_ENV ??= 'test';
