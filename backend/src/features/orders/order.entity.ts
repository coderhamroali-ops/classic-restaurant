import { Column, CreateDateColumn, Entity, Generated, PrimaryGeneratedColumn } from 'typeorm';

export enum OrderStatus {
  New = 'new',
  Cooking = 'cooking',
  Delivering = 'delivering',
  Done = 'done',
  Cancelled = 'cancelled',
}

export enum OrderType {
  Delivery = 'delivery',
  Pickup = 'pickup',
}

export enum PaymentMethod {
  Cash = 'cash',
  Transfer = 'transfer',
}

/** Название и цена копируются в заказ: если меню потом изменится, старый заказ останется прежним. */
export interface OrderItem {
  dishId: number;
  name: string;
  price: number;
  qty: number;
}

/** Точка на карте, которую поставил гость. */
export interface GeoPoint {
  lat: number;
  lng: number;
}

@Entity('orders')
export class Order {
  /** Номер заказа, который видят гость и персонал. */
  @PrimaryGeneratedColumn()
  id: number;

  /** Секретная ссылка гостя на статус заказа: по номеру чужой заказ посмотреть нельзя. */
  @Column({ type: 'uuid', unique: true })
  @Generated('uuid')
  trackToken: string;

  @Column()
  name: string;

  @Column()
  phone: string;

  @Column({ type: 'enum', enum: OrderType })
  type: OrderType;

  /** Пусто, если гость заберёт заказ сам. */
  @Column({ default: '' })
  address: string;

  /** Метка для курьера; null, если гость её не поставил или заберёт заказ сам. */
  @Column({ type: 'jsonb', nullable: true })
  location: GeoPoint | null;

  @Column({ type: 'enum', enum: PaymentMethod })
  payment: PaymentMethod;

  @Column({ default: '' })
  comment: string;

  @Column({ type: 'jsonb' })
  items: OrderItem[];

  /** Сумма за блюда в сомах, без доставки. Считает сервер. */
  @Column({ type: 'int' })
  total: number;

  @Column({ type: 'enum', enum: OrderStatus, default: OrderStatus.New })
  status: OrderStatus;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt: Date;
}
