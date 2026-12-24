import { Body, Controller, Get, Param, ParseEnumPipe, ParseIntPipe, ParseUUIDPipe, Patch, Post, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { Public, Roles } from '../../common/auth/decorators';
import { Role } from '../../common/auth/role.enum';
import { OrderStatus } from './order.entity';
import { CreateOrderDto, UpdateOrderStatusDto } from './orders.dto';
import { OrdersService } from './orders.service';

@ApiTags('Заказы')
@Controller('orders')
export class OrdersController {
  constructor(private readonly orders: OrdersService) {}

  /** Заказ с сайта или по QR-коду за столом */
  @Public()
  @Post()
  // гости в зале сидят в одном Wi-Fi, то есть с одного IP, поэтому лимит выше, чем у броней
  @Throttle({ default: { ttl: 60_000, limit: 20 } })
  create(@Body() dto: CreateOrderDto) {
    return this.orders.create(dto);
  }

  /** Статус заказа для гостя */
  @Public()
  @Get('track/:token')
  @Throttle({ default: { ttl: 60_000, limit: 600 } })
  track(@Param('token', ParseUUIDPipe) token: string) {
    return this.orders.track(token);
  }

  @ApiBearerAuth()
  @Roles(Role.Admin, Role.Manager)
  @Get()
  @ApiQuery({ name: 'status', required: false, enum: OrderStatus })
  list(@Query('status', new ParseEnumPipe(OrderStatus, { optional: true })) status?: OrderStatus) {
    return this.orders.list(status);
  }

  @ApiBearerAuth()
  @Roles(Role.Admin, Role.Manager)
  @Get('new-count')
  newCount() {
    return this.orders.newSummary();
  }

  @ApiBearerAuth()
  @Roles(Role.Admin, Role.Manager)
  @Patch(':id/status')
  setStatus(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateOrderStatusDto) {
    return this.orders.setStatus(id, dto.status);
  }
}
