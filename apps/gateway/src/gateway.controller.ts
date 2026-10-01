import {
  Controller,
  Get,
  Inject,
  Logger,
  NotFoundException,
  Param,
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { of } from 'rxjs';
import { timeout as rxTimeout, catchError } from 'rxjs/operators';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { MESSAGE_PATTERNS } from '@app/contracts';

/**
 * Backend-for-Frontend over NATS request/response. The browser talks to ONE
 * surface; the gateway fans out to the services that actually own the data
 * (`send()` = request/response; `emit()` would be fire-and-forget).
 *
 * Every proxy call carries an explicit rxjs timeout — a hanging downstream
 * surfaces as a 504-style error, not a hung request.
 */
@ApiTags('bff')
@Controller()
export class GatewayController {
  private readonly logger = new Logger(GatewayController.name);

  constructor(@Inject('API_NATS') private readonly api: ClientProxy) {}

  @Get('bff/app-info')
  @ApiOperation({ summary: 'Proxied app info (NATS -> api APP_INFO pattern)' })
  appInfo() {
    return firstValueFrom(
      this.api.send(MESSAGE_PATTERNS.APP_INFO, {}).pipe(
        rxTimeout(3_000),
        catchError(() => of({ error: 'API_UNAVAILABLE' })),
      ),
    );
  }

  @Get('bff/posts/:slug')
  @ApiOperation({
    summary: 'Proxied post lookup (NATS -> api BLOG_POST_FIND_BY_ID)',
  })
  async post(@Param('slug') slug: string) {
    const result = (await firstValueFrom(
      this.api.send(MESSAGE_PATTERNS.BLOG_POST_FIND_BY_ID, { slug }).pipe(
        rxTimeout(3_000),
        catchError((error: unknown) => {
          this.logger.error(
            `BFF post call failed: ${error instanceof Error ? error.message : String(error)}`,
          );
          return of({ error: 'API_UNAVAILABLE' });
        }),
      ),
    )) as Record<string, unknown>;

    if (result['error']) {
      throw new NotFoundException(`Post "${slug}" unreachable`, {
        errorCode:
          typeof result['error'] === 'string'
            ? result['error']
            : 'API_UNAVAILABLE',
      } as never);
    }
    return result;
  }

  @Get('bff/health')
  @ApiOperation({ summary: 'Liveness of the gateway itself' })
  health(): { status: string } {
    return { status: 'gateway up' };
  }
}
