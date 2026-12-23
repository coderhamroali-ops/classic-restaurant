"use client";

import { useEffect, useRef, useState } from "react";
import { site } from "@/config/site";
import { api, ApiError, formatPrice, type GeoPoint, type MenuCategory, type MenuDish, type OrderTicket, type OrderType, type PaymentMethod } from "@/lib/api";
import { addToCart, clearCart, saveOrderToken, useCart, useOrderToken } from "@/lib/cart";
import { LocationPicker } from "./LocationPicker";

const statusText = (t: OrderTicket) =>
  ({
    new: "Заказ принят, скоро перезвоним",
    cooking: "Готовим ваш заказ",
    delivering: t.type === "delivery" ? "Курьер уже в пути" : "Готово, можно забирать",
    done: "Заказ выполнен. Приятного аппетита!",
    cancelled: "Заказ отменён. Позвоните нам, если это ошибка",
  })[t.status];

const isFinal = (t: OrderTicket | null) => t?.status === "done" || t?.status === "cancelled";

/** Корзина: кнопка внизу экрана и окно с заказом, формой и статусом. */
export function Cart({ categories }: { categories: MenuCategory[] }) {
  const cart = useCart();
  const token = useOrderToken();
  const dialog = useRef<HTMLDialogElement>(null);

  // блюдо могли скрыть в админке — такие строки в заказ не попадают
  const lines = categories.flatMap((c) => c.dishes).flatMap((dish) => (cart[dish.id] ? [{ dish, qty: cart[dish.id] }] : []));
  const count = lines.reduce((n, l) => n + l.qty, 0);
  const total = lines.reduce((sum, l) => sum + l.dish.price * l.qty, 0);

  return (
    <>
      {(count > 0 || token) && (
        <button type="button" className="cart-bar" onClick={() => dialog.current?.showModal()}>
          {count > 0 ? <><span>Ваш заказ · {count}</span><b>{formatPrice(total)}</b></> : <span>Статус заказа</span>}
        </button>
      )}
      <dialog ref={dialog} className="cart" aria-label="Ваш заказ" onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}>
        <div className="cart-body">
          <button type="button" className="cart-close" aria-label="Закрыть" onClick={() => dialog.current?.close()}>×</button>
          {token && <OrderStatusCard key={token} token={token} />}
          {lines.length > 0 ? (
            <>
              <h2 className="h2">Ваш заказ</h2>
              <ul className="cart-lines">
                {lines.map(({ dish, qty }) => (
                  <li key={dish.id}>
                    <span>{dish.name}</span>
                    <QtyStepper dish={dish} qty={qty} />
                    <b>{formatPrice(dish.price * qty)}</b>
                  </li>
                ))}
              </ul>
              <p className="cart-total"><span>Итого за блюда</span><b>{formatPrice(total)}</b></p>
              <OrderForm items={lines.map((l) => ({ dishId: l.dish.id, qty: l.qty }))} />
            </>
          ) : (
            !token && <p className="lead">Корзина пуста. Добавьте блюда из меню.</p>
          )}
        </div>
      </dialog>
    </>
  );
}

export function QtyStepper({ dish, qty }: { dish: MenuDish; qty: number }) {
  return (
    <span className="qty">
      <button type="button" aria-label={`Убрать одну порцию: ${dish.name}`} onClick={() => addToCart(dish.id, -1)}>−</button>
      <span aria-live="polite">{qty}</span>
      <button type="button" aria-label={`Ещё одна порция: ${dish.name}`} onClick={() => addToCart(dish.id, 1)}>+</button>
    </span>
  );
}

function OrderForm({ items }: { items: { dishId: number; qty: number }[] }) {
  const [type, setType] = useState<OrderType>("delivery");
  const [location, setLocation] = useState<GeoPoint | null>(null);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = Object.fromEntries(new FormData(e.currentTarget)) as Record<string, string>;
    if (!f.name.trim() || !f.phone.trim() || (type === "delivery" && !f.address.trim())) {
      setError(type === "delivery" ? "Заполните имя, телефон и адрес." : "Заполните имя и телефон.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const ticket = await api<OrderTicket>("/orders", { method: "POST", body: JSON.stringify({ ...f, items, ...(type === "delivery" && location ? { location } : {}) }) });
      saveOrderToken(ticket.trackToken);
      clearCart();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : `Не удалось отправить. Позвоните нам: ${site.phones[0].show}`);
      setSending(false);
    }
  }

  return (
    <form onSubmit={submit} noValidate>
      <fieldset className="choice">
        <legend>Как получить</legend>
        {([["delivery", "Доставка"], ["pickup", "Заберу сам"]] as const).map(([value, text]) => (
          <label key={value}><input type="radio" name="type" value={value} checked={type === value} onChange={() => setType(value)} /><span>{text}</span></label>
        ))}
      </fieldset>
      <div className="row">
        <label>Ваше имя<input name="name" required maxLength={80} autoComplete="name" /></label>
        <label>Телефон<input name="phone" type="tel" required autoComplete="tel" placeholder="+996" /></label>
      </div>
      {type === "delivery" ? (
        <>
          <label>Адрес<input name="address" required maxLength={200} autoComplete="street-address" placeholder="Улица, дом, квартира, ориентир" /></label>
          <LocationPicker value={location} onChange={setLocation} />
        </>
      ) : (
        <p className="cart-note">Забрать можно здесь: {site.address}</p>
      )}
      <fieldset className="choice">
        <legend>Оплата при получении</legend>
        {(Object.entries(site.order.payments) as [PaymentMethod, string][]).map(([value, text], i) => (
          <label key={value}><input type="radio" name="payment" value={value} defaultChecked={i === 0} /><span>{text}</span></label>
        ))}
      </fieldset>
      <label>Комментарий<textarea name="comment" maxLength={500} placeholder="Например: без лука, к 19:30" /></label>
      <button className="btn fill" type="submit" disabled={sending}>{sending ? "Отправляем…" : "Заказать"}</button>
      <p className="cart-note">{site.order.replyNote}. {type === "delivery" && site.order.deliveryNote}</p>
      <p className="status error" role="alert">{error}</p>
    </form>
  );
}

/** Статус заказа гостя, обновляется раз в 15 секунд, пока заказ не закрыт. */
function OrderStatusCard({ token }: { token: string }) {
  const [ticket, setTicket] = useState<OrderTicket | null>(null);
  const [failed, setFailed] = useState(false);
  const final = isFinal(ticket);

  useEffect(() => {
    if (final) return;
    let alive = true;
    const load = () =>
      api<OrderTicket>(`/orders/track/${token}`, { cache: "no-store" })
        .then((t) => { if (alive) { setTicket(t); setFailed(false); } })
        .catch((e) => {
          if (!alive) return;
          if (e instanceof ApiError && e.status === 404) saveOrderToken(null);
          else setFailed(true);
        });
    load();
    const timer = setInterval(load, 15_000);
    return () => { alive = false; clearInterval(timer); };
  }, [token, final]);

  return (
    <div className="ticket" role="status">
      {ticket ? (
        <>
          <p className="h2">Заказ № {ticket.id}</p>
          <p className="ticket-status">{statusText(ticket)}</p>
          <p className="cart-note">Сумма за блюда: {formatPrice(ticket.total)}</p>
        </>
      ) : (
        <p className="cart-note">{failed ? "Не удалось узнать статус, пробуем ещё раз…" : "Загружаем статус…"}</p>
      )}
      <p className="cart-note">Вопросы по заказу: <a href={`tel:${site.phones[0].tel}`}>{site.phones[0].show}</a></p>
      {final && <button type="button" className="btn ghost" onClick={() => saveOrderToken(null)}>Скрыть</button>}
    </div>
  );
}
