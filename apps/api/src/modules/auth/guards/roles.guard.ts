import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Roles, type AuthenticatedUser } from '@app/common';
import type { Request } from 'express';

/**
 * Role-based access control. Runs AFTER JwtAuthGuard (guard registration
 * order = APP_GUARD order), so `request.user` is populated.
 *
 * No @Roles metadata -> route is open to any authenticated user.
 */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required =
      this.reflector.get(Roles, context.getHandler()) ??
      this.reflector.get(Roles, context.getClass());
    if (!required || required.length === 0) return true;

    const request = context.switchToHttp().getRequest<Request & { user?: AuthenticatedUser }>();
    const user = request.user;
    if (!user) return false; // unauthenticated — should not happen after JwtAuthGuard

    const allowed = required.some((role) => user.roles.includes(role));
    if (!allowed) {
      throw new ForbiddenException(
        `Requires one of: ${required.join(', ')}`,
      );
    }
    return true;
  }
}
