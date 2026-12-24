import type { Metadata } from "next";
import { Suspense } from "react";
import { site } from "@/config/site";

export const metadata: Metadata = { title: `Меню — ${site.name}` };

export default function MenuLayout({ children }: LayoutProps<"/menu">) {
  return (
    <div className="site">
      {site.demo && <p className="demo-note">Демо-версия · заявки в ресторан пока не передаются</p>}
      <Suspense fallback={<p className="menu-empty">Загружаем меню…</p>}>{children}</Suspense>
    </div>
  );
}
