/**
 * Single source of truth for every microservice message/event pattern.
 *
 * - MESSAGE_PATTERNS: request/response — a client `send()`s and awaits a reply
 *   (`@MessagePattern` on the server side).
 * - EVENTS: fire-and-forget — a client `emit()`s and moves on
 *   (`@EventPattern` on the consumer side).
 *
 * Both sides (producer app + consumer app) import from `@app/contracts`, so a
 * typo breaks the build instead of silently queueing to nowhere.
 */
export const MESSAGE_PATTERNS = {
  /** gateway -> api: fetch a blog post through the BFF */
  BLOG_POST_FIND_BY_ID: 'blog.post.findById',
  /** gateway -> api: summarise app config (demo of proxied config reads) */
  APP_INFO: 'app.info',
  /** api -> notification-service: ask whether the WS gateway is healthy */
  NOTIFICATION_HEALTH: 'notification.health',
} as const;

export const EVENTS = {
  /** api -> notification-service: fan out "a post was created" (email + ws push) */
  POST_CREATED: 'blog.post.created',
  /** api -> notification-service: post became public, notify subscribers */
  POST_PUBLISHED: 'blog.post.published',
  /** worker -> notification-service: scheduled digest is ready */
  DIGEST_READY: 'notification.digest.ready',
  /** any app -> analytics: page view (Kafka demo target, matched by RegExp) */
  ANALYTICS_PAGE_VIEW: 'analytics.page-view',
} as const;

export type MessagePattern =
  (typeof MESSAGE_PATTERNS)[keyof typeof MESSAGE_PATTERNS];
export type EventPattern = (typeof EVENTS)[keyof typeof EVENTS];
