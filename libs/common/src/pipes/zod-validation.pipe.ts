import { BadRequestException, Injectable, PipeTransform } from '@nestjs/common';
import type { ZodType } from 'zod';

/**
 * Custom pipe validating a route value against a zod schema.
 *
 * NOTE — Nest 12 ships a first-class Standard Schema path:
 * `@Body({ schema: myZodSchema })` (see `apps/api/src/modules/zod-demo`).
 * This pipe remains as the "write your own pipe" learning example and for
 * places where decorator-level schemas are not available.
 */
@Injectable()
export class ZodValidationPipe<T extends ZodType> implements PipeTransform {
  constructor(private readonly schema: T) {}

  transform(value: unknown): T['_output'] {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException({
        message: 'Validation failed',
        errors: result.error.issues.map((issue) => ({
          path: issue.path.join('.'),
          code: issue.code,
          message: issue.message,
        })),
      });
    }
    return result.data;
  }
}
