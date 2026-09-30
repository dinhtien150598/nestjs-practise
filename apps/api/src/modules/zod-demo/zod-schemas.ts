import { z } from 'zod';

/**
 * zod 4 implements Standard Schema — the same schemas drive:
 * - request validation (StandardSchemaValidationPipe in this repo, until the
 *   official `@Body({ schema })` binding ships in a future 12.x minor),
 * - response validation (@SerializeOptions + StandardSchemaSerializerInterceptor
 *   — shipped in @nestjs/common 12.1).
 */
export const createGadgetSchema = z.object({
  name: z.string().min(2).max(60),
  quantity: z.coerce.number().int().min(1).max(999),
  tags: z.array(z.string()).max(5).default([]),
});

export const gadgetResponseSchema = z.object({
  id: z.string(),
  name: z.string(),
  quantity: z.number().int(),
  tags: z.array(z.string()),
  /** Serializers pass computed fields through — validated here. */
  summary: z.string(),
});

export type CreateGadgetInput = z.input<typeof createGadgetSchema>;
export type CreateGadget = z.output<typeof createGadgetSchema>;
export type GadgetResponse = z.output<typeof gadgetResponseSchema>;
