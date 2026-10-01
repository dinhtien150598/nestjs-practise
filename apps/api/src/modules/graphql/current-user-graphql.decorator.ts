import { createParamDecorator, type ExecutionContext } from '@nestjs/common';
import type { AuthenticatedUser } from '@app/common';

/**
 * Execution-context demo: the same logical decorator works across protocols.
 * For GraphQL, arguments are (args, context, info) — the passport user lives
 * on `context.req.user` (global guards run for resolvers too).
 */
export const CurrentUserGraphql = createParamDecorator(
  (
    _data: unknown,
    context: ExecutionContext,
  ): AuthenticatedUser | undefined => {
    if (context.getType<'graphql'>() === 'graphql') {
      return context.getArgByIndex(2)?.req?.user as
        AuthenticatedUser | undefined;
    }
    return context.switchToHttp().getRequest().user as
      AuthenticatedUser | undefined;
  },
);
