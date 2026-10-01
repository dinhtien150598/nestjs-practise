import { Inject, Injectable } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import DataLoader from 'dataloader';
import { In } from 'typeorm';
import type { AuthenticatedUser } from '@app/common';
import { UserEntity, UserRepository } from '@app/database';

export interface DataLoaderRegistry {
  authorLoader: DataLoader<string, AuthenticatedUser | null>;
}

/**
 * Per-request DataLoader wiring (see `graphql.module.ts` context factory).
 * `batchLoad` collapses concurrent `.load(id)` calls into ONE query — the
 * canonical N+1 fix for GraphQL field resolvers.
 */
export function createDataLoaderRegistry(
  usersRepository: UserRepository,
): DataLoaderRegistry {
  return {
    authorLoader: new DataLoader<string, AuthenticatedUser | null>(
      async (ids) => {
        const users = await usersRepository.findBy({ id: In([...ids]) });
        const byId = new Map(users.map((user) => [user.id, user]));
        return ids.map((id) => {
          const user = byId.get(id);
          return user
            ? {
                id: user.id,
                email: user.email,
                roles: user.roles,
                displayName: user.displayName,
              }
            : null;
        });
      },
      { cache: true }, // memoized within the request's registry
    ),
  };
}

@Injectable()
export class DataLoaderRegistryProvider {
  constructor(
    @Inject(getRepositoryToken(UserEntity))
    private readonly usersRepository: UserRepository,
  ) {}

  create(): DataLoaderRegistry {
    return createDataLoaderRegistry(this.usersRepository);
  }
}
