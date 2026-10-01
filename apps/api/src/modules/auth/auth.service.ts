import {
  Inject,
  Injectable,
  Logger,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { InjectRepository, getRepositoryToken } from '@nestjs/typeorm';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { createHash } from 'node:crypto';
import type { Repository } from 'typeorm';
import type { JwtConfig } from '../../config/index.js';
import { RefreshTokenEntity, UserEntity, UserRepository } from '@app/database';
import { PasswordService } from './password.service.js';

interface AccessPayload {
  sub: string;
  email: string;
  roles: string[];
  type: 'access';
}

interface RefreshPayload {
  sub: string;
  jti: string;
  type: 'refresh';
}

const REFRESH_TTL_MS = 7 * 24 * 60 * 60 * 1_000;
const sha256 = (value: string): string =>
  createHash('sha256').update(value).digest('hex');

/**
 * JWT access/refresh flow with rotation:
 *
 * - access token: short-lived (15m), stateless, carries roles.
 * - refresh token: long-lived (7d), carries a `jti`. The LIVE jti set is kept
 *   in Redis (`auth:refresh:<jti>` -> userId); rotating deletes the old jti,
 *   so a stolen refresh token dies at first legitimate use (or replay).
 * - every issued refresh token is also persisted (sha256 hash) in
 *   blog_refresh_tokens for durable audit + revocation.
 */
@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    @InjectRepository(RefreshTokenEntity)
    private readonly refreshTokensRepository: Repository<RefreshTokenEntity>,
    @Inject(getRepositoryToken(UserEntity))
    private readonly usersRepository: UserRepository,
    private readonly passwordService: PasswordService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,
    @Inject(CACHE_MANAGER) private readonly cache: Cache,
  ) {}

  private get jwtConfig(): JwtConfig {
    const get = (key: keyof JwtConfig): string => {
      const value = this.configService.get<string>(`jwt.${key}`);
      if (!value) throw new Error(`jwt.${key} config missing`);
      return value;
    };
    // StringValue is a compile-time brand over the same strings.
    return {
      accessSecret: get('accessSecret'),
      accessExpires: get('accessExpires') as JwtConfig['accessExpires'],
      refreshSecret: get('refreshSecret'),
      refreshExpires: get('refreshExpires') as JwtConfig['refreshExpires'],
    };
  }

  async validateCredentials(
    email: string,
    password: string,
  ): Promise<UserEntity | null> {
    const user = await this.usersRepository.findByEmail(email);
    if (!user) return null;
    const ok = await this.passwordService.verify(user.passwordHash, password);
    return ok ? user : null;
  }

  async login(
    userId: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    return this.issueTokenPair(userId);
  }

  /** Rotation: verify -> check jti liveness -> revoke old -> issue new pair. */
  async rotate(
    refreshToken: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const payload = await this.verifyRefreshToken(refreshToken);

    const liveUserId = await this.cache.get<string>(
      this.refreshKey(payload.jti),
    );
    if (liveUserId !== payload.sub) {
      this.logger.warn(
        `refresh replay/revocation detected for user ${payload.sub}`,
      );
      throw new UnauthorizedException('Refresh token revoked or rotated');
    }

    await this.revoke(refreshToken, payload);
    return this.issueTokenPair(payload.sub);
  }

  async logout(refreshToken: string): Promise<void> {
    try {
      const payload = await this.verifyRefreshToken(refreshToken);
      await this.revoke(refreshToken, payload);
    } catch {
      // Logout is best-effort: an expired/invalid token is already "out".
    }
  }

  private async verifyRefreshToken(
    refreshToken: string,
  ): Promise<RefreshPayload> {
    let payload: RefreshPayload;
    try {
      payload = await this.jwtService.verifyAsync<RefreshPayload>(
        refreshToken,
        {
          secret: this.jwtConfig.refreshSecret,
        },
      );
    } catch {
      throw new UnauthorizedException('Invalid refresh token');
    }
    if (payload.type !== 'refresh') {
      throw new UnauthorizedException('Not a refresh token');
    }
    return payload;
  }

  private async issueTokenPair(
    userId: string,
  ): Promise<{ accessToken: string; refreshToken: string }> {
    const user = await this.usersRepository.findOneStrict({ id: userId });

    const accessToken = await this.jwtService.signAsync({
      sub: user.id,
      email: user.email,
      roles: user.roles,
      type: 'access',
    } satisfies AccessPayload);

    const jti = globalThis.crypto.randomUUID();
    const refreshToken = await this.jwtService.signAsync(
      { sub: user.id, jti, type: 'refresh' } satisfies RefreshPayload,
      {
        secret: this.jwtConfig.refreshSecret,
        expiresIn: this.jwtConfig.refreshExpires,
      },
    );

    // Fast-path liveness in Redis (TTL mirrors the refresh token).
    await this.cache.set(this.refreshKey(jti), user.id, REFRESH_TTL_MS);
    // Durable audit trail in postgres.
    await this.refreshTokensRepository.insert({
      user: { id: user.id } as RefreshTokenEntity['user'],
      tokenHash: sha256(refreshToken),
      expiresAt: new Date(Date.now() + REFRESH_TTL_MS),
    });

    return { accessToken, refreshToken };
  }

  private async revoke(
    rawRefreshToken: string,
    payload: RefreshPayload,
  ): Promise<void> {
    await this.cache.del(this.refreshKey(payload.jti));
    await this.refreshTokensRepository.update(
      { tokenHash: sha256(rawRefreshToken) },
      { revokedAt: new Date() },
    );
  }

  private refreshKey(jti: string): string {
    return `auth:refresh:${jti}`;
  }
}
