import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitBlog1790789274105 implements MigrationInterface {
  name = 'InitBlog1790789274105';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `CREATE TABLE "blog_tags" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "name" character varying(60) NOT NULL, CONSTRAINT "PK_8880485f371f1892310811845c8" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_eebefefef8fb6e935ba77d0a6a" ON "blog_tags"  ("name") `,
    );
    await queryRunner.query(
      `CREATE TABLE "blog_users" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "email" character varying(255) NOT NULL, "password_hash" character varying(255) NOT NULL, "display_name" character varying(120) NOT NULL, "roles" character varying(20) array NOT NULL DEFAULT '{user}', CONSTRAINT "PK_389753d132695d200d9004b2507" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_24ef6ffc7a30e9ac0c7a007219" ON "blog_users"  ("email") `,
    );
    await queryRunner.query(
      `CREATE TYPE "public"."blog_posts_status_enum" AS ENUM('draft', 'published', 'archived')`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog_posts" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "title" character varying(255) NOT NULL, "slug" character varying(255) NOT NULL, "content" text NOT NULL, "status" "public"."blog_posts_status_enum" NOT NULL DEFAULT 'draft', "published_at" TIMESTAMP WITH TIME ZONE, "author_id" uuid NOT NULL, CONSTRAINT "PK_dd2add25eac93daefc93da9d387" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_5b2818a2c45c3edb9991b1c7a5" ON "blog_posts"  ("slug") `,
    );
    await queryRunner.query(
      `CREATE TABLE "blog_comments" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "body" text NOT NULL, "post_id" uuid NOT NULL, "author_id" uuid NOT NULL, CONSTRAINT "PK_b478aaeecf38441a25739aa9610" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE TABLE "blog_refresh_tokens" ("id" uuid NOT NULL DEFAULT uuid_generate_v4(), "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(), "deleted_at" TIMESTAMP WITH TIME ZONE, "token_hash" character varying(255) NOT NULL, "expires_at" TIMESTAMP WITH TIME ZONE NOT NULL, "revoked_at" TIMESTAMP WITH TIME ZONE, "user_id" uuid NOT NULL, CONSTRAINT "PK_9e49532ead37fb687ac70ff5c76" PRIMARY KEY ("id"))`,
    );
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_61f5ae66258a94b1c353f97700" ON "blog_refresh_tokens"  ("token_hash") `,
    );
    await queryRunner.query(
      `CREATE TABLE "blog_posts_tags" ("blog_posts_id" uuid NOT NULL, "blog_tags_id" uuid NOT NULL, CONSTRAINT "PK_ea387f5b9566d33535c4fec83de" PRIMARY KEY ("blog_posts_id", "blog_tags_id"))`,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_077d5e68fba367e0990af1b514" ON "blog_posts_tags"  ("blog_posts_id") `,
    );
    await queryRunner.query(
      `CREATE INDEX "IDX_6e987ab9df167a5e8efa684195" ON "blog_posts_tags"  ("blog_tags_id") `,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_posts" ADD CONSTRAINT "FK_c3fc4a3a656aad74331acfcf2a9" FOREIGN KEY ("author_id") REFERENCES "blog_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_comments" ADD CONSTRAINT "FK_4e0b8959256b08ceb3d001f616b" FOREIGN KEY ("post_id") REFERENCES "blog_posts"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_comments" ADD CONSTRAINT "FK_3d51fd9f2ec9609df88535e9e67" FOREIGN KEY ("author_id") REFERENCES "blog_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_refresh_tokens" ADD CONSTRAINT "FK_35453d520eb062097a353bbefcd" FOREIGN KEY ("user_id") REFERENCES "blog_users"("id") ON DELETE CASCADE ON UPDATE NO ACTION`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_posts_tags" ADD CONSTRAINT "FK_077d5e68fba367e0990af1b5144" FOREIGN KEY ("blog_posts_id") REFERENCES "blog_posts"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_posts_tags" ADD CONSTRAINT "FK_6e987ab9df167a5e8efa6841955" FOREIGN KEY ("blog_tags_id") REFERENCES "blog_tags"("id") ON DELETE CASCADE ON UPDATE CASCADE`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "blog_posts_tags" DROP CONSTRAINT "FK_6e987ab9df167a5e8efa6841955"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_posts_tags" DROP CONSTRAINT "FK_077d5e68fba367e0990af1b5144"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_refresh_tokens" DROP CONSTRAINT "FK_35453d520eb062097a353bbefcd"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_comments" DROP CONSTRAINT "FK_3d51fd9f2ec9609df88535e9e67"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_comments" DROP CONSTRAINT "FK_4e0b8959256b08ceb3d001f616b"`,
    );
    await queryRunner.query(
      `ALTER TABLE "blog_posts" DROP CONSTRAINT "FK_c3fc4a3a656aad74331acfcf2a9"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_6e987ab9df167a5e8efa684195"`,
    );
    await queryRunner.query(
      `DROP INDEX "public"."IDX_077d5e68fba367e0990af1b514"`,
    );
    await queryRunner.query(`DROP TABLE "blog_posts_tags"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_61f5ae66258a94b1c353f97700"`,
    );
    await queryRunner.query(`DROP TABLE "blog_refresh_tokens"`);
    await queryRunner.query(`DROP TABLE "blog_comments"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_5b2818a2c45c3edb9991b1c7a5"`,
    );
    await queryRunner.query(`DROP TABLE "blog_posts"`);
    await queryRunner.query(`DROP TYPE "public"."blog_posts_status_enum"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_24ef6ffc7a30e9ac0c7a007219"`,
    );
    await queryRunner.query(`DROP TABLE "blog_users"`);
    await queryRunner.query(
      `DROP INDEX "public"."IDX_eebefefef8fb6e935ba77d0a6a"`,
    );
    await queryRunner.query(`DROP TABLE "blog_tags"`);
  }
}
