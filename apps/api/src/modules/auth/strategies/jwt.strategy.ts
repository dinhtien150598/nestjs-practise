import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import type { AuthenticatedUser } from '@app/common';

export interface AccessTokenClaims {
  sub: string;
  email: string;
  roles: string[];
  type: 'access';
}

/**
 * Validates `Authorization: Bearer <token>` on every non-`@IsPublic` route
 * (the guard is registered globally — see `auth.module.ts`).
 */
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey:
        config.get('jwt', { infer: true })?.accessSecret ??
        'dev-access-secret-change-me',
    });
  }

  validate(claims: AccessTokenClaims): AuthenticatedUser {
    // Whatever is returned here becomes `request.user` (@CurrentUser).
    return { id: claims.sub, email: claims.email, roles: claims.roles };
  }
}
