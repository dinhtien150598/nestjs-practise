import {
  Body,
  Controller,
  Get,
  Param,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import { IsPublic, PageOptionsDto } from '@app/common';
import { CreateOrderDto } from './dto/create-order.dto.js';
import {
  FeatureFlag,
  FeatureFlagGuard,
} from '../auth/guards/feature-flag.guard.js';
import { OrdersService } from './orders.service.js';

@ApiTags('shop')
@Controller({ path: 'shop/orders' })
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @IsPublic()
  @ApiOperation({ summary: 'Paged orders' })
  findPage(@Query() pageOptions: PageOptionsDto) {
    return this.ordersService.findPage(pageOptions);
  }

  @Get(':id')
  @IsPublic()
  @ApiOperation({ summary: 'Order with items + product snapshot' })
  @ApiOkResponse({ description: 'Order detail' })
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Post()
  @FeatureFlag('orderCreation')
  @UseGuards(FeatureFlagGuard)
  @ApiOperation({ summary: 'Create order (feature-flagged + transactional)' })
  @ApiCreatedResponse({ description: 'Created order with items' })
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }
}
