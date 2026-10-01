import { Injectable, Logger, type OnApplicationShutdown } from '@nestjs/common';
import { WorkerHost, OnWorkerEvent, Processor } from '@nestjs/bullmq';
import { createTransport } from 'nodemailer';
import type { Job } from 'bullmq';

export interface EmailJob {
  to: string;
  subject: string;
  body: string;
}

/**
 * Email worker. Delivery goes to Mailpit (dev SMTP sink — web UI on :8025),
 * which accepts anything: a real deployment swaps the transport, not the job.
 *
 * Lifecycle demonstrated:
 * - `process` runs each job (retries configured by the producer's opts),
 * - `@OnWorkerEvent` taps completed/failed/drain,
 * - `onApplicationShutdown` closes the worker so vitest/dockers exit cleanly.
 */
@Processor('email', { concurrency: 2 })
@Injectable()
export class EmailProcessor
  extends WorkerHost
  implements OnApplicationShutdown
{
  private readonly logger = new Logger(EmailProcessor.name);

  async process(job: Job<EmailJob>): Promise<{ delivered: boolean }> {
    this.logger.log(
      `processing email job ${job.id} (attempt ${job.attemptsMade + 1}) -> ${job.data.to}`,
    );

    const transporter = createTransport({
      host: 'localhost',
      port: 1025, // mailpit
      secure: false,
    });
    await transporter.sendMail({
      from: '"NestJsPractise" <no-reply@nest.local>',
      to: job.data.to,
      subject: job.data.subject,
      text: job.data.body,
    });

    return { delivered: true };
  }

  @OnWorkerEvent('completed')
  onCompleted(job: Job<EmailJob>): void {
    this.logger.log(`email job ${job.id} completed`);
  }

  @OnWorkerEvent('failed')
  onFailed(job: Job<EmailJob> | undefined, error: Error): void {
    this.logger.error(`email job ${job?.id} failed: ${error.message}`);
  }

  onApplicationShutdown(): void {
    void this.worker?.close();
  }
}
