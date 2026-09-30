import { z } from 'zod';

/**
 * Zod schemas for every cross-service payload.
 *
 * zod 4 implements Standard Schema, so these same schemas:
 * - validate microservice payloads (parse in handlers),
 * - validate route inputs via Nest 12 Standard Schema bindings
 *   (`@Body({ schema })`),
 * - produce the shared TS types via `z.infer` (see `types.ts`).
 */

export const postCreatedPayloadSchema = z.object({
  postId: z.uuid(),
  authorId: z.uuid(),
  title: z.string().min(1).max(255),
  slug: z.string().min(1).max(255),
});

export const postPublishedPayloadSchema = postCreatedPayloadSchema.extend({
  publishedAt: z.coerce.date(),
});

export const digestReadyPayloadSchema = z.object({
  recipientEmail: z.email(),
  postCount: z.number().int().nonnegative(),
});

export const pageViewPayloadSchema = z.object({
  page: z.string().min(1),
  userId: z.uuid().optional(),
  occurredAt: z.coerce.date().default(() => new Date()),
});

export const blogPostFindByIdRequestSchema = z.object({
  id: z.uuid(),
});

export const appInfoResponseSchema = z.object({
  app: z.string(),
  env: z.string(),
  version: z.string(),
  uptimeSeconds: z.number(),
});
