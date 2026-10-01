import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectDataSource } from '@nestjs/typeorm';
import { HealthIndicatorService } from '@nestjs/terminus';
import { Redis } from 'ioredis';
import { DataSource } from 'typeorm';
import { PrismaService } from '@app/database';

/**
 * Custom indicators for Terminus v12's NEW API:
 * `HealthIndicatorService.check(key).attempt(fn).withTimeout(ms)`.
 * (The legacy `HealthIndicator` base class was removed in v12; the
 * deprecated `{ timeout }` option on built-ins is also avoided here.)
 */
@Injectable()
export class TypeormHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    @InjectDataSource() private readonly dataSource: DataSource,
  ) {}

  isHealthy(key = 'typeorm') {
    return this.healthIndicatorService
      .check(key)
      .attempt(async () => {
        await this.dataSource.query('SELECT 1');
        return { database: 'blog (public schema)' };
      })
      .withTimeout(2_000);
  }
}

@Injectable()
export class PrismaHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly prisma: PrismaService,
  ) {}

  isHealthy(key = 'prisma') {
    return this.healthIndicatorService
      .check(key)
      .attempt(async () => {
        await this.prisma.$queryRaw`SELECT 1`;
        return { database: 'shop (shop schema)' };
      })
      .withTimeout(2_000);
  }
}

@Injectable()
export class RedisHealthIndicator {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
    private readonly configService: ConfigService,
  ) {}

  async isHealthy(key = 'redis') {
    return this.healthIndicatorService
      .check(key)
      .attempt(async ({ signal }) => {
        const url =
          this.configService.get<string>('redis.url') ??
          'redis://localhost:6379';
        const client = new Redis(url, {
          lazyConnect: true,
          maxRetriesPerRequest: 1,
          connectTimeout: 2_000,
        });
        try {
          // Honor the terminus abort signal by racing the PING.
          const ping = client.connect().then(() => client.ping());
          return await Promise.race([
            ping.then((pong) => ({ pong })),
            new Promise<never>((_resolve, reject) =>
              signal.addEventListener('abort', () => reject(signal.reason), {
                once: true,
              }),
            ),
          ]);
        } finally {
          client.disconnect();
        }
      })
      .withTimeout(2_000);
  }
}

@Injectable()
export class DemoStateIndicators {
  constructor(
    private readonly healthIndicatorService: HealthIndicatorService,
  ) {}

  /** Shows `degraded` (overall still 200) vs `down` (503). */
  isDegraded(key = 'demo-degraded') {
    return this.healthIndicatorService.check(key).degraded({ reason: 'demo' });
  }

  isDown(key = 'demo-down') {
    return this.healthIndicatorService.check(key).down({ reason: 'demo' });
  }
}
