import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { instanceToPlain, plainToInstance } from 'class-transformer';
import {
  CurrentUser,
  IsPublic,
  PageDto,
  PageOptionsDto,
  Roles,
  StandardSchemaValidationPipe,
} from '@app/common';
import { z } from 'zod';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';
import { UserResponseDto } from './dto/user-response.dto.js';
import { UsersService } from './users.service.js';

const searchSchema = z.object({
  search: z.string().min(2).max(60).optional(),
});

@ApiTags('users')
@Controller({ path: 'users' })
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Get()
  @IsPublic()
  @ApiOperation({ summary: 'Paged user list (offset pagination + search)' })
  @ApiOkResponse({ type: UserResponseDto })
  async findPage(
    @Query() pageOptions: PageOptionsDto,
    @Query(new StandardSchemaValidationPipe(searchSchema)) _filters: unknown,
  ): Promise<PageDto<UserResponseDto>> {
    const page = await this.usersService.findPage(pageOptions);
    return new PageDto(
      page.items.map((user) =>
        plainToInstance(UserResponseDto, instanceToPlain(user)),
      ),
      page.meta,
    );
  }

  @Get(':id')
  @IsPublic()
  @ApiOperation({ summary: 'Fetch one user (typed 404 when missing)' })
  @ApiOkResponse({ type: UserResponseDto })
  async findOne(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() currentUser: unknown,
  ): Promise<UserResponseDto> {
    // `@CurrentUser` is undefined until P5 wires authentication — the route
    // keeps working and shows the decorator contract early.
    void currentUser;
    const user = await this.usersService.findOne(id);
    return plainToInstance(UserResponseDto, instanceToPlain(user));
  }

  @Post()
  @IsPublic() // open registration
  @ApiOperation({ summary: 'Create user (argon2 hash via service)' })
  @ApiCreatedResponse({ type: UserResponseDto })
  async create(@Body() dto: CreateUserDto): Promise<UserResponseDto> {
    const user = await this.usersService.create(dto);
    return plainToInstance(UserResponseDto, instanceToPlain(user));
  }

  @Patch(':id')
  @Roles(['admin'])
  @ApiOperation({ summary: 'Update user (admin only)' })
  @ApiOkResponse({ type: UserResponseDto })
  async update(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateUserDto,
  ): Promise<UserResponseDto> {
    const user = await this.usersService.update(id, dto);
    return plainToInstance(UserResponseDto, instanceToPlain(user));
  }

  @Delete(':id')
  @Roles(['admin'])
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete (deleted_at set, row kept)' })
  @ApiNoContentResponse()
  async softDelete(@Param('id', ParseUUIDPipe) id: string): Promise<void> {
    await this.usersService.softDelete(id);
  }
}
