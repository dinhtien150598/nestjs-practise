import { Module } from '@nestjs/common';
import { HttpModule } from '@nestjs/axios';
import { GithubClient } from './github.client.js';
import { HttpDemoController } from './http-demo.controller.js';

@Module({
  imports: [
    HttpModule.register({
      timeout: 5_000,
      maxRedirects: 3,
      headers: { 'User-Agent': 'nestjs-practise' },
    }),
  ],
  controllers: [HttpDemoController],
  providers: [GithubClient],
})
export class HttpDemoModule {}
