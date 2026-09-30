import {
  BadRequestException,
  Controller,
  Get,
  UseInterceptors,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import {
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { IsPublic, LoggingInterceptor, TransformInterceptor } from '@app/common';
import { AppService } from './app.service.js';

/**
 * Root controller — also the living demo of three pipeline pieces:
 * - route-level interceptors (`/app-info`): Transform + Logging,
 * - exception filters (`/boom`, `/crash`): AllExceptionsFilter normalises
 *   both HttpExceptions (with Nest 12 `errorCode`) and unknown throws.
 */
@ApiTags('app')
@IsPublic() // whole controller is public infrastructure
@Controller()
export class AppController {
  constructor(
    private readonly appService: AppService,
    private readonly configService: ConfigService,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Hello world heartbeat' })
  getHello(): string {
    return this.appService.getHello();
  }

  @Get('app-info')
  @ApiOperation({ summary: 'Typed config summary' })
  @ApiOkResponse({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'object',
          properties: {
            name: { type: 'string' },
            env: { type: 'string' },
            version: { type: 'string' },
            databaseHost: { type: 'string' },
          },
        },
      },
    },
  })
  // Interceptors registered per-route (not globally) — GraphQL/WS surfaces
  // keep their own response shapes.
  @UseInterceptors(TransformInterceptor, LoggingInterceptor)
  getAppInfo() {
    const app = this.configService.get('app', { infer: true });
    const db = this.configService.get('database', { infer: true });
    return {
      name: app?.name,
      env: app?.env,
      version: app?.version,
      databaseHost: new URL(db.url).host,
    };
  }

  @Get('boom')
  @ApiOperation({ summary: 'HttpException + errorCode (Nest 12) demo' })
  boom(): never {
    throw new BadRequestException('This is a deliberate failure', {
      errorCode: 'DEMO_DELIBERATE',
    });
  }

  @Get('crash')
  @ApiOperation({ summary: 'Unhandled exception -> 500 with errorId' })
  crash(): never {
    throw new Error('Unhandled crash demo');
  }
}
