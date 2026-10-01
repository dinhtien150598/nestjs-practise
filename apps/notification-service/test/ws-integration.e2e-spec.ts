import type { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { io, type Socket } from 'socket.io-client';
import { NotificationServiceModule } from '../src/notification-service.module.js';
import { NotificationsGateway } from '../src/gateways/notifications.gateway.js';

/**
 * WS integration: boots the real module, opens a socket.io-client against the
 * test server, and asserts that `gateway.broadcast` (the exact call the RMQ
 * `@EventPattern` handler makes) reaches connected sockets. Requires redis
 * (adapter) — `pnpm infra:up`.
 */
describe('NotificationsGateway (integration)', () => {
  let app: INestApplication;
  let client: Socket;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [NotificationServiceModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.listen(0); // random free port
  });

  afterAll(async () => {
    client?.disconnect();
    await app.close();
  });

  it('delivers postCreated broadcasts to connected sockets', async () => {
    const { port } = app.getHttpServer().address() as { port: number };
    client = io(`http://127.0.0.1:${port}/notifications`, {
      transports: ['websocket'],
    });

    const received = new Promise<Record<string, unknown>>((resolve) => {
      client.on('postCreated', resolve);
    });
    await new Promise<void>((resolve, reject) => {
      client.once('connect', () => resolve());
      client.once('connect_error', (error: Error) => reject(error));
    });

    // Same invocation the RabbitMQ @EventPattern handler performs.
    const gateway = app.get(NotificationsGateway);
    gateway.broadcast('postCreated', {
      postId: 'spec',
      slug: 'ws-integration',
    });

    const payload = await Promise.race([
      received,
      new Promise<never>((_resolve, reject) =>
        setTimeout(() => reject(new Error('no broadcast within 5s')), 5_000),
      ),
    ]);
    expect(payload).toMatchObject({ slug: 'ws-integration' });
  });
});
