import type { INestApplication } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types.js';
import { AppModule } from '../src/app.module.js';

/**
 * Auth flow against the real stack (postgres + redis via `pnpm infra:up`).
 * Covers: bad credentials 401, full login -> me -> rotate -> replay-401 ->
 * logout -> replay-401 cycle, and the admin-only RBAC path (403).
 */
describe('Auth (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();
    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  const server = () => app.getHttpServer();

  it('rejects wrong credentials with 401', () =>
    request(server())
      .post('/auth/login')
      .send({ email: 'admin@nest.local', password: 'WrongPassword1!' })
      .expect(401));

  it('login -> me -> rotate -> replay-401 -> logout -> replay-401', async () => {
    const login = await request(server())
      .post('/auth/login')
      .send({ email: 'admin@nest.local', password: 'Password123!' })
      .expect(200);
    const { accessToken, refreshToken } = login.body as {
      accessToken: string;
      refreshToken: string;
    };

    const me = await request(server())
      .get('/auth/me')
      .set('Authorization', `Bearer ${accessToken}`)
      .expect(200);
    expect(me.body).toMatchObject({
      email: 'admin@nest.local',
      roles: expect.any(Array),
    });

    const rotated = await request(server())
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(200);
    expect(rotated.body.refreshToken).not.toEqual(refreshToken);

    // The old token's jti was revoked during rotation.
    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken })
      .expect(401);

    await request(server())
      .post('/auth/logout')
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(204);
    await request(server())
      .post('/auth/refresh')
      .send({ refreshToken: rotated.body.refreshToken })
      .expect(401);
  });

  it('forbids non-admin mutations with 403', async () => {
    const admin = await request(server())
      .post('/auth/login')
      .send({ email: 'admin@nest.local', password: 'Password123!' })
      .expect(200);
    const writer = await request(server())
      .post('/auth/login')
      .send({ email: 'writer@nest.local', password: 'Password123!' })
      .expect(200);

    // The test creates its own victim so repeated runs stay idempotent
    // (deletes are soft — a previously-deleted user can't be found again).
    const victim = await request(server())
      .post('/users')
      .send({
        email: `rbac-${Date.now()}@nest.local`,
        password: 'Password123!',
        displayName: 'RBAC Target',
      })
      .expect(201);
    const target = victim.body.id as string;

    await request(server())
      .delete(`/users/${target}`)
      .set('Authorization', `Bearer ${admin.body.accessToken}`)
      .expect(204);
    await request(server())
      .delete(`/users/${target}`)
      .set('Authorization', `Bearer ${writer.body.accessToken}`)
      .expect(403);
  });
});
