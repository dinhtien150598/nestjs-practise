import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';

/** Route annotation: @FeatureFlag('orderCreation'). */
export const FeatureFlag = Reflector.createDecorator<string>();

/**
 * Feature-flag gate driven by typed config (`app.config.features`). Toggling
 * a feature off disables its routes without a deploy — metadata + config
 * service working together:
 *
 *   @FeatureFlag('orderCreation')
 *   @UseGuards(FeatureFlagGuard)
 *   @Post()
 *   create(...) {}
 */
@Injectable()
export class FeatureFlagGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly configService: ConfigService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const flagName =
      this.reflector.get(FeatureFlag, context.getHandler()) ??
      this.reflector.get(FeatureFlag, context.getClass());
    if (!flagName) return true;

    const features = this.configService.get('app', { infer: true })?.features;
    const enabled = (
      features as Record<string, boolean | undefined> | undefined
    )?.[flagName];
    if (!enabled) {
      throw new ForbiddenException(`Feature "${flagName}" is disabled`);
    }
    return true;
  }
}
