import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { catchError, type Observable } from 'rxjs';
import { throwError } from 'rxjs';

/**
 * Error interceptor — the "tap errors on the way out" counterpart of the
 * LoggingInterceptor. Runs BEFORE exception filters in the pipeline
 * (interceptors wrap the handler; filters wrap the whole request).
 */
@Injectable()
export class ErrorInterceptor implements NestInterceptor {
  private readonly logger = new Logger(ErrorInterceptor.name);

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const request = context
      .switchToHttp()
      .getRequest<{ method: string; url: string }>();
    return next.handle().pipe(
      catchError((error: unknown) => {
        this.logger.error(
          `Handler error on ${request.method} ${request.url}: ${error instanceof Error ? error.message : String(error)}`,
        );
        return throwError(() => error);
      }),
    );
  }
}
