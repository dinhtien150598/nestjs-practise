import {
  BadRequestException,
  Injectable,
  type ArgumentMetadata,
  type PipeTransform,
} from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';

/** Extracts a schema's output type per the Standard Schema spec generics. */
export type StandardSchemaOutput<Schema extends StandardSchemaV1> =
  Schema extends StandardSchemaV1<infer _Input, infer Output> ? Output : never;

/**
 * Validation pipe for ANY Standard Schema library (zod, valibot, arktype…).
 *
 * WHY THIS EXISTS: the Trilon v12 announcement shows route decorators
 * accepting `{ schema }` (Standard Schema bindings), but in @nestjs/common
 * 12.1.x only the RESPONSE serializer ships (`StandardSchemaSerializerInterceptor`
 * + `@SerializeOptions({ schema })`) — the route-binding pipe is not in the
 * published packages yet. This pipe provides the same behavior today through
 * the exact same `~standard.validate` interface, so swapping to the official
 * decorator option later is a one-line change.
 *
 *   @Post()
 *   create(@Body(new StandardSchemaValidationPipe(createGadgetSchema)) dto: CreateGadget) {}
 */
@Injectable()
export class StandardSchemaValidationPipe<
  Schema extends StandardSchemaV1,
> implements PipeTransform {
  constructor(private readonly schema: Schema) {}

  async transform(
    value: unknown,
    _metadata: ArgumentMetadata,
  ): Promise<StandardSchemaOutput<Schema>> {
    if (value === null || value === undefined) {
      return value as StandardSchemaOutput<Schema>;
    }
    const result = await this.schema['~standard'].validate(value);
    if (result.issues && result.issues.length > 0) {
      throw new BadRequestException({
        message: 'Standard Schema validation failed',
        issues: result.issues.map((issue) => ({
          path: issue.path ? [...issue.path].map(String).join('.') : '(root)',
          message: issue.message,
        })),
      });
    }
    return (result as { value: StandardSchemaOutput<Schema> }).value;
  }
}
