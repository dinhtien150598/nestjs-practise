import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { AuthGuard } from '@nestjs/passport';
import { CurrentUser, IsPublic, type AuthenticatedUser } from '@app/common';
import type { UserEntity } from '@app/database';
import { LoginDto, RefreshDto } from './dto/auth.dto.js';
import type { TokenPairDto } from './dto/auth.dto.js';
import { AuthService } from './auth.service.js';

@ApiTags('auth')
@Controller({ path: 'auth' })
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * Passport-local flow: LocalAuthGuard triggers LocalStrategy.validate()
   * (credentials checked there, 401 on failure); the handler only issues
   * tokens for the user Passport attached to the request.
   */
  @Post('login')
  @IsPublic()
  @UseGuards(AuthGuard('local'))
  @HttpCode(HttpStatus.OK)
  @Throttle({ default: { limit: 5, ttl: 60_000 } })
  @ApiOperation({ summary: 'Email + password -> token pair (5 req/min)' })
  @ApiOkResponse({ description: 'Access + refresh tokens' })
  async login(
    @Body() _dto: LoginDto,
    @CurrentUser() user: UserEntity,
  ): Promise<TokenPairDto> {
    if (!user) throw new UnauthorizedException();
    const tokens = await this.authService.login(user.id);
    return { ...tokens, tokenType: 'Bearer' };
  }

  @Post('refresh')
  @IsPublic()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rotate refresh token -> new pair (old jti revoked)',
  })
  async refresh(@Body() dto: RefreshDto): Promise<TokenPairDto> {
    const tokens = await this.authService.rotate(dto.refreshToken);
    return { ...tokens, tokenType: 'Bearer' };
  }

  @Post('logout')
  @IsPublic()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Revoke the presented refresh token' })
  async logout(@Body() dto: RefreshDto): Promise<void> {
    await this.authService.logout(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Echoes the authenticated user (@CurrentUser demo)',
  })
  me(@CurrentUser() user: AuthenticatedUser): AuthenticatedUser {
    return user;
  }
}
