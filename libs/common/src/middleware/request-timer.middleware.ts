import type { NextFunction, Request, Response } from 'express';

/**
 * Functional middleware — the simplest kind: a plain function applied via
 * `MiddlewareConsumer.apply(...)` (see `apps/api/src/app.module.ts`).
 *
 * Note the timing trap it documents: response headers must be set BEFORE the
 * body is sent, so the measured duration can only be logged from the
 * `finish` event — mutating headers there crashes with
 * ERR_HTTP_HEADERS_SENT.
 */
export function requestTimerMiddleware(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startedAt = Date.now();
  res.setHeader('X-Request-Started-At', new Date(startedAt).toISOString());
  res.on('finish', () => {
    // pino-http normally attaches a logging function to `req.log` — guard on
    // typeof so this middleware also works in apps without nestjs-pino
    // (and with Express versions where the property is a plain object).
    const { log } = req as Request & { log?: unknown };
    if (typeof log === 'function') {
      (log as (obj: object, msg?: string) => void)(
        { processingTimeMs: Date.now() - startedAt },
        'request timing',
      );
    }
  });
  next();
}
