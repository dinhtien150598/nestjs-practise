import { Module } from '@nestjs/common';
import { getRepositoryToken, TypeOrmModule } from '@nestjs/typeorm';
import { UserEntity, UserRepository } from '@app/database';
import { UsersController } from './users.controller.js';
import { UsersService } from './users.service.js';

@Module({
  imports: [TypeOrmModule.forFeature([UserEntity])],
  controllers: [UsersController],
  providers: [
    UsersService,
    {
      // Replace the stock Repository<UserEntity> with the subclass — this is
      // how custom repositories extending BaseRepository plug into Nest DI.
      provide: getRepositoryToken(UserEntity),
      useClass: UserRepository,
    },
  ],
  exports: [
    UsersService,
    // Re-export so importing modules (auth) can inject the custom repository.
    { provide: getRepositoryToken(UserEntity), useClass: UserRepository },
  ],
})
export class UsersModule {}
