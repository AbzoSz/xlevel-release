import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle } from "@/components/admin/bits";
import { StockAdjustForm } from "@/components/admin/StockAdjustForm";
import { movements, productForEdit } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("history.title") };
}

export default async function InventoryDetail({ params }: PageProps<"/admin/inventory/[id]">) {
  await requireAdmin();
  const { t, when } = await getAdmin();
  const { id } = await params;
  const p = productForEdit(id);
  if (!p) notFound();
  const history = movements(id);
  return (
    <>
      <PageTitle
        actions={
          <Link href={`/admin/products/${p.id}`} className="text-sm underline underline-offset-4">
            {t("history.editProduct")}
          </Link>
        }
      >
        <bdi>{p.nameEn}</bdi>
        {p.variant ? <span className="ms-2 text-base font-normal text-muted-foreground">{p.variant}</span> : null}
      </PageTitle>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("history.movements")}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("history.when")}</TableHead>
                  <TableHead className="text-end">{t("history.change")}</TableHead>
                  <TableHead>{t("history.reason")}</TableHead>
                  <TableHead>{t("history.reference")}</TableHead>
                  <TableHead>{t("common.note")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {history.length ? (
                  history.map(({ m, orderId, admin }) => (
                    <TableRow key={m.id}>
                      <TableCell className="whitespace-nowrap">{when(m.createdAt)}</TableCell>
                      <TableCell className={m.change < 0 ? "text-end text-destructive tabular-nums" : "text-end tabular-nums"}>
                        <bdi>{m.change > 0 ? `+${m.change}` : m.change}</bdi>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline">{t.has(`history.reasons.${m.reason}`) ? t(`history.reasons.${m.reason}`) : m.reason}</Badge>
                      </TableCell>
                      <TableCell className="whitespace-nowrap">
                        {orderId ? (
                          <Link href={`/admin/orders/${orderId}`} className="hover:underline">
                            {m.reference}
                          </Link>
                        ) : (
                          (m.reference ?? "—")
                        )}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {m.note}
                        {admin ? <span className="block text-xs">{t("history.by", { email: admin })}</span> : null}
                      </TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={5} className="text-muted-foreground">
                      {t("history.none")}
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t("history.stockLeft", { count: p.stock })}</CardTitle>
          </CardHeader>
          <CardContent>
            <StockAdjustForm productId={p.id} />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
