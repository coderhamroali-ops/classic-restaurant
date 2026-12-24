import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { In, Repository } from 'typeorm';
import { Dish } from '../menu/dish.entity';
import { Order, OrderStatus, OrderType } from './order.entity';
import { CreateOrderDto } from './orders.dto';

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order) private readonly orders: Repository<Order>,
    @InjectRepository(Dish) private readonly dishes: Repository<Dish>,
  ) {}

  async create(dto: CreateOrderDto) {
    const found = await this.dishes.findBy({ id: In(dto.items.map((i) => i.dishId)), isAvailable: true });
    const byId = new Map(found.map((d) => [d.id, d]));
    const items = dto.items.map(({ dishId, qty }) => {
      const dish = byId.get(dishId);
      if (!dish) throw new BadRequestException('Одно из блюд закончилось. Обновите страницу и проверьте корзину.');
      return { dishId, name: dish.name, price: dish.price, qty };
    });

    const atTable = dto.type === OrderType.Table;
    const order = await this.orders.save(
      this.orders.create({
        ...dto,
        name: atTable ? '' : dto.name,
        phone: atTable ? '' : dto.phone,
        payment: atTable ? null : dto.payment,
        tableNo: atTable ? dto.tableNo : null,
        address: dto.type === OrderType.Delivery ? dto.address : '',
        location: dto.type === OrderType.Delivery ? (dto.location ?? null) : null,
        items,
        total: items.reduce((sum, i) => sum + i.price * i.qty, 0),
        status: OrderStatus.New,
      }),
    );
    return this.forGuest(order);
  }

  /** Статус для гостя: без телефона и адреса. */
  async track(trackToken: string) {
    const order = await this.orders.findOneBy({ trackToken });
    if (!order) throw new NotFoundException('Заказ не найден');
    return this.forGuest(order);
  }

  /** Новые сверху; можно отфильтровать по статусу. */
  list(status?: OrderStatus) {
    return this.orders.find({ where: status ? { status } : {}, order: { id: 'DESC' }, take: 200 });
  }

  async setStatus(id: number, status: OrderStatus) {
    const order = await this.orders.findOneBy({ id });
    if (!order) throw new NotFoundException('Заказ не найден');
    order.status = status;
    return this.orders.save(order);
  }

  /** Число новых заказов и номер последнего: по нему админка понимает, что пора подать звук. */
  async newSummary() {
    const [latest, count] = await this.orders.findAndCount({
      where: { status: OrderStatus.New },
      order: { id: 'DESC' },
      take: 1,
    });
    return { count, lastId: latest[0]?.id ?? 0 };
  }

  private forGuest({ id, trackToken, type, tableNo, status, total }: Order) {
    return { id, trackToken, type, tableNo, status, total };
  }
}
