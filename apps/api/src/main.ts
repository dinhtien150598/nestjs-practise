import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { Logger as PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  // pino replaces the default console logger (structured, request-scoped).
  app.useLogger(app.get(PinoLogger));

  // React to SIGTERM/SIGINT: lifecycle hooks (OnApplicationShutdown) run,
  // then open connections drain before the process exits.
  app.enableShutdownHooks();

  const config = app.get(ConfigService).get('app', { infer: true });
  await app.listen(config?.port ?? 3000);
}

await bootstrap();
