import { of } from 'rxjs';
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('GatewayController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    // Stub the NATS client — this e2e asserts the HTTP surface, not the broker.
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    })
      .overrideProvider('API_NATS')
      .useValue({ send: () => of({ stubbed: true }) })
      .compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  it('/bff/health (GET)', () =>
    request(app.getHttpServer())
      .get('/bff/health')
      .expect(200)
      .expect({ status: 'gateway up' }));

  afterEach(async () => {
    await app.close();
  });
});
