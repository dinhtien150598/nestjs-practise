import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsString, Max, Min } from 'class-validator';

/**
 * Offset pagination request — validated by the global ValidationPipe with
 * `whitelist + transform` (see `apps/api/src/main.ts`).
 *
 * `@ApiProperty` is written explicitly on every DTO: the Swagger CLI plugin
 * (which infers this from TS types) cannot run under the rspack builder.
 */
export class PageOptionsDto {
  @ApiPropertyOptional({ minimum: 1, default: 1 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @IsOptional()
  page: number = 1;

  @ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  @IsOptional()
  pageSize: number = 20;

  /** Optional free-text filter forwarded to repositories as they support it. */
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  search?: string;

  get skip(): number {
    return (this.page - 1) * this.pageSize;
  }
}
