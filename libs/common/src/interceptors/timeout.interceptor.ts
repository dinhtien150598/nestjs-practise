import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  RequestTimeoutException,
} from '@nestjs/common';
import { catchError, timeout, type Observable } from 'rxjs';
import { throwError } from 'rxjs';

export const DEFAULT_ROUTE_TIMEOUT_MS = 2_000;

/**
 * Aborts handlers that exceed the budget — the TimeoutInterceptor from the
 * Nest docs, mapping the rxjs timeout to Nest's 408.
 */
@Injectable()
export class TimeoutInterceptor implements NestInterceptor {
  constructor(private readonly timeoutMs: number = DEFAULT_ROUTE_TIMEOUT_MS) {}

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      timeout(this.timeoutMs),
      catchError((error: unknown) => {
        if (error instanceof Error && error.name === 'TimeoutError') {
          return throwError(
            () => new RequestTimeoutException('Route timed out'),
          );
        }
        return throwError(() => error);
      }),
    );
  }
}
