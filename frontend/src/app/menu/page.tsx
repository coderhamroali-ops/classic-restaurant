import type { Metadata } from "next";
import { Suspense } from "react";
import { AddButton, Cart } from "@/components/site/Cart";
import { site } from "@/config/site";
import { formatPrice, loadMenu } from "@/lib/api";

export const metadata: Metadata = { title: `Меню — ${site.name}` };

/** Меню для гостей в зале: открывается по QR-коду, без анимаций, чтобы быстро грузилось с телефона. */
export default function TableMenuPage() {
  return (
    <div className="site">
      {site.demo && <p className="demo-note">Демо-версия · заявки в ресторан пока не передаются</p>}
      <header className="qr-head">
        <h1 className="logo">{site.name}</h1>
        <p>Выберите блюда и укажите номер стола</p>
      </header>
      <Suspense fallback={<p className="menu-empty">Загружаем меню…</p>}>
        <TableMenu />
      </Suspense>
    </div>
  );
}

async function TableMenu() {
  const categories = (await loadMenu()).filter((c) => c.dishes.length);
  if (!categories.length) return <p className="menu-empty">Меню сейчас не загрузилось. Попросите его у официанта.</p>;

  return (
    <>
      <nav className="qr-nav" aria-label="Разделы меню">
        <div className="wrap">{categories.map((c) => <a key={c.id} href={`#cat-${c.id}`}>{c.name}</a>)}</div>
      </nav>
      <main className="wrap qr-menu">
        {categories.map((c) => (
          <div key={c.id} id={`cat-${c.id}`} className="qr-cat">
            <h2>{c.name}</h2>
            {c.dishes.map((d) => (
              <article key={d.id} className="qr-dish">
                <div>
                  <h3>{d.name}</h3>
                  {d.description && <p>{d.description}</p>}
                  <b>{formatPrice(d.price)}</b>
                  <AddButton dish={d} />
                </div>
                {d.photoUrl && <img src={d.photoUrl} alt="" loading="lazy" width={112} height={112} />}
              </article>
            ))}
          </div>
        ))}
        <p className="note">{site.menuNote}</p>
      </main>
      <Cart categories={categories} atTable />
    </>
  );
}
