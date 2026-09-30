import { ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IsPublic } from '@app/common';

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
    super();
  }

  canActivate(context: ExecutionContext) {
    const isPublic =
      this.reflector.get(IsPublic, context.getHandler()) ||
      this.reflector.get(IsPublic, context.getClass());
    if (isPublic) return true;
    return super.canActivate(context);
  }
}
