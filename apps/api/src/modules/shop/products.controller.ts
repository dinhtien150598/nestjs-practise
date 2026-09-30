import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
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
import { IsPublic, PageOptionsDto } from '@app/common';
import type { Product } from '@app/database';
import { CreateProductDto } from './dto/create-product.dto.js';
import { ProductsService } from './products.service.js';

@ApiTags('shop')
@Controller({ path: 'shop/products' })
export class ProductsController {
  constructor(private readonly productsService: ProductsService) {}

  @Get()
  @IsPublic()
  @ApiOperation({ summary: 'Paged products (categoryId filter, search)' })
  @ApiOkResponse({ description: 'Products with category' })
  findPage(
    @Query() pageOptions: PageOptionsDto,
    @Query('categoryId') categoryId?: string,
  ) {
    return this.productsService.findPage(pageOptions, { categoryId });
  }

  @Get(':sku')
  @IsPublic()
  @ApiOperation({ summary: 'Product by SKU with category' })
  findBySku(@Param('sku') sku: string): Promise<Product> {
    return this.productsService.findBySku(sku);
  }

  @Post()
  @ApiOperation({ summary: 'Create product' })
  @ApiCreatedResponse({ description: 'Created product' })
  create(@Body() dto: CreateProductDto): Promise<Product> {
    return this.productsService.create(dto);
  }

  @Delete(':sku')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Soft delete (deleted_at set)' })
  @ApiNoContentResponse()
  async softDelete(@Param('sku') sku: string): Promise<void> {
    const product = await this.productsService.findBySku(sku);
    await this.productsService.softDelete(product.id);
  }
}
