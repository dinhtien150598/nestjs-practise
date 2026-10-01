import { ApiProperty } from '@nestjs/swagger';

export class PageMetaDto {
  @ApiProperty({ example: 2 })
  page: number;

  @ApiProperty({ example: 20 })
  pageSize: number;

  @ApiProperty({ example: 42 })
  totalItems: number;

  @ApiProperty({ example: 3 })
  totalPages: number;

  @ApiProperty({ example: true })
  hasNextPage: boolean;

  constructor(
    pageOptions: { page: number; pageSize: number },
    totalItems: number,
  ) {
    this.page = pageOptions.page;
    this.pageSize = pageOptions.pageSize;
    this.totalItems = totalItems;
    this.totalPages = Math.ceil(totalItems / pageOptions.pageSize);
    this.hasNextPage = pageOptions.page < this.totalPages;
  }
}
