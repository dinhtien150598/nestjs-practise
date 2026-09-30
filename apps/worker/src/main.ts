import { NestFactory } from '@nestjs/core';
import { WorkerModule } from './worker.module.js';

/**
 * Standalone context — no HTTP listener. The process stays alive because of
 * the BullMQ workers, scheduler timers and the Kafka producer.
 */
async function bootstrap(): Promise<void> {
  // Default console logger — worker has no pino setup of its own.
  // (bufferLogs without attaching a logger swallows every log line.)
  const app = await NestFactory.createApplicationContext(WorkerModule);
  app.enableShutdownHooks();
}

await bootstrap();
