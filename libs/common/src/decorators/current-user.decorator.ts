import { createParamDecorator, type ExecutionContext } from '@nestjs/common';

/**
 * Minimal shape every auth mechanism in this project attaches to
 * `request.user` (JWT payload today, more later).
 */
export interface AuthenticatedUser {
  id: string;
  email: string;
  roles: string[];
}

/**
 * `createParamDecorator` example from the Nest docs:
 *
 *   @Get('me')
 *   me(@CurrentUser() user: AuthenticatedUser) { ... }
 *
 * An optional data argument would let callers pick a field:
 *   @CurrentUser('id') userId: string
 */
export const CurrentUser = createParamDecorator(
  (field: keyof AuthenticatedUser | undefined, ctx: ExecutionContext) => {
    const request = ctx
      .switchToHttp()
      .getRequest<{ user?: AuthenticatedUser }>();
    const user = request.user;
    return field && user ? user[field] : user;
  },
);
