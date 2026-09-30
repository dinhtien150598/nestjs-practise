import { Reflector } from '@nestjs/core';

/**
 * `Reflector.createDecorator()` — the modern way to build metadata decorators
 * (Nest 12's `decorator` schematic generates this form).
 *
 * The global JwtAuthGuard (P5) reads this to whitelist routes:
 *
 *   @IsPublic()
 *   @Post('login')
 *   login(...) { ... }
 *
 * Compared to `@SetMetadata('isPublic', true)` + a string key, the decorator
 * object itself is the type-safe key — no typos, no string constants.
 */
export const IsPublic = Reflector.createDecorator<boolean>();
