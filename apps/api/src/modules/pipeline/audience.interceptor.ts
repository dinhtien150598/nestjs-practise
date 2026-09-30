import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { map } from 'rxjs/operators';

/**
 * Metadata travels handler → pipeline via `Reflector`: `SetMetadata` writes
 * it at decoration time, and guards/interceptors read it from the
 * `ExecutionContext` (see `getHandler()`/`getClass()`). Handlers themselves
 * don't receive the context — that's why this lives in an interceptor
 * (and later, in the P5 guards).
 */
@Injectable()
export class AudienceInterceptor implements NestInterceptor {
  constructor(private readonly reflector: Reflector) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const audience = this.reflector.get<string | undefined>(
      'audience',
      context.getHandler(),
    );
    return next.handle().pipe(map((data) => ({ audience, data })));
  }
}
