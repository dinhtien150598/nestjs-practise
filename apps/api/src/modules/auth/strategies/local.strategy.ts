import { Injectable, UnauthorizedException } from '@nestjs/common';
import { PassportStrategy } from '@nestjs/passport';
import { Strategy } from 'passport-local';
import type { UserEntity } from '@app/database';
import { AuthService } from '../auth.service.js';

/**
 * Username/password verification for `POST /auth/login`. Passport calls
 * `validate()` with the request body's `username`/`password` fields — the
 * login DTO maps `email` into `username` (see `auth.controller.ts`).
 */
@Injectable()
export class LocalStrategy extends PassportStrategy(Strategy) {
  constructor(private readonly authService: AuthService) {
    // passport-local reads `username` by default — accept `email` instead.
    super({ usernameField: 'email' });
  }

  async validate(email: string, password: string): Promise<UserEntity> {
    const user = await this.authService.validateCredentials(email, password);
    if (!user) {
      // Same message for unknown email and wrong password — no user probing.
      throw new UnauthorizedException('Invalid credentials');
    }
    return user;
  }
}
