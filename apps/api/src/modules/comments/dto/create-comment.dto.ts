import { ApiProperty } from '@nestjs/swagger';
import { IsString, IsUUID, MaxLength, MinLength } from 'class-validator';

export class CreateCommentDto {
  @ApiProperty({ minLength: 2, maxLength: 2000 })
  @IsString()
  @MinLength(2)
  @MaxLength(2000)
  body!: string;

  /** Replaced by `@CurrentUser()` once authentication lands in P5. */
  @ApiProperty({ format: 'uuid' })
  @IsUUID()
  authorId!: string;
}
