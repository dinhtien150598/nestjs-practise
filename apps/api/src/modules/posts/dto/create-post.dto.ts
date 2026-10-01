import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsIn,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreatePostDto {
  @ApiProperty({ minLength: 4, maxLength: 255 })
  @IsString()
  @MinLength(4)
  @MaxLength(255)
  title!: string;

  @ApiPropertyOptional({ description: 'Derived from title when omitted' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiProperty()
  @IsString()
  @MinLength(10)
  content!: string;

  @ApiPropertyOptional({
    enum: ['draft', 'published', 'archived'],
    default: 'draft',
  })
  @IsIn(['draft', 'published', 'archived'])
  @IsOptional()
  status?: 'draft' | 'published' | 'archived';

  /**
   * Injected from the JWT (@CurrentUser) by the controller — clients never
   * send it. Kept optional here so the service stays DTO-agnostic.
   */
  @ApiPropertyOptional({ format: 'uuid', readOnly: true })
  @IsUUID()
  @IsOptional()
  authorId?: string;

  @ApiPropertyOptional({
    type: [String],
    description: 'Tags created on the fly',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tagNames?: string[];
}
