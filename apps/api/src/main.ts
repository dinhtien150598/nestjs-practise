import { Logger } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { Logger as PinoLogger } from 'nestjs-pino';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { AppModule } from './app.module.js';
import { UPLOAD_DIR } from './modules/media/media.service.js';
import { setupSwagger } from './setup/swagger.js';
import {
  isObserveConfigured,
  ObserveInstrument,
} from './observe/observe.setup.js';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    bufferLogs: true,
    // The observe agent hooks bootstrap + the request lifecycle here. When
    // the credentials are absent the spread adds nothing and the app boots
    // exactly as before (see observe/observe.setup.ts).
    ...(isObserveConfigured() ? { instrument: ObserveInstrument } : {}),
  });

  // pino replaces the default console logger (structured, request-scoped).
  app.useLogger(app.get(PinoLogger));

  // React to SIGTERM/SIGINT: lifecycle hooks (OnApplicationShutdown) run,
  // then open connections drain before the process exits.
  app.enableShutdownHooks();

  // Static serving for uploaded files (NestExpressApplication platform API).
  app.useStaticAssets(UPLOAD_DIR, { prefix: '/uploads/' });

  const config = app.get(ConfigService).get('app', { infer: true });

  // ---- hybrid app: REST + 3 microservice transports --------------------
  const configService = app.get(ConfigService);
  const tcpPort = Number(configService.get('TCP_PORT', 4001));
  const grpcPort = Number(configService.get('GRPC_PORT', 4002));
  const grpcHost = String(configService.get('GRPC_HOST', 'localhost'));
  const nats = configService.get('nats', { infer: true });

  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.TCP,
      options: { host: '0.0.0.0', port: tcpPort },
    },
    { inheritAppConfig: true }, // share global pipes/filters/guards
  );

  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.NATS,
      options: {
        servers: [nats?.url ?? 'nats://localhost:4222'],
        queue: nats?.queue ?? 'api',
      },
    },
    { inheritAppConfig: true },
  );

  // The .proto is copied by the build (nest-cli assets). The copy preserves
  // the source-relative path under the app outDir, so resolve defensively:
  const protoCandidates = [
    join(import.meta.dirname, 'assets/proto/blog.proto'),
    join(import.meta.dirname, 'apps/api/src/assets/proto/blog.proto'),
  ];
  const protoPath =
    protoCandidates.find((p) => existsSync(p)) ?? protoCandidates[0]!;
  app.connectMicroservice<MicroserviceOptions>(
    {
      transport: Transport.GRPC,
      options: {
        package: 'blog',
        protoPath,
        url: `${grpcHost}:${grpcPort}`,
      },
    },
    { inheritAppConfig: true },
  );

  setupSwagger(app);
  if (isObserveConfigured()) {
    new Logger('Bootstrap').log('observe agent enabled — telemetry streaming');
  }
  await app.listen(config?.port ?? 3000);
  await app.startAllMicroservices();
  new Logger('Bootstrap').log(
    `hybrid up: REST :${config?.port}, TCP :${tcpPort}, gRPC :${grpcPort}, NATS ${nats?.url}`,
  );
}

await bootstrap();
