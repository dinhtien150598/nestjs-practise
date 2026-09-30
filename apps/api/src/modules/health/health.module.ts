import { Module } from '@nestjs/common';
import { TerminusModule } from '@nestjs/terminus';
import { HealthController } from './health.controller.js';
import {
  DemoStateIndicators,
  PrismaHealthIndicator,
  RedisHealthIndicator,
  TypeormHealthIndicator,
} from './health.indicators.js';

@Module({
  imports: [TerminusModule],
  controllers: [HealthController],
  providers: [
    TypeormHealthIndicator,
    PrismaHealthIndicator,
    RedisHealthIndicator,
    DemoStateIndicators,
  ],
})
export class HealthModule {}
