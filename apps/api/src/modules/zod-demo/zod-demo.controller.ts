import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  SerializeOptions,
  UseInterceptors,
} from '@nestjs/common';
import { StandardSchemaSerializerInterceptor } from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { IsPublic, StandardSchemaValidationPipe } from '@app/common';
import { z } from 'zod';
import {
  createGadgetSchema,
  gadgetResponseSchema,
  type CreateGadget,
  type GadgetResponse,
} from './zod-schemas.js';

/**
 * Standard Schema in Nest 12.1 — what actually ships today:
 *
 * 1. RESPONSE side (official): `@SerializeOptions({ schema })` +
 *    `StandardSchemaSerializerInterceptor` validate/transform outgoing
 *    payloads through `~standard.validate`.
 * 2. REQUEST side: the announced `@Body({ schema })` binding is not part of
 *    12.1.x yet — `StandardSchemaValidationPipe` (from @app/common) fills the
 *    gap with the same interface.
 */
@ApiTags('zod-demo')
@IsPublic()
@Controller({ path: 'zod' })
export class ZodDemoController {
  @Post('gadgets')
  @ApiOperation({
    summary:
      'Request validation via Standard Schema pipe (zod parses + coerces)',
  })
  create(
    @Body(new StandardSchemaValidationPipe(createGadgetSchema))
    gadget: CreateGadget,
  ): CreateGadget {
    return gadget;
  }

  @Post('gadgets/echo')
  @ApiOperation({
    summary: 'Response validation via StandardSchemaSerializerInterceptor',
  })
  @UseInterceptors(StandardSchemaSerializerInterceptor)
  @SerializeOptions({ schema: gadgetResponseSchema })
  async createAndEcho(
    @Body(new StandardSchemaValidationPipe(createGadgetSchema))
    gadget: CreateGadget,
  ): Promise<GadgetResponse> {
    // Wrong shape would 500 here: the interceptor validates what we return.
    return {
      id: crypto.randomUUID(),
      name: gadget.name,
      quantity: gadget.quantity,
      tags: gadget.tags,
      summary: `${gadget.quantity}x ${gadget.name}`,
    };
  }

  @Get('items/:id')
  @ApiOperation({ summary: 'Param validation — uuid enforced inline' })
  getItem(
    @Param('id', new StandardSchemaValidationPipe(z.string().uuid()))
    id: string,
  ): { id: string } {
    return { id };
  }

  @Get('search')
  @ApiOperation({ summary: 'Query validation — coerced paging with defaults' })
  search(
    @Query(
      new StandardSchemaValidationPipe(
        z.object({
          term: z.string().min(2),
          limit: z.coerce.number().int().min(1).max(50).default(10),
        }),
      ),
    )
    query: {
      term: string;
      limit: number;
    },
  ): { term: string; limit: number } {
    return query;
  }
}
