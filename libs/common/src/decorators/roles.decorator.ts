import { Reflector } from '@nestjs/core';

/**
 * Declares the roles allowed on a route — consumed by `RolesGuard`:
 *
 *   @Roles('admin')
 *   @Delete(':id')
 *   remove(...) {}
 *
 * Multiple @Roles on one route accumulate roles across handlers/classes
 * (Reflector.getAllAndOverride semantics inside the guard).
 */
export const Roles = Reflector.createDecorator<string[]>();
