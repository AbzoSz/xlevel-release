import Link from "next/link";
import { notFound } from "next/navigation";
import { Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableFooter, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle, StatusPill } from "@/components/admin/bits";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { ORDER_STATUSES } from "@/db/schema";
import { describeParts, orderDetail, productIndex } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";
import { setOrderStatus } from "@/app/admin/actions";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("common.order") };
}

export default async function AdminOrder({ params }: PageProps<"/admin/orders/[id]">) {
  await requireAdmin();
  const { t, egp, when, locale } = await getAdmin();
  const d = orderDetail(Number((await params).id));
  if (!d) notFound();
  const { order: o, items, account } = d;
  const build = o.buildParts ? describeParts(o.buildParts, productIndex(), locale, t("common.deletedProduct")) : null;
  return (
    <>
      <PageTitle
        actions={
          <Button variant="outline" nativeButton={false} render={<Link href={`/admin/orders/${o.id}/packing`} />}>
            <Printer aria-hidden="true" /> {t("orders.packingSlip")}
          </Button>
        }
      >
        {o.orderNumber} <StatusPill status={o.status} />
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("common.items")}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("common.product")}</TableHead>
                  <TableHead>{t("common.sku")}</TableHead>
                  <TableHead className="text-end">{t("common.qty")}</TableHead>
                  <TableHead className="text-end">{t("common.price")}</TableHead>
                  <TableHead className="text-end">{t("orders.lineTotal")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {items.map((i) => (
                  <TableRow key={i.id}>
                    <TableCell>{i.productId ? <Link href={`/admin/products/${i.productId}`} className="hover:underline"><bdi>{i.nameSnapshot}</bdi></Link> : <bdi>{i.nameSnapshot}</bdi>}</TableCell>
                    <TableCell className="font-mono text-xs">{i.sku}</TableCell>
                    <TableCell className="text-end tabular-nums">{i.quantity}</TableCell>
                    <TableCell className="text-end tabular-nums">{egp(i.priceEgp)}</TableCell>
                    <TableCell className="text-end tabular-nums">{egp(i.priceEgp * i.quantity)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
              <TableFooter>
                <TableRow>
                  <TableCell colSpan={4}>{t("orders.totalCod")}</TableCell>
                  <TableCell className="text-end tabular-nums">{egp(o.totalEgp)}</TableCell>
                </TableRow>
              </TableFooter>
            </Table>
          </CardContent>
        </Card>
        <div className="grid content-start gap-6">
          <Card>
            <CardHeader>
              <CardTitle>{t("common.status")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-2 text-sm">
              <StatusSelect id={o.id} value={o.status} options={ORDER_STATUSES} action={setOrderStatus} label={t("orders.statusLabel")} />
              <p className="text-muted-foreground">{t("orders.placedUpdated", { placed: when(o.createdAt), updated: when(o.updatedAt) })}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>{t("common.customer")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1 text-sm">
              <p className="font-medium">{o.customerName}</p>
              <p>
                <a href={`tel:${o.phone}`} dir="ltr" className="underline underline-offset-4">
                  {o.phone}
                </a>
              </p>
              <p>
                {o.address}, {o.city}
              </p>
              {o.notes ? <p className="text-muted-foreground">{t("orders.notes", { notes: o.notes })}</p> : null}
              {account ? <p className="text-muted-foreground">{t("orders.account", { email: account.email })}</p> : null}
            </CardContent>
          </Card>
          {build ? (
            <Card>
              <CardHeader>
                <CardTitle>{t("orders.pcBuild")}</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-2 text-sm">
                <ul className="grid gap-1">
                  {build.rows.map((r, i) => (
                    <li key={i}>
                      <span className="text-muted-foreground">{t.has(`slots.${r.slot}`) ? t(`slots.${r.slot}`) : r.slot}</span> {r.qty > 1 ? `${r.qty} × ` : ""}
                      <bdi>{r.name}</bdi>
                    </li>
                  ))}
                </ul>
                <a href={build.href} target="_blank" rel="noopener" className="underline underline-offset-4">
                  {t("common.openInBuild")}
                </a>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
