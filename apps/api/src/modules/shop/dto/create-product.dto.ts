import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsInt,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ maxLength: 160 })
  @IsString()
  @MinLength(2)
  @MaxLength(160)
  name!: string;

  @ApiProperty({ description: 'Stock keeping unit, unique' })
  @IsString()
  @MinLength(3)
  @MaxLength(40)
  sku!: string;

  @ApiProperty({ description: 'Price in cents', minimum: 1 })
  @IsInt()
  @Min(1)
  priceCents!: number;

  @ApiPropertyOptional({ minimum: 0, default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  stock?: number;

  @ApiProperty({ format: 'cuid' })
  @IsString()
  categoryId!: string;
}
