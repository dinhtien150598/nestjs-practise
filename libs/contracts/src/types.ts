import type { z } from 'zod';
import type {
  appInfoResponseSchema,
  blogPostFindByIdRequestSchema,
  digestReadyPayloadSchema,
  pageViewPayloadSchema,
  postCreatedPayloadSchema,
  postPublishedPayloadSchema,
} from './schemas.js';

export type PostCreatedPayload = z.infer<typeof postCreatedPayloadSchema>;
export type PostPublishedPayload = z.infer<typeof postPublishedPayloadSchema>;
export type DigestReadyPayload = z.infer<typeof digestReadyPayloadSchema>;
export type PageViewPayload = z.infer<typeof pageViewPayloadSchema>;
export type BlogPostFindByIdRequest = z.infer<
  typeof blogPostFindByIdRequestSchema
>;
export type AppInfoResponse = z.infer<typeof appInfoResponseSchema>;
