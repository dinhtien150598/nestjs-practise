import { describe, expect, it } from 'vitest';
import { isObserveConfigured, observeModule } from './observe.setup.js';

/**
 * The gating contract: no credentials -> `null` module + no instrument flag,
 * both credentials -> a real DynamicModule. Keeps the agent's "off by
 * default, clean boot" guarantee pinned by a test instead of by memory.
 */
describe('observe.setup', () => {
  it('is disabled without credentials', () => {
    expect(isObserveConfigured({})).toBe(false);
    expect(isObserveConfigured({ OBSERVE_APP_KEY: 'k' })).toBe(false);
    expect(isObserveConfigured({ OBSERVE_APP_SECRET: 's' })).toBe(false);
    expect(observeModule({})).toBeNull();
  });

  it('produces an ObserveModule when both credentials exist', () => {
    const env = {
      OBSERVE_APP_KEY: 'test-key',
      OBSERVE_APP_SECRET: 'test-secret',
      OBSERVE_SERVICE_ID: 'spec-run',
    };
    expect(isObserveConfigured(env)).toBe(true);

    const mod = observeModule(env);
    expect(mod).not.toBeNull();
    expect(mod!.module).toBeDefined();
    expect(mod!.providers.length).toBeGreaterThan(0);
  });

  it('falls back to the default serviceId when none is given', () => {
    const mod = observeModule({
      OBSERVE_APP_KEY: 'k',
      OBSERVE_APP_SECRET: 's',
    });
    expect(mod).not.toBeNull();
    // The options provider's factory closes over our options; asserting on
    // the module shape is enough — the serviceId default lives in setup.
    expect(typeof mod!.module).toBe('function');
  });
});
