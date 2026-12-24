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
  /** Гость сидит в зале и открыл меню по QR-коду. */
  Table = 'table',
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

  /** Имя и телефон пусты у заказа за столом: официант подойдёт сам. */
  @Column({ default: '' })
  name: string;

  @Column({ default: '' })
  phone: string;

  @Column({ type: 'int', nullable: true })
  tableNo: number | null;

  @Column({ type: 'enum', enum: OrderType })
  type: OrderType;

  /** Пусто, если гость заберёт заказ сам. */
  @Column({ default: '' })
  address: string;

  /** Метка для курьера; null, если гость её не поставил или заберёт заказ сам. */
  @Column({ type: 'jsonb', nullable: true })
  location: GeoPoint | null;

  /** null у заказа за столом: гость платит по общему счёту. */
  @Column({ type: 'enum', enum: PaymentMethod, nullable: true })
  payment: PaymentMethod | null;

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
