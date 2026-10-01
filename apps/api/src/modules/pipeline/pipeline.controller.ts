import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseArrayPipe,
  Post,
  Query,
  Res,
  Session,
  SetMetadata,
  UseInterceptors,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  ErrorInterceptor,
  IsPublic,
  LoggingInterceptor,
  TimeoutInterceptor,
  TransformInterceptor,
  TrimPipe,
} from '@app/common';
import { applyDecorators } from '@nestjs/common';
import type { Response } from 'express';
import { AudienceInterceptor } from './audience.interceptor.js';
import { pipelineSleep } from './pipeline-sleep.js';

/**
 * One controller demonstrating the whole request-pipeline toolbox:
 * metadata via SetMetadata + Reflector (read by AudienceInterceptor),
 * composed decorators (applyDecorators), custom pipes, timeout/error
 * interceptors, cookies and sessions. Middleware wiring lives in AppModule.
 */
const AUDIENCE = SetMetadata('audience', 'pipeline-demo');

/**
 * `applyDecorators` composes several decorators into one — the idiomatic way
 * to ship annotated, intention-revealing route decorators.
 */
const SlowRoute = (ms: number) =>
  applyDecorators(
    ApiOperation({ summary: `Deliberately slow (${ms}ms) — times out at 1s` }),
    UseInterceptors(new TimeoutInterceptor(1_000)),
  );

@ApiTags('pipeline')
@IsPublic() // demo surface stays open without tokens
@Controller({ path: 'pipeline' })
export class PipelineController {
  @Get('metadata')
  @AUDIENCE
  @UseInterceptors(AudienceInterceptor)
  @ApiOperation({ summary: 'SetMetadata + Reflector round-trip' })
  metadata(): { note: string } {
    return { note: 'audience value is attached by AudienceInterceptor' };
  }

  @Get('slow')
  @SlowRoute(1_500)
  async slow(): Promise<{ sleptMs: number }> {
    return { sleptMs: await pipelineSleep(1_500) };
  }

  @Get('error')
  @UseInterceptors(ErrorInterceptor)
  error(): never {
    throw new Error('Interceptor-visible failure');
  }

  @Get('envelope')
  @UseInterceptors(TransformInterceptor, LoggingInterceptor)
  envelope(): { hello: string } {
    return { hello: 'world' };
  }

  @Post('echo')
  @HttpCode(HttpStatus.OK)
  echo(@Body('text', TrimPipe) text: string): { trimmed: string } {
    return { trimmed: text };
  }

  @Get('ids')
  ids(@Query('ids', ParseArrayPipe) ids: string[]): { ids: string[] } {
    return { ids };
  }

  @Get('strict')
  @Throttle({ default: { limit: 2, ttl: 10_000 } })
  @ApiOperation({ summary: 'Per-route throttle override: 2 requests / 10s' })
  strict(): { ok: boolean } {
    return { ok: true };
  }

  @Get('cookie')
  setCookie(@Res({ passthrough: true }) response: Response): { set: boolean } {
    response.cookie('pipeline', 'demo', { httpOnly: true, maxAge: 60_000 });
    return { set: true };
  }

  @Get('session')
  session(@Session() session: Record<string, unknown>): { visits: number } {
    session.visits = ((session.visits as number | undefined) ?? 0) + 1;
    return { visits: session.visits as number };
  }

  @Get(':id')
  byId(@Param('id') id: string): { id: string } {
    return { id };
  }
}
