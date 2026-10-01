import { Injectable, Logger } from '@nestjs/common';
import { OnEvent } from '@nestjs/event-emitter';

/**
 * event-emitter listener demo (`@OnEvent`): locally broadcast events, plain
 * functions as handlers, optional wildcards (`worker.*` with the wildcard
 * option on the module).
 */
@Injectable()
export class TickListener {
  private readonly logger = new Logger(TickListener.name);

  @OnEvent('worker.tick')
  onTick(payload: { ticks: number; at: string }): void {
    this.logger.log(`tick #${payload.ticks} at ${payload.at}`);
  }

  @OnEvent('**')
  onAny(event: unknown): void {
    this.logger.debug(
      `event seen by wildcard listener: ${JSON.stringify(event)?.slice(0, 80)}`,
    );
  }
}
