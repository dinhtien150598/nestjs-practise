import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { Job } from 'bullmq';

// Hoisted module mock: EmailProcessor's static `import { createTransport }`
// resolves to this — no redis, no SMTP in unit runs.
const sendMail = vi.fn().mockResolvedValue({});
vi.mock('nodemailer', () => ({
  createTransport: vi.fn(() => ({ sendMail })),
}));

const { EmailProcessor } = await import('./email.processor.js');

describe('EmailProcessor', () => {
  let processor: InstanceType<typeof EmailProcessor>;

  beforeEach(() => {
    sendMail.mockClear();
    processor = new EmailProcessor();
  });

  it('processes an email job and reports delivery', async () => {
    const job = {
      id: '1',
      attemptsMade: 0,
      data: { to: 'reader@nest.local', subject: 'Hi', body: 'Body' },
    } as unknown as Job;

    await expect(processor.process(job)).resolves.toEqual({ delivered: true });
  });

  it('hands the job payload to the SMTP transport', async () => {
    const job = {
      id: '2',
      attemptsMade: 3,
      data: { to: 'a@b.c', subject: 'Subject line', body: 'Body text' },
    } as unknown as Job;

    await processor.process(job);

    expect(sendMail).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'a@b.c',
        subject: 'Subject line',
        text: 'Body text',
      }),
    );
  });
});
