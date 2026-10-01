import { describe, expect, it } from 'vitest';
import { lastValueFrom, of } from 'rxjs';
import { TransformInterceptor } from './transform.interceptor.js';

describe('TransformInterceptor', () => {
  it('wraps handler data in the { data, meta } envelope', async () => {
    const interceptor = new TransformInterceptor<unknown>();
    const context = {
      switchToHttp: () => ({
        getRequest: () => ({ url: '/demo', method: 'GET' }),
        getResponse: () => ({ statusCode: 200 }),
      }),
    } as never;
    const handler = { handle: () => of({ hello: 'world' }) } as never;

    const envelope = await lastValueFrom(
      interceptor.intercept(context, handler),
    );

    expect(envelope.data).toEqual({ hello: 'world' });
    expect(envelope.meta.path).toBe('/demo');
    expect(envelope.meta.method).toBe('GET');
    expect(typeof envelope.meta.durationMs).toBe('number');
  });
});
