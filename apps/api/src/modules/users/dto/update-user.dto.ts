import { PartialType } from '@nestjs/swagger';
import { CreateUserDto } from './create-user.dto.js';

/** mapped-types: PartialType keeps every validator + @ApiProperty, optional. */
export class UpdateUserDto extends PartialType(CreateUserDto) {}
