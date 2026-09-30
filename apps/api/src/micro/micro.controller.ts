import { Controller } from '@nestjs/common';
import { GrpcMethod, MessagePattern, Payload } from '@nestjs/microservices';
import { MESSAGE_PATTERNS } from '@app/contracts';
import type { PageOptionsDto } from '@app/common';
import { PostsService } from '../modules/posts/posts.service.js';
import { ConfigService } from '@nestjs/config';
import { IsPublic } from '@app/common';

interface FindPostRequest {
  slug: string;
}

/**
 * Microservice handlers exposed over THREE transports simultaneously
 * (see `main.ts` — hybrid app):
 * - TCP  @MessagePattern: the simplest Nest transport, great for tests
 * - NATS @MessagePattern: what the gateway BFF calls
 * - gRPC @GrpcMethod: typed contracts via blog.proto
 */
// inheritAppConfig: true pulls the global guards into microservice
// handlers too — these are internal service boundaries, so opt out of JWT.
@IsPublic()
@Controller()
export class MicroController {
  constructor(
    private readonly postsService: PostsService,
    private readonly configService: ConfigService,
  ) {}

  /** TCP + NATS request/response (same pattern name, both servers receive). */
  @MessagePattern(MESSAGE_PATTERNS.BLOG_POST_FIND_BY_ID)
  async findPostById(
    @Payload() payload: { id?: string; slug?: string; page?: PageOptionsDto },
  ) {
    const slug = payload.slug ?? payload.id;
    const post = slug ? await this.postsService.findBySlug(slug) : null;
    if (!post) return { error: 'POST_NOT_FOUND' };
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content,
      author: post.author ? { displayName: post.author.displayName } : null,
    };
  }

  @MessagePattern(MESSAGE_PATTERNS.APP_INFO)
  appInfo() {
    const app = this.configService.get('app', { infer: true });
    return {
      name: app?.name,
      env: app?.env,
      version: app?.version,
    };
  }

  /** gRPC — typed by proto/blog.proto (BlogService.FindPost). */
  @GrpcMethod('BlogService', 'FindPost')
  async grpcFindPost(request: FindPostRequest) {
    const post = await this.postsService.findBySlug(request.slug);
    if (!post) return { id: '' };
    return {
      id: post.id,
      title: post.title,
      slug: post.slug,
      content: post.content,
      status: post.status,
      authorDisplayName: post.author?.displayName ?? '',
      tags: post.tags?.map((tag) => tag.name) ?? [],
    };
  }
}
