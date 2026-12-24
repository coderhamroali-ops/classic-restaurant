import { AddButton, Cart } from "@/components/site/Cart";
import { site } from "@/config/site";
import { formatPrice, loadMenu } from "@/lib/api";

/** Меню для гостей в зале: без анимаций, чтобы быстро грузилось с телефона. Без номера стола — только просмотр. */
export async function TableMenu({ tableNo }: { tableNo?: number }) {
  const categories = (await loadMenu()).filter((c) => c.dishes.length);

  return (
    <>
      <header className="qr-head">
        <h1 className="logo">{site.name}</h1>
        {tableNo ? <p className="qr-table">Стол № {tableNo}</p> : <p>Чтобы сделать заказ, отсканируйте код на своём столе</p>}
      </header>
      {categories.length ? (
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
                      {tableNo && <AddButton dish={d} />}
                    </div>
                    {d.photoUrl && <img src={d.photoUrl} alt="" loading="lazy" width={112} height={112} />}
                  </article>
                ))}
              </div>
            ))}
            <p className="note">{site.menuNote}</p>
          </main>
          {tableNo && <Cart categories={categories} tableNo={tableNo} />}
        </>
      ) : (
        <p className="menu-empty">Меню сейчас не загрузилось. Попросите его у официанта.</p>
      )}
    </>
  );
}
