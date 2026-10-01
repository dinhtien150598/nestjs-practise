import 'dotenv/config';
import { createObserveModule, type ObserveOptions } from '@nestjs/observe';

/**
 * @nestjs/observe wiring (P6, experimental 0.x).
 *
 * `createObserveModule()` returns BOTH halves the agent needs:
 * - `ObserveInstrument` — passed to `NestFactory.create` via the `instrument`
 *   app option (Nest 12's instrumentation hook); wraps bootstrap and the
 *   request lifecycle,
 * - `ObserveModule` — a DynamicModule registered in `AppModule` that carries
 *   the options (credentials, sampling, redaction).
 *
 * The collector is a hosted service (observe.nestjs.com) that ingests traces
 * with an app key/secret pair. This repo keeps its "clean boot without any
 * external service" guarantee by gating on those two env vars: absent, the
 * app boots exactly as before — no instrument, no module, no network calls.
 *
 * `import 'dotenv/config'` runs at module-evaluation time, BEFORE the
 * `AppModule` decorator reads `observeModule()` — both this file's importers
 * (main.ts, app.module.ts) see `.env` values. ConfigModule later re-reads the
 * same file; dotenv never overrides variables that are already set.
 */
const { ObserveModule, ObserveInstrument } = createObserveModule();

export { ObserveInstrument };

/** The agent only has somewhere to ship telemetry when both credentials exist. */
export function isObserveConfigured(
  env: NodeJS.ProcessEnv = process.env,
): boolean {
  return Boolean(env.OBSERVE_APP_KEY && env.OBSERVE_APP_SECRET);
}

/**
 * `null` when disabled — the `AppModule` imports array spreads it away.
 * Typed as `DynamicModule | null` implicitly through `forRoot`'s return.
 */
export function observeModule(
  env: NodeJS.ProcessEnv = process.env,
): ReturnType<typeof ObserveModule.forRoot> | null {
  if (!isObserveConfigured(env)) return null;

  const options: ObserveOptions = {
    appKey: env.OBSERVE_APP_KEY!,
    appSecret: env.OBSERVE_APP_SECRET!,
    serviceId: env.OBSERVE_SERVICE_ID ?? 'nestjs-practise-api',
    // Optional self-hosted collector override; unset = hosted default.
    ...(env.OBSERVE_ENDPOINT ? { endpoint: env.OBSERVE_ENDPOINT } : {}),
    serviceVersion: '0.1.0',
    // Expected outcomes (404/401/403 validation rejections) still appear on
    // charts and the Errors page — only their span trees are dropped, since
    // every span is a metered event.
    skipSpans: [400, 401, 403, 404],
  };
  return ObserveModule.forRoot(options);
}
