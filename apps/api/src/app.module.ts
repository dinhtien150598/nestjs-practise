import {
  ClassSerializerInterceptor,
  MiddlewareConsumer,
  Module,
  NestModule,
  RequestMethod,
  ValidationPipe,
} from '@nestjs/common';
import { CacheModule } from '@nestjs/cache-manager';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_GUARD, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { BullModule } from '@nestjs/bullmq';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { AllExceptionsFilter, requestTimerMiddleware } from '@app/common';
import { BlogTypeOrmModule, PrismaModule } from '@app/database';
import { createKeyv } from '@keyv/redis';
import cookieParser from 'cookie-parser';
import { Keyv } from 'keyv';
import { KeyvCacheableMemory } from 'cacheable';
import session from 'express-session';
import { LoggerModule } from 'nestjs-pino';
import {
  appConfig,
  databaseConfig,
  envSchema,
  jwtConfig,
  kafkaConfig,
  natsConfig,
  rabbitmqConfig,
  redisConfig,
} from './config/index.js';
import { observeModule } from './observe/observe.setup.js';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './modules/users/users.module.js';
import { PostsModule } from './modules/posts/posts.module.js';
import { CommentsModule } from './modules/comments/comments.module.js';
import { ShopModule } from './modules/shop/shop.module.js';
import { PipelineModule } from './modules/pipeline/pipeline.module.js';
import { ZodDemoModule } from './modules/zod-demo/zod-demo.module.js';
import { AuthModule } from './modules/auth/auth.module.js';
import { HealthModule } from './modules/health/health.module.js';
import { MediaModule } from './modules/media/media.module.js';
import { HttpDemoModule } from './modules/http-demo/http-demo.module.js';
import { BlogGraphqlModule } from './modules/graphql/graphql.module.js';
import { MicroModule } from './micro/micro.module.js';
import { ClassTimingMiddleware } from './modules/pipeline/class-timing.middleware.js';
import { AppThrottlerGuard } from './setup/app-throttler.guard.js';
import { PipelineController } from './modules/pipeline/pipeline.controller.js';

const ALL_ROUTES = { path: '{*splat}', method: RequestMethod.ALL } as const;

// Evaluated at module load (decorator time): `null` without OBSERVE_APP_KEY +
// OBSERVE_APP_SECRET, so the imports array below is byte-identical to the
// pre-observe app on a clean machine.
const observe = observeModule();

@Module({
  imports: [
    // ---- configuration -------------------------------------------------
    // `load` registers the namespaced `registerAs` factories; `validate`
    // runs the zod (Standard Schema) check against the raw env object and
    // fails the bootstrap fast with a consolidated error report.
    ConfigModule.forRoot({
      isGlobal: true,
      cache: true,
      load: [
        appConfig,
        databaseConfig,
        redisConfig,
        rabbitmqConfig,
        natsConfig,
        kafkaConfig,
        jwtConfig,
      ],
      validate: (raw) => {
        const parsed = envSchema.parse(raw);
        // Spread the flat, validated values back in so `ConfigService.get('X')`
        // keeps working for flat keys while namespaces come from `load`.
        return { ...raw, ...parsed };
      },
    }),

    // ---- logging (nestjs-pino) ------------------------------------------
    LoggerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const app = config.get('app', { infer: true });
        const logLevel = String(config.get('LOG_LEVEL', 'info'));
        return {
          pinoHttp: {
            level: logLevel,
            // Pretty transport only outside production (adds overhead).
            transport:
              app && !app.isProduction
                ? { target: 'pino-pretty', options: { singleLine: true } }
                : undefined,
            redact: {
              paths: [
                'req.headers.authorization',
                'req.headers.cookie',
                'req.body.password',
                'req.body.passwordHash',
              ],
              censor: '[REDACTED]',
            },
            genReqId: (req, res) => {
              const requestId = globalThis.crypto.randomUUID();
              res.setHeader('X-Request-Id', requestId);
              return requestId;
            },
            customProps: () => ({ context: 'HTTP' }),
            autoLogging: {
              ignore: (req) =>
                req.url !== undefined && req.url.includes('/health'),
            },
          },
        };
      },
    }),

    // ---- caching (cache-manager v7 over Keyv) ---------------------------
    // First store is the L1 in-memory LRU; `createKeyv` layers Redis behind
    // it. TTLs are milliseconds; misses return `undefined`.
    CacheModule.registerAsync({
      isGlobal: true,
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redis = config.get('redis', { infer: true });
        return {
          stores: [
            new Keyv({
              store: new KeyvCacheableMemory({ ttl: 60_000, lruSize: 500 }),
            }),
            createKeyv(redis?.url),
          ],
        };
      },
    }),

    // ---- queues (producer side: email jobs consumed by the worker) ------
    BullModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        connection: {
          url: config.get<string>('REDIS_URL') ?? 'redis://localhost:6379',
        },
      }),
    }),

    // ---- rate limiting ---------------------------------------------------
    ThrottlerModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        throttlers: [
          {
            ttl: Number(config.get('THROTTLE_TTL', 60_000)),
            limit: Number(config.get('THROTTLE_LIMIT', 60)),
          },
        ],
      }),
    }),

    // ---- in-process events (bridged from CQRS EventBus; consumed in worker) --
    EventEmitterModule.forRoot({
      // Process events strictly in order per listener; wildcard matching on.
      wildcard: true,
      ignoreErrors: true,
    }),

    // ---- database (blog domain, TypeORM) -------------------------------
    BlogTypeOrmModule,
    // ---- observability agent (only when observe credentials are set) ----
    ...(observe ? [observe] : []),
    // ---- database (shop domain, Prisma 7) — PrismaModule is global ------
    PrismaModule,

    // ---- feature modules -----------------------------------------------
    UsersModule,
    PostsModule,
    CommentsModule,
    ShopModule,
    PipelineModule,
    ZodDemoModule,
    AuthModule,
    HealthModule,
    MediaModule,
    HttpDemoModule,
    BlogGraphqlModule,
    MicroModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // DI-friendly global registrations (vs `app.useGlobalX()` in main.ts —
    // those bypass DI and cannot inject).
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
    // GraphQL-aware throttling (stock guard assumes HTTP context)
    { provide: APP_GUARD, useClass: AppThrottlerGuard },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true, // strip properties missing from the DTO
        transform: true, // plain object -> DTO class instance (@Type works)
      }),
    },
  ],
})
export class AppModule implements NestModule {
  /**
   * Middleware registration — runs before guards in the request lifecycle.
   * Order of `.apply` chains matters within a `forRoutes` group.
   */
  configure(consumer: MiddlewareConsumer): void {
    // cookie-parser must run before anything reads `req.cookies`.
    consumer
      .apply(
        cookieParser(),
        session({
          // Dev demo only — MemoryStore leaks and is single-instance; swap for
          // connect-redis when this pattern graduates beyond a demo.
          secret: 'nestjs-practise-session-demo',
          resave: false,
          saveUninitialized: false,
          cookie: { httpOnly: true },
        }),
      )
      .forRoutes(ALL_ROUTES);

    consumer.apply(requestTimerMiddleware).forRoutes(ALL_ROUTES);
    // Class middleware scoped to one controller's routes.
    consumer.apply(ClassTimingMiddleware).forRoutes(PipelineController);
  }
}
