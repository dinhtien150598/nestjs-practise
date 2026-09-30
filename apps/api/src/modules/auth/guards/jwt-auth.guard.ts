import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { GqlExecutionContext } from '@nestjs/graphql';
import { AuthGuard } from '@nestjs/passport';
import { IsPublic } from '@app/common';
import type { Request } from 'express';

/**
 * Global authentication gate, registered via APP_GUARD (see auth.module).
 * Opt-out is `@IsPublic()` (built with `Reflector.createDecorator` in
 * libs/common) — the decorator object itself is the type-safe metadata key,
 * so there is no string constant to mistype.
 *
 * Checked per-HANDLER then per-CLASS: decorating a whole controller with
 * @IsPublic() whitelists all of its routes.
 */
@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    // session:false = stateless JWT: passport skips session bookkeeping.
    super({ session: false });
  }

  canActivate(context: ExecutionContext) {
    const isPublic =
      this.reflector.get(IsPublic, context.getHandler()) ||
      this.reflector.get(IsPublic, context.getClass());
    if (isPublic) return true;
    return super.canActivate(context);
  }

  /**
   * Under Apollo, `switchToHttp().getRequest()` is undefined — passport's
   * authenticate middleware needs the real express request (from the GraphQL
   * context) to attach req.logIn/user.
   */
  getRequest(context: ExecutionContext): Request {
    if (context.getType<'graphql'>() === 'graphql') {
      return GqlExecutionContext.create(context).getContext().req as Request;
    }
    return context.switchToHttp().getRequest<Request>();
  }
}
