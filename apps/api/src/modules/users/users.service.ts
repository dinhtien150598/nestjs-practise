import { Inject, Injectable } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { hash } from 'argon2';
import { PageDto, type PageOptionsDto } from '@app/common';
import { UserRepository, UserEntity, UserRole } from '@app/database';
import { CreateUserDto } from './dto/create-user.dto.js';
import { UpdateUserDto } from './dto/update-user.dto.js';

/**
 * The service injects the *custom* repository (`UserRepository` extends
 * `BaseRepository`), not the stock `Repository<UserEntity>` — that mapping
 * happens in `UsersModule` via `getRepositoryToken`.
 */
@Injectable()
export class UsersService {
  constructor(
    @Inject(getRepositoryToken(UserEntity))
    private readonly usersRepository: UserRepository,
  ) {}

  findPage(pageOptions: PageOptionsDto): Promise<PageDto<UserEntity>> {
    if (pageOptions.search) {
      return this.usersRepository.search(pageOptions.search, pageOptions);
    }
    return this.usersRepository.findPage(pageOptions, {
      order: { createdAt: 'DESC' },
    });
  }

  findOne(id: string): Promise<UserEntity> {
    return this.usersRepository.findOneStrict({ id });
  }

  findByEmail(email: string): Promise<UserEntity | null> {
    return this.usersRepository.findByEmail(email);
  }

  async create(dto: CreateUserDto): Promise<UserEntity> {
    const user = this.usersRepository.create({
      email: dto.email,
      displayName: dto.displayName,
      passwordHash: await hash(dto.password),
      roles:
        dto.role === 'admin'
          ? [UserRole.ADMIN, UserRole.USER]
          : [UserRole.USER],
    });
    return this.usersRepository.save(user);
  }

  async update(id: string, dto: UpdateUserDto): Promise<UserEntity> {
    const user = await this.usersRepository.findOneStrict({ id });
    if (dto.displayName !== undefined) user.displayName = dto.displayName;
    if (dto.password !== undefined)
      user.passwordHash = await hash(dto.password);
    return this.usersRepository.save(user);
  }

  async softDelete(id: string): Promise<void> {
    await this.usersRepository.softDeleteById(id);
  }
}
