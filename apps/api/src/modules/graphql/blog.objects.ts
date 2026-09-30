import { Field, ID, ObjectType } from '@nestjs/graphql';

/**
 * Code-first GraphQL types (kept separate from the persistence entities —
 * the API contract should not leak the DB schema). Swagger never sees these;
 * REST and GraphQL shape their own contracts from the same domain.
 */
@ObjectType('Author')
export class AuthorObject {
  @Field(() => ID)
  id!: string;

  @Field()
  email!: string;

  @Field()
  displayName!: string;
}

@ObjectType('Tag')
export class TagObject {
  @Field(() => ID)
  id!: string;

  @Field()
  name!: string;
}

@ObjectType('Post')
export class PostObject {
  @Field(() => ID)
  id!: string;

  @Field()
  title!: string;

  @Field()
  slug!: string;

  @Field()
  content!: string;

  @Field()
  status!: string;

  @Field(() => Date, { nullable: true })
  publishedAt!: Date | null;

  @Field(() => AuthorObject, { nullable: true })
  author!: AuthorObject | null;

  @Field(() => [TagObject])
  tags!: TagObject[];

  @Field(() => [CommentObject])
  comments!: CommentObject[];
}

@ObjectType('Comment')
export class CommentObject {
  @Field(() => ID)
  id!: string;

  @Field()
  body!: string;

  @Field(() => AuthorObject)
  author!: AuthorObject;

  @Field(() => ID)
  postId!: string;
}

/** A post was just published — subscription payload. */
@ObjectType('PostCreatedEvent')
export class PostCreatedEventObject {
  @Field(() => ID)
  postId!: string;

  @Field()
  title!: string;

  @Field()
  slug!: string;
}
