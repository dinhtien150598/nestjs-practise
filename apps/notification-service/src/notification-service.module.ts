import { Module } from '@nestjs/common';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { JwtModule } from '@nestjs/jwt';
import { NotificationHandler } from './handlers/notification.handler.js';
import { NotificationsGateway } from './gateways/notifications.gateway.js';
import { NotificationsSseController } from './sse/notifications-sse.controller.js';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    // In-process bus feeding the SSE stream (handlers emit into it)
    EventEmitterModule.forRoot(),
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret:
          config.get<string>('JWT_ACCESS_SECRET') ??
          'dev-access-secret-change-me',
      }),
    }),
  ],
  controllers: [NotificationsSseController, NotificationHandler],
  providers: [NotificationsGateway],
})
export class NotificationServiceModule {}
