import { ClassSerializerInterceptor, Module, ValidationPipe } from '@nestjs/common';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { APP_FILTER, APP_INTERCEPTOR, APP_PIPE } from '@nestjs/core';
import { AllExceptionsFilter } from '@app/common';
import { BlogTypeOrmModule, PrismaModule } from '@app/database';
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
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';
import { UsersModule } from './modules/users/users.module.js';
import { PostsModule } from './modules/posts/posts.module.js';
import { CommentsModule } from './modules/comments/comments.module.js';
import { ShopModule } from './modules/shop/shop.module.js';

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
              ignore: (req) => req.url !== undefined && req.url.includes('/health'),
            },
          },
        };
      },
    }),
    // ---- database (blog domain, TypeORM) -------------------------------
    BlogTypeOrmModule,
    // ---- database (shop domain, Prisma 7) — PrismaModule is global ------
    PrismaModule,

    // ---- feature modules -----------------------------------------------
    UsersModule,
    PostsModule,
    CommentsModule,
    ShopModule,
  ],
  controllers: [AppController],
  providers: [
    AppService,
    // DI-friendly global registrations (vs `app.useGlobalX()` in main.ts —
    // those bypass DI and cannot inject).
    { provide: APP_FILTER, useClass: AllExceptionsFilter },
    { provide: APP_INTERCEPTOR, useClass: ClassSerializerInterceptor },
    {
      provide: APP_PIPE,
      useValue: new ValidationPipe({
        whitelist: true, // strip properties missing from the DTO
        transform: true, // plain object -> DTO class instance (@Type works)
      }),
    },
  ],
})
export class AppModule {}
