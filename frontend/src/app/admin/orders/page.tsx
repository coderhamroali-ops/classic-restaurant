"use client";

import { useState } from "react";
import { Badge, Button, Card, ErrorText, PageTitle } from "@/components/admin/ui";
import { site } from "@/config/site";
import { api, formatPrice, type Order, type OrderStatus } from "@/lib/api";
import { useAdminData, useAuth } from "@/lib/auth";

const filters: { value: OrderStatus | ""; label: string }[] = [
  { value: "new", label: "Новые" },
  { value: "cooking", label: "Готовятся" },
  { value: "delivering", label: "В пути / готовы" },
  { value: "done", label: "Выполненные" },
  { value: "cancelled", label: "Отменённые" },
  { value: "", label: "Все" },
];

function statusBadge(o: Order) {
  if (o.status === "new") return <Badge tone="new">Новый</Badge>;
  if (o.status === "cooking") return <Badge tone="new">Готовится</Badge>;
  if (o.status === "delivering") return <Badge tone="ok">{o.type === "delivery" ? "В пути" : "Ждёт гостя"}</Badge>;
  if (o.status === "done") return <Badge tone="muted">Выполнен</Badge>;
  return <Badge tone="off">Отменён</Badge>;
}

/** Следующий шаг заказа: одна главная кнопка вместо списка статусов. */
function nextStep(o: Order): { status: OrderStatus; label: string } | null {
  if (o.status === "new") return { status: "cooking", label: "Принять" };
  // за столом курьера нет: блюда готовы — их сразу подают
  if (o.status === "cooking" && o.type === "table") return { status: "done", label: "Подано" };
  if (o.status === "cooking") return { status: "delivering", label: o.type === "delivery" ? "Передать курьеру" : "Готов к выдаче" };
  if (o.status === "delivering") return { status: "done", label: "Выполнен" };
  return null;
}

/** Заказы с сайта и со столов: принять, передать курьеру, закрыть. Гость видит статус у себя. */
export default function OrdersPage() {
  const { token } = useAuth();
  const [filter, setFilter] = useState<OrderStatus | "">("new");
  const { data, error, loading, reload } = useAdminData<Order[]>(`/orders${filter ? `?status=${filter}` : ""}`, 10_000);
  const [actionError, setActionError] = useState("");

  async function setStatus(id: number, status: OrderStatus) {
    setActionError("");
    try {
      await api(`/orders/${id}/status`, { method: "PATCH", token, body: JSON.stringify({ status }) });
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  return (
    <>
      <PageTitle>Заказы</PageTitle>
      <div className="mb-5 flex flex-wrap gap-2">
        {filters.map((f) => (
          <button
            key={f.value}
            onClick={() => setFilter(f.value)}
            className={`rounded-full px-4 py-1.5 text-sm ${filter === f.value ? "bg-brass text-ink" : "border border-white/10 text-smoke hover:text-ivory"}`}
          >
            {f.label}
          </button>
        ))}
      </div>
      <ErrorText>{error || actionError}</ErrorText>
      {loading && <p className="text-smoke">Загрузка…</p>}
      {data?.length === 0 && <Card><p className="text-smoke">Здесь пока пусто. Новые заказы с сайта появятся сами, со звуком.</p></Card>}

      <div className="grid gap-3">
        {data?.map((o) => {
          const next = nextStep(o);
          return (
            <Card key={o.id} className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 flex-1 basis-72 space-y-2">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-serif text-2xl text-ivory">№ {o.id} · {formatPrice(o.total)}</span>
                  {statusBadge(o)}
                </div>
                {o.type === "table" ? <p className="text-xl text-ivory">Стол № {o.tableNo}</p> : <p className="text-ivory">
                  {o.name} · <a className="text-brass-soft hover:underline" href={`tel:${o.phone.replace(/[^\d+]/g, "")}`}>{o.phone}</a>
                </p>}
                {o.type !== "table" && <p className="break-words text-ivory">{o.type === "delivery" ? `Доставка: ${o.address}` : "Самовывоз"}</p>}
                {o.location && (
                  <a className="inline-block text-sm text-brass-soft underline" target="_blank" rel="noopener" href={`https://www.google.com/maps/search/?api=1&query=${o.location.lat},${o.location.lng}`}>
                    Открыть место на карте
                  </a>
                )}
                <ul className="text-sm text-smoke">
                  {o.items.map((i) => <li key={i.dishId}>{i.qty} × {i.name} — {formatPrice(i.price * i.qty)}</li>)}
                </ul>
                {o.comment && <p className="break-words text-sm text-brass-soft">«{o.comment}»</p>}
                <p className="text-xs text-smoke/70">{o.payment && `Оплата: ${site.order.payments[o.payment].toLowerCase()} · `}{new Date(o.createdAt).toLocaleString("ru-RU")}</p>
              </div>
              <div className="flex flex-wrap gap-2">
                {next && <Button onClick={() => setStatus(o.id, next.status)}>{next.label}</Button>}
                {next && <Button variant="danger" onClick={() => setStatus(o.id, "cancelled")}>Отменить</Button>}
              </div>
            </Card>
          );
        })}
      </div>
    </>
  );
}
