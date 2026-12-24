import { TableMenu } from "@/components/site/TableMenu";

/** Адрес из QR-кода на столе: /menu/5 — стол № 5. Неверный номер — меню только для просмотра. */
export default async function TablePage({ params }: PageProps<"/menu/[table]">) {
  const { table } = await params;
  const valid = /^\d{1,3}$/.test(table) && Number(table) >= 1 && Number(table) <= 200;
  return <TableMenu tableNo={valid ? Number(table) : undefined} />;
}
