import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { AppController } from './app.controller.js';
import { AppService } from './app.service.js';

describe('AppController', () => {
  let appController: AppController;

  beforeEach(async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AppController],
      providers: [
        AppService,
        // The controller reads namespaced config — stub what it touches
        // instead of booting the whole ConfigModule.
        {
          provide: ConfigService,
          useValue: {
            get: (key: string) =>
              key === 'app'
                ? { name: 'api', env: 'test', version: '0.0.0' }
                : key === 'database'
                  ? { url: 'postgresql://user:pass@db.local:5432/test' }
                  : undefined,
          },
        },
      ],
    }).compile();

    appController = app.get<AppController>(AppController);
  });

  describe('root', () => {
    it('should return "Hello World!"', () => {
      expect(appController.getHello()).toBe('Hello World!');
    });
  });
});
