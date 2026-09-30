import { Module } from '@nestjs/common';
import { AudienceInterceptor } from './audience.interceptor.js';
import { ClassTimingMiddleware } from './class-timing.middleware.js';
import { PipelineController } from './pipeline.controller.js';

@Module({
  controllers: [PipelineController],
  providers: [AudienceInterceptor, ClassTimingMiddleware],
})
export class PipelineModule {}
