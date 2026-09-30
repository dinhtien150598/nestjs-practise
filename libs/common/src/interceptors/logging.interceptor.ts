import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import type { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';

/**
 * Logs every handler invocation with its duration — the LoggingInterceptor
 * from the Nest docs. Complements request-level logging from nestjs-pino:
 * pino logs the HTTP layer, this logs the handler layer.
 */
@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger(LoggingInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const handler = context.getHandler().name;
    const startedAt = Date.now();

    return next.handle().pipe(
      tap({
        next: () =>
          this.logger.log(
            `${request.method} ${request.url} -> ${handler} (+${Date.now() - startedAt}ms)`,
          ),
        error: (error: unknown) =>
          this.logger.error(
            `${request.method} ${request.url} -> ${handler} FAILED (+${Date.now() - startedAt}ms)`,
            error instanceof Error ? error.message : String(error),
          ),
      }),
    );
  }
}
