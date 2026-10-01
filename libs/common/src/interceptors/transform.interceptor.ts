import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

export interface Envelope<T> {
  data: T;
  meta: {
    path: string;
    method: string;
    durationMs: number;
    timestamp: string;
  };
}

/**
 * Wraps every response in `{ data, meta }` — the classic
 * "TransformInterceptor" from the Nest docs, extended with timing metadata.
 *
 * Applied per-controller (see `AppController`) rather than globally: GraphQL
 * and WebSocket surfaces should keep their own response shapes.
 */
@Injectable()
export class TransformInterceptor<T> implements NestInterceptor<
  T,
  Envelope<T>
> {
  intercept(
    context: ExecutionContext,
    next: CallHandler<T>,
  ): Observable<Envelope<T>> {
    const startedAt = Date.now();
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    return next.handle().pipe(
      map((data) => ({
        data,
        meta: {
          path: request.url,
          method: request.method,
          durationMs: Date.now() - startedAt,
          timestamp: new Date().toISOString(),
          statusCode: response.statusCode,
        },
      })),
    );
  }
}
