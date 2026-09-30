import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { Logger as PinoLogger } from 'nestjs-pino';
import { AppModule } from './app.module.js';
import { UPLOAD_DIR } from './modules/media/media.service.js';
import { setupSwagger } from './setup/swagger.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
  });

  // pino replaces the default console logger (structured, request-scoped).
  app.useLogger(app.get(PinoLogger));

  // React to SIGTERM/SIGINT: lifecycle hooks (OnApplicationShutdown) run,
  // then open connections drain before the process exits.
  app.enableShutdownHooks();

  // Static serving for uploaded files (NestExpressApplication platform API).
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads/' });

  const config = app.get(ConfigService).get('app', { infer: true });
  setupSwagger(app);
  await app.listen(config?.port ?? 3000);
}

await bootstrap();
