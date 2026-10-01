import { vi, describe, expect, it, beforeEach } from 'vitest';
import { Reflector } from '@nestjs/core';
import { ForbiddenException } from '@nestjs/common';
import type { ExecutionContext } from '@nestjs/common';
import { IsPublic, Roles, type AuthenticatedUser } from '@app/common';
import { JwtAuthGuard } from './jwt-auth.guard.js';
import { RolesGuard } from './roles.guard.js';

/** Builds a Nest ExecutionContext fake for HTTP-style guard tests. */
function httpContext(opts: {
  handlerIsPublic?: boolean;
  user?: AuthenticatedUser;
  requiredRoles?: string[];
}): ExecutionContext {
  const request = { user: opts.user };
  const handler = {};
  if (opts.handlerIsPublic) Reflect.defineMetadata(IsPublic.KEY, true, handler);
  if (opts.requiredRoles)
    Reflect.defineMetadata(Roles.KEY, opts.requiredRoles, handler);
  return {
    getType: () => 'http',
    switchToHttp: () => ({ getRequest: () => request }),
    getHandler: () => handler,
    getClass: () => class {},
  } as unknown as ExecutionContext;
}

describe('JwtAuthGuard', () => {
  let guard: JwtAuthGuard;

  beforeEach(() => {
    guard = new JwtAuthGuard(new Reflector());
    // Passport machinery is not under test — only the @IsPublic opt-out.
    vi.spyOn(
      Object.getPrototypeOf(JwtAuthGuard.prototype),
      'canActivate',
    ).mockImplementation(() => 'passthrough' as never);
  });

  it('short-circuits @IsPublic() handlers', () => {
    const result = guard.canActivate(httpContext({ handlerIsPublic: true }));
    expect(result).toBe(true);
  });

  it('delegates to passport when not public', () => {
    const result = guard.canActivate(httpContext({}));
    expect(result).toBe('passthrough');
  });
});

describe('RolesGuard', () => {
  let guard: RolesGuard;

  beforeEach(() => {
    guard = new RolesGuard(new Reflector());
  });

  it('allows routes without @Roles metadata', () => {
    expect(
      guard.canActivate(
        httpContext({ user: { id: 'u', email: 'e', roles: [] } }),
      ),
    ).toBe(true);
  });

  it('allows users with a required role', () => {
    const context = httpContext({
      user: { id: 'u', email: 'e', roles: ['admin'] },
      requiredRoles: ['admin'],
    });
    expect(guard.canActivate(context)).toBe(true);
  });

  it('throws ForbiddenException without a required role', () => {
    const context = httpContext({
      user: { id: 'u', email: 'e', roles: ['user'] },
      requiredRoles: ['admin'],
    });
    expect(() => guard.canActivate(context)).toThrow(ForbiddenException);
  });

  it('rejects unauthenticated requests on role-protected routes', () => {
    expect(guard.canActivate(httpContext({ requiredRoles: ['admin'] }))).toBe(
      false,
    );
  });
});
