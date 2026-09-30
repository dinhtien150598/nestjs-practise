import { Body, Controller, Get, Param, Post, Query } from '@nestjs/common';
import { ApiCreatedResponse, ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { PageOptionsDto } from '@app/common';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { OrdersService } from './orders.service.js';

@ApiTags('shop')
@Controller({ path: 'shop/orders' })
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Get()
  @ApiOperation({ summary: 'Paged orders' })
  findPage(@Query() pageOptions: PageOptionsDto) {
    return this.ordersService.findPage(pageOptions);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Order with items + product snapshot' })
  @ApiOkResponse({ description: 'Order detail' })
  findOne(@Param('id') id: string) {
    return this.ordersService.findOne(id);
  }

  @Post()
  @ApiOperation({ summary: 'Create order (transactional price snapshot)' })
  @ApiCreatedResponse({ description: 'Created order with items' })
  create(@Body() dto: CreateOrderDto) {
    return this.ordersService.create(dto);
  }
}
