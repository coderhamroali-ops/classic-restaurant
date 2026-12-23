import { DataSourceOptions } from 'typeorm';
import { Booking } from '../features/bookings/booking.entity';
import { Category } from '../features/menu/category.entity';
import { Dish } from '../features/menu/dish.entity';
import { Order } from '../features/orders/order.entity';
import { User } from '../features/users/user.entity';

export const entities = [User, Category, Dish, Booking, Order];

export function typeOrmOptions(): DataSourceOptions {
  // на хостинге база задаётся одной строкой DATABASE_URL (Neon добавляет её сам), локально — переменными DB_*
  const connection = process.env.DATABASE_URL
    ? { url: process.env.DATABASE_URL }
    : {
        host: process.env.DB_HOST ?? 'localhost',
        port: Number(process.env.DB_PORT ?? 5432),
        username: process.env.DB_USER ?? 'classic',
        password: process.env.DB_PASSWORD ?? 'classic',
        database: process.env.DB_NAME ?? 'classic',
      };
  return {
    type: 'postgres',
    ...connection,
    entities,
    synchronize: process.env.DB_SYNC === 'true',
  };
}
