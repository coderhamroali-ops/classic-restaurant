import { Type } from 'class-transformer';
import {
  ArrayMaxSize, ArrayMinSize, ArrayUnique, IsArray, IsEnum, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength,
  ValidateIf, ValidateNested,
} from 'class-validator';
import { OrderStatus, OrderType, PaymentMethod } from './order.entity';

export class CreateOrderItemDto {
  @IsInt()
  dishId: number;

  @IsInt() @Min(1) @Max(50)
  qty: number;
}

/** Цен здесь нет намеренно: сервер берёт их из меню, гость не может их подменить. */
export class CreateOrderDto {
  @IsString() @MinLength(2, { message: 'Укажите имя' }) @MaxLength(80)
  name: string;

  @IsString() @Matches(/^\+?[\d\s()-]{7,20}$/, { message: 'Проверьте номер телефона' })
  phone: string;

  @IsEnum(OrderType)
  type: OrderType;

  @ValidateIf((o: CreateOrderDto) => o.type === OrderType.Delivery)
  @IsString() @MinLength(5, { message: 'Укажите адрес доставки' }) @MaxLength(200)
  address?: string;

  @IsEnum(PaymentMethod)
  payment: PaymentMethod;

  @IsOptional() @IsString() @MaxLength(500)
  comment?: string;

  @IsArray() @ArrayMinSize(1, { message: 'Корзина пуста' }) @ArrayMaxSize(50)
  @ArrayUnique((i: CreateOrderItemDto) => i?.dishId)
  @ValidateNested({ each: true }) @Type(() => CreateOrderItemDto)
  items: CreateOrderItemDto[];
}

export class UpdateOrderStatusDto {
  @IsEnum(OrderStatus)
  status: OrderStatus;
}
