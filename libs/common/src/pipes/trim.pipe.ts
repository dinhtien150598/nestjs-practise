import { Injectable, type PipeTransform } from '@nestjs/common';

/**
 * Custom pipe demo — mutates the incoming string value (pipes may transform
 * the value passed to the handler, not only validate it).
 *
 *   @Post('echo')
 *   echo(@Body('text', TrimPipe) text: string) { ... }
 */
@Injectable()
export class TrimPipe implements PipeTransform {
  transform(value: unknown): unknown {
    return typeof value === 'string' ? value.trim() : value;
  }
}
