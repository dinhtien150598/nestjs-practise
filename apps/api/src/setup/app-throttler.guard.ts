import { ExecutionContext, Injectable } from '@nestjs/common';
import { GqlExecutionContext } from '@nestjs/graphql';
import { ThrottlerGuard } from '@nestjs/throttler';
import type { Request, Response } from 'express';

/**
 * ThrottlerGuard taught about GraphQL. The stock guard reads the HTTP
 * request via `switchToHttp` — under Apollo that context is empty, so the
 * request/response pair is pulled from the GraphQL context instead.
 *
 * IMPORTANT: the base class calls `getRequestResponse(context)` WITHOUT
 * awaiting — this override must stay SYNCHRONOUS or destructuring yields
 * `undefined` and `req.ip` explodes.
 */
@Injectable()
export class AppThrottlerGuard extends ThrottlerGuard {
  protected override getRequestResponse(context: ExecutionContext): {
    req: Request;
    res: Response;
  } {
    if (context.getType<'graphql'>() === 'graphql') {
      const { req, res } = GqlExecutionContext.create(context).getContext<{
        req: Request;
        res: Response;
      }>();
      return { req, res };
    }
    // Base signature is loose (Record<string, any>) — narrow it for callers.
    return super.getRequestResponse(context) as { req: Request; res: Response };
  }
}
