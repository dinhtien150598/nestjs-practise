import { ApiProperty } from '@nestjs/swagger';
import { Expose, Type } from 'class-transformer';

/**
 * Response DTO shaping `UserEntity` through ClassSerializerInterceptor.
 * The entity's `passwordHash` is already `@Exclude()`-d — this DTO makes the
 * public contract explicit for Swagger.
 */
export class UserResponseDto {
  @ApiProperty({ format: 'uuid' })
  @Expose()
  id!: string;

  @ApiProperty()
  @Expose()
  email!: string;

  @ApiProperty()
  @Expose()
  @Type(() => String)
  displayName!: string;

  @ApiProperty({ enum: ['admin', 'user'], isArray: true })
  @Expose()
  roles!: string[];

  @ApiProperty({ format: 'date-time' })
  @Expose()
  createdAt!: Date;
}
