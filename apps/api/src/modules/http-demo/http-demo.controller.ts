import { Controller, Get, Param } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsPublic } from '@app/common';
import { GithubClient } from './github.client.js';

@ApiTags('http-demo')
@IsPublic()
@Controller({ path: 'http-demo' })
export class HttpDemoController {
  constructor(private readonly github: GithubClient) {}

  @Get('repo/:owner/:name')
  @ApiOperation({
    summary: 'Outbound HTTP via @nestjs/axios (timeout + error mapping)',
  })
  repo(@Param('owner') owner: string, @Param('name') name: string) {
    return this.github.getRepo(`${owner}/${name}`);
  }
}
