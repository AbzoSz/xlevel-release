import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pager, PageTitle, StatusPill, one, pageOf } from "@/components/admin/bits";
import { ORDER_STATUSES } from "@/db/schema";
import { orderPage } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.orders") };
}

export default async function AdminOrders({ searchParams }: PageProps<"/admin/orders">) {
  await requireAdmin();
  const { t, egp, when } = await getAdmin();
  const sp = await searchParams;
  const q = { status: one(sp.status), from: one(sp.from), to: one(sp.to), page: pageOf(sp.page) };
  const { rows, total, pages } = orderPage(q);
  return (
    <>
      <PageTitle>{t("nav.orders")}</PageTitle>
      <form className="mb-4 flex flex-wrap items-end gap-2">
        <label className="grid gap-1 text-sm">
          <span>{t("common.status")}</span>
          <select name="status" defaultValue={q.status ?? ""} className="h-8 rounded-lg border border-input bg-background px-2 text-sm">
            <option value="">{t("orders.allStatuses")}</option>
            {ORDER_STATUSES.map((s) => (
              <option key={s} value={s}>
                {t(`status.${s}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("orders.from")}</span>
          <Input type="date" name="from" defaultValue={q.from} className="w-40" />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("orders.to")}</span>
          <Input type="date" name="to" defaultValue={q.to} className="w-40" />
        </label>
        <Button type="submit" variant="secondary">
          {t("common.filter")}
        </Button>
      </form>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("common.order")}</TableHead>
              <TableHead>{t("common.placed")}</TableHead>
              <TableHead>{t("common.customer")}</TableHead>
              <TableHead>{t("common.city")}</TableHead>
              <TableHead className="text-end">{t("common.items")}</TableHead>
              <TableHead className="text-end">{t("common.total")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map(({ o, items }) => (
                <TableRow key={o.id}>
                  <TableCell>
                    <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                      {o.orderNumber}
                    </Link>
                    {o.buildParts ? <span className="ms-2 text-xs text-muted-foreground">{t("common.build")}</span> : null}
                  </TableCell>
                  <TableCell className="whitespace-nowrap">{when(o.createdAt)}</TableCell>
                  <TableCell>
                    {o.customerName}
                    <bdi className="block text-xs text-muted-foreground">{o.phone}</bdi>
                  </TableCell>
                  <TableCell>{o.city}</TableCell>
                  <TableCell className="text-end tabular-nums">{items}</TableCell>
                  <TableCell className="text-end tabular-nums">{egp(o.totalEgp)}</TableCell>
                  <TableCell>
                    <StatusPill status={o.status} />
                  </TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {t("orders.none")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={q.page} pages={pages} total={total} base="/admin/orders" params={{ status: q.status, from: q.from, to: q.to }} />
    </>
  );
}
