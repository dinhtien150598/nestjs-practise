import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsPublic } from '@app/common';
import { HealthCheck, HealthCheckService } from '@nestjs/terminus';
import {
  DemoStateIndicators,
  PrismaHealthIndicator,
  RedisHealthIndicator,
  TypeormHealthIndicator,
} from './health.indicators.js';

@ApiTags('health')
@IsPublic()
@Controller({ path: 'health' })
export class HealthController {
  constructor(
    private readonly health: HealthCheckService,
    private readonly typeorm: TypeormHealthIndicator,
    private readonly prismaIndicator: PrismaHealthIndicator,
    private readonly redis: RedisHealthIndicator,
    private readonly demo: DemoStateIndicators,
  ) {}

  @Get()
  @HealthCheck()
  @ApiOperation({ summary: 'Liveness/readiness of every backing service' })
  @ApiOkResponse({
    description: 'Aggregated health (200 up / 200 degraded / 503 down)',
  })
  check() {
    return this.health.check([
      () => this.typeorm.isHealthy(),
      () => this.prismaIndicator.isHealthy(),
      () => this.redis.isHealthy(),
    ]);
  }

  @Get('demo')
  @HealthCheck()
  @ApiOperation({ summary: 'degraded vs down states (demo)' })
  demoStates() {
    return this.health.check([
      () => this.demo.isDegraded(),
      () => this.demo.isDown(),
    ]);
  }
}
