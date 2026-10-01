import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsEmail,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class CreateUserDto {
  @ApiProperty({ format: 'email' })
  @IsEmail()
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  password!: string;

  @ApiProperty({ maxLength: 120 })
  @IsString()
  @MaxLength(120)
  displayName!: string;

  @ApiPropertyOptional({ enum: ['admin', 'user'], default: 'user' })
  @IsIn(['admin', 'user'])
  @IsOptional()
  role?: 'admin' | 'user';
}
