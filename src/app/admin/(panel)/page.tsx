import Link from "next/link";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, StatusPill } from "@/components/admin/bits";
import { dashboard } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.dashboard") };
}

export default async function AdminDashboard() {
  await requireAdmin();
  const { t, egp, when } = await getAdmin();
  const d = dashboard();
  const stats = [
    { label: t("dashboard.ordersToday"), value: String(d.ordersToday) },
    { label: t("dashboard.revenueMonth"), value: egp(d.revenueMonth), note: t("dashboard.revenueNote") },
    { label: t("dashboard.pending"), value: String(d.pending), href: "/admin/orders?status=pending" },
    { label: t("dashboard.lowStock"), value: String(d.lowStock.length), href: "/admin/inventory?filter=low" },
  ];
  return (
    <>
      <PageTitle>{t("nav.dashboard")}</PageTitle>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label}>
            <CardHeader>
              <CardDescription>{s.label}</CardDescription>
              <CardTitle className="text-2xl tabular-nums">{s.href ? <Link href={s.href} className="hover:underline">{s.value}</Link> : s.value}</CardTitle>
              {s.note ? <p className="text-xs text-muted-foreground">{s.note}</p> : null}
            </CardHeader>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("dashboard.latest")}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.order")}</TableHead>
                  <TableHead>{t("common.customer")}</TableHead>
                  <TableHead>{t("common.placed")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                  <TableHead className="text-end">{t("common.total")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {d.latest.length ? (
                  d.latest.map((o) => (
                    <TableRow key={o.id}>
                      <TableCell>
                        <Link href={`/admin/orders/${o.id}`} className="font-medium hover:underline">
                          {o.orderNumber}
                        </Link>
                      </TableCell>
                      <TableCell>{o.customerName}</TableCell>
                      <TableCell className="whitespace-nowrap">{when(o.createdAt)}</TableCell>
                      <TableCell>
                        <StatusPill status={o.status} />
                      </TableCell>
                      <TableCell className="text-end tabular-nums">{egp(o.totalEgp)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground">
                      {t("dashboard.noOrders")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>
              <Link href="/admin/inventory?filter=low" className="hover:underline">
                {t("dashboard.lowStockTitle")}
              </Link>
            </CardTitle>
            <CardDescription>{t("dashboard.lowStockLead")}</CardDescription>
          </CardHeader>
          <CardContent>
            {d.lowStock.length ? (
              <ul className="grid gap-2 text-sm">
                {d.lowStock.slice(0, 20).map((p) => (
                  <li key={p.id} className="flex justify-between gap-3">
                    <Link href={`/admin/inventory/${p.id}`} dir="auto" className="min-w-0 truncate hover:underline">
                      {p.name}
                    </Link>
                    <span className={p.stock === 0 ? "font-semibold text-destructive tabular-nums" : "tabular-nums"}>{p.stock}</span>
                  </li>
                ))}
                {d.lowStock.length > 20 ? <li className="text-muted-foreground">{t("dashboard.more", { count: d.lowStock.length - 20 })}</li> : null}
              </ul>
            ) : (
              <p className="text-sm text-muted-foreground">{t("dashboard.nothingLow")}</p>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
