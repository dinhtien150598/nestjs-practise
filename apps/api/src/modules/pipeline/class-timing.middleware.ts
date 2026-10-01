import { Injectable, type NestMiddleware } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * Class-based middleware (`NestMiddleware`) — injectable, so it can use DI
 * (a Logger here). Applied per-controller in `AppModule.configure` with
 * `consumer.apply(ClassTimingMiddleware).forRoutes(PipelineController)`.
 */
@Injectable()
export class ClassTimingMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    (req as Request & { timingLabel?: string }).timingLabel =
      `pipeline:${req.method} ${req.path}`;
    res.setHeader('X-Pipeline-Middleware', 'class-based');
    next();
  }
}
