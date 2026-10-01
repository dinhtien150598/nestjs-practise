import {
  Inject,
  Injectable,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaPg } from '@prisma/adapter-pg';
import { PrismaClient } from '../generated/prisma/client.js';

/**
 * Prisma 7 client wrapped as a Nest provider.
 *
 * - Prisma 7 is engine-free: every client MUST get a driver adapter — here
 *   `PrismaPg` (@prisma/adapter-pg) pointed at the shared DATABASE_URL.
 * - `onModuleInit` connects eagerly; `onModuleDestroy` is the explicit
 *   shutdown hook (Prisma 7 no longer installs one for you).
 */
@Injectable()
export class PrismaService
  extends PrismaClient
  implements OnModuleInit, OnModuleDestroy
{
  constructor(
    @Inject(ConfigService)
    config: ConfigService,
  ) {
    const database = config.get('database', { infer: true });
    super({
      adapter: new PrismaPg({ connectionString: database?.url }),
    });
  }

  async onModuleInit(): Promise<void> {
    await this.$connect();
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
