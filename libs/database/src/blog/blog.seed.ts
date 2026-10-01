import 'dotenv/config';
import { hash } from 'argon2';
import { faker } from '@faker-js/faker';
import { DataSource } from 'typeorm';
import { CommentEntity } from './entities/comment.entity.js';
import { PostEntity, PostStatus } from './entities/post.entity.js';
import { TagEntity } from './entities/tag.entity.js';
import { UserEntity, UserRole } from './entities/user.entity.js';
import { SnakeNamingStrategy } from '../naming/snake-naming.strategy.js';

/**
 * Demo data seeder for the blog domain. Run with `pnpm db:seed:blog` (tsx).
 *
 * Idempotent: truncates blog tables, then re-inserts a deterministic set.
 * Passwords are real argon2 hashes — `admin@nest.local` / `Password123!`.
 */

const TAG_NAMES = [
  'nestjs',
  'typescript',
  'database',
  'testing',
  'architecture',
  'dx',
];
const POST_COUNT = 10;
const COMMENTS_PER_POST = 4;

async function seed(): Promise<void> {
  const dataSource = new DataSource({
    type: 'postgres',
    url:
      process.env.DATABASE_URL ??
      'postgresql://nest:nest@localhost:5432/nestpractise',
    entities: [UserEntity, PostEntity, CommentEntity, TagEntity],
    namingStrategy: new SnakeNamingStrategy(),
    logging: ['error'],
  });
  await dataSource.initialize();

  const queryRunner = dataSource.createQueryRunner();
  // Deterministic restart: clear domain tables in FK-safe order. `blog_tags`
  // is in the list too — without it a second run re-inserts the same tag
  // names and dies on the unique index (learned the hard way in CI).
  await queryRunner.query(
    'TRUNCATE TABLE blog_posts_tags, blog_comments, blog_posts, blog_users, blog_tags RESTART IDENTITY CASCADE',
  );
  await queryRunner.release();

  const usersRepository = dataSource.getRepository(UserEntity);
  const postsRepository = dataSource.getRepository(PostEntity);
  const commentsRepository = dataSource.getRepository(CommentEntity);

  const passwordHash = await hash('Password123!');
  const admin = await usersRepository.save(
    usersRepository.create({
      email: 'admin@nest.local',
      displayName: 'Admin',
      passwordHash,
      roles: [UserRole.ADMIN, UserRole.USER],
    }),
  );
  const writers = await usersRepository.save([
    usersRepository.create({
      email: 'writer@nest.local',
      displayName: faker.person.fullName(),
      passwordHash,
      roles: [UserRole.USER],
    }),
    usersRepository.create({
      email: 'reader@nest.local',
      displayName: faker.person.fullName(),
      passwordHash,
      roles: [UserRole.USER],
    }),
  ]);

  const tags = await dataSource
    .getRepository(TagEntity)
    .save(TAG_NAMES.map((name) => ({ name })));

  const authors = [admin, ...writers];
  const usedSlugs = new Set<string>();

  for (let i = 0; i < POST_COUNT; i++) {
    const title = faker.lorem.sentence({ min: 3, max: 6 }).replace(/\.$/, '');
    let slug = title.toLowerCase().replaceAll(/[^a-z0-9]+/g, '-');
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${slug}-${suffix++}`;
    usedSlugs.add(slug);

    const status: PostStatus =
      i % 3 === 0
        ? PostStatus.PUBLISHED
        : i % 3 === 1
          ? PostStatus.DRAFT
          : PostStatus.ARCHIVED;
    const post = await postsRepository.save(
      postsRepository.create({
        title,
        slug,
        content: faker.lorem.paragraphs(3),
        status,
        publishedAt:
          status === PostStatus.PUBLISHED
            ? faker.date.recent({ days: 30 })
            : null,
        author: authors[i % authors.length]!,
        tags: faker.helpers.arrayElements(tags, { min: 1, max: 3 }),
      }),
    );

    const commentBodies = Array.from({ length: COMMENTS_PER_POST }, () =>
      faker.lorem.sentences({ min: 1, max: 2 }),
    );
    await commentsRepository.save(
      commentBodies.map((body) =>
        commentsRepository.create({
          body,
          post,
          author: faker.helpers.arrayElement(authors),
        }),
      ),
    );
  }

  const userCount = await usersRepository.count();
  const postCount = await postsRepository.count();
  const commentCount = await commentsRepository.count();
  console.log(
    `Seeded blog domain: ${userCount} users, ${postCount} posts, ${commentCount} comments`,
  );
  console.log('Login with: admin@nest.local / Password123!');
  await dataSource.destroy();
}

await seed();
