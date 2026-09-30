import { Module } from '@nestjs/common';
import { ZodDemoController } from './zod-demo.controller.js';

@Module({
  controllers: [ZodDemoController],
})
export class ZodDemoModule {}
