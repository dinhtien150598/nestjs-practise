import { ApiProperty } from '@nestjs/swagger';
import type { PageMetaDto } from './page-meta.dto.js';

/**
 * Generic paged response envelope for list endpoints. The `data` items stay
 * untyped at the DTO layer (`[object]` for Swagger) — controllers enrich the
 * schema via `@ApiPaginated(...)`-style composition if needed.
 */
export class PageDto<T> {
  @ApiProperty({ type: 'array', items: { type: 'object' } })
  readonly items: T[];

  @ApiProperty({ type: () => Object })
  readonly meta: PageMetaDto;

  constructor(items: T[], meta: PageMetaDto) {
    this.items = items;
    this.meta = meta;
  }
}
