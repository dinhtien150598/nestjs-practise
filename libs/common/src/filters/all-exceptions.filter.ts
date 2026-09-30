import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';

/**
 * Catch-everything exception filter.
 *
 * Registration order matters: `APP_FILTER` providers run innermost-out, so a
 * globally registered AllExceptionsFilter is the LAST line of defence — route
 * filters first, then this one.
 *
 * GraphQL note: global filters run for resolvers too, but the GraphQL context
 * has no HTTP request/response — rethrow there and let Apollo format the
 * error (the `extensions.code` path).
 *
 * Nest 12 adds `errorCode` to `HttpExceptionOptions`
 * (`new BadRequestException('msg', { errorCode: 'ERR_X' })`) — machine-readable
 * error codes surface in the response body and are normalised here for
 * non-HttpException throws too.
 */
@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  private readonly logger = new Logger(AllExceptionsFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    if (host.getType<'graphql' | 'http'>() === 'graphql') {
      // Apollo Server turns the thrown value into a GraphQL error with
      // extensions.code — mutating an HTTP response here is impossible.
      throw exception;
    }

    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const body = exception.getResponse();
      const base =
        typeof body === 'string'
          ? { message: body }
          : (body as Record<string, unknown>);
      response.status(status).json({
        ...base,
        errorCode:
          (base['errorCode'] as string | undefined) ??
          HttpStatus[status] ??
          'HTTP_ERROR',
        path: request.url,
        method: request.method,
        timestamp: new Date().toISOString(),
      });
      return;
    }

    const errorId = crypto.randomUUID();
    this.logger.error(
      `Unhandled exception (errorId=${errorId}) on ${request.method} ${request.url}`,
      exception instanceof Error ? exception.stack : String(exception),
    );
    response.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      errorCode: 'INTERNAL_ERROR',
      errorId,
      message: 'Internal server error',
      path: request.url,
      method: request.method,
      timestamp: new Date().toISOString(),
    });
  }
}
