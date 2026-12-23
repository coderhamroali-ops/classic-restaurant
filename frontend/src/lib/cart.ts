"use client";

import { useMemo, useSyncExternalStore } from "react";

// Корзина гостя хранится в браузере и переживает перезагрузку страницы. Цены не хранятся:
// их всегда берём из свежего меню. Заказ после отправки запоминаем, чтобы показать его статус.
const CART = "classic_cart";
const TICKET = "classic_order";
const MAX_QTY = 50;

export type CartItems = Record<number, number>;

const listeners = new Set<() => void>();
const subscribe = (cb: () => void) => {
  listeners.add(cb);
  addEventListener("storage", cb);
  return () => {
    listeners.delete(cb);
    removeEventListener("storage", cb);
  };
};

function write(key: string, value: string | null) {
  if (value === null) localStorage.removeItem(key);
  else localStorage.setItem(key, value);
  listeners.forEach((l) => l());
}

const readCart = (): CartItems => JSON.parse(localStorage.getItem(CART) ?? "{}");

export function addToCart(dishId: number, delta: number) {
  const cart = readCart();
  const qty = Math.min((cart[dishId] ?? 0) + delta, MAX_QTY);
  if (qty > 0) cart[dishId] = qty;
  else delete cart[dishId];
  write(CART, JSON.stringify(cart));
}
export const clearCart = () => write(CART, null);

/** Количество по id блюда. */
export function useCart(): CartItems {
  const raw = useSyncExternalStore(subscribe, () => localStorage.getItem(CART), () => null);
  return useMemo(() => (raw ? JSON.parse(raw) : {}), [raw]);
}

/** Токен последнего заказа гостя. */
export const useOrderToken = () => useSyncExternalStore(subscribe, () => localStorage.getItem(TICKET), () => null);
export const saveOrderToken = (token: string | null) => write(TICKET, token);
