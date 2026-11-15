import Link from "next/link";
import { Download } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pager, PageTitle, one, pageOf } from "@/components/admin/bits";
import { ProductImage } from "@/components/shop/ProductImage";
import { categoryNames, departments, inventory } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.inventory") };
}

const select = "h-8 rounded-lg border border-input bg-background px-2 text-sm";

export default async function InventoryPage({ searchParams }: PageProps<"/admin/inventory">) {
  await requireAdmin();
  const { t, when, locale } = await getAdmin();
  const names = categoryNames(locale);
  const sp = await searchParams;
  const q = { search: one(sp.q), category: one(sp.category), filter: one(sp.filter), sort: one(sp.sort) ?? "stock_asc", page: pageOf(sp.page) };
  const { rows, total, pages } = inventory(q);
  const params = { q: q.search, category: q.category, filter: q.filter, sort: q.sort };
  const exportHref = `/admin/inventory/export?${new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]))}`;
  return (
    <>
      <PageTitle
        actions={
          <Button variant="outline" nativeButton={false} render={<a href={exportHref} />}>
            <Download aria-hidden="true" /> {t("inventory.export")}
          </Button>
        }
      >
        {t("nav.inventory")}
      </PageTitle>
      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        <label className="grid gap-1 text-sm">
          <span>{t("common.search")}</span>
          <Input name="q" defaultValue={q.search} placeholder={t("inventory.searchPlaceholder")} className="w-64" />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("common.category")}</span>
          <select name="category" defaultValue={q.category ?? ""} className={select}>
            <option value="">{t("common.allCategories")}</option>
            {departments(locale).map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("inventory.stockFilter")}</span>
          <select name="filter" defaultValue={q.filter ?? ""} className={select}>
            <option value="">{t("common.all")}</option>
            <option value="low">{t("inventory.low")}</option>
            <option value="out">{t("inventory.out")}</option>
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("inventory.sort")}</span>
          <select name="sort" defaultValue={q.sort} className={select}>
            <option value="stock_asc">{t("inventory.stockAsc")}</option>
            <option value="stock_desc">{t("inventory.stockDesc")}</option>
            <option value="sold_desc">{t("inventory.soldDesc")}</option>
            <option value="sold_asc">{t("inventory.soldAsc")}</option>
          </select>
        </label>
        <Button type="submit" variant="secondary">
          {t("common.apply")}
        </Button>
      </form>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">
                <span className="sr-only">{t("common.image")}</span>
              </TableHead>
              <TableHead>{t("common.product")}</TableHead>
              <TableHead>{t("common.category")}</TableHead>
              <TableHead className="text-end">{t("inventory.stockLeft")}</TableHead>
              <TableHead className="text-end">{t("inventory.sold")}</TableHead>
              <TableHead className="text-end">{t("inventory.inPending")}</TableHead>
              <TableHead>{t("inventory.lastMovement")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    {p.image ? <ProductImage src={`/media/product-images/${p.image}`} alt="" width={40} height={40} className="size-10 rounded" /> : <span className="block size-10 rounded bg-muted" />}
                  </TableCell>
                  {/* cells don't wrap by default and a table cell ignores max-width: long names wrap (two lines at most) in a sized box */}
                  <TableCell className="w-full min-w-56 whitespace-normal">
                    <Link href={`/admin/inventory/${p.id}`} dir="auto" title={p.name} className="line-clamp-2 max-w-xl font-medium break-words hover:underline">
                      {p.name}
                    </Link>
                    {p.variant ? <span className="ms-2 text-xs text-muted-foreground">{p.variant}</span> : null}
                    {!p.active ? (
                      <Badge variant="outline" className="ms-2">
                        {t("common.archived")}
                      </Badge>
                    ) : null}
                  </TableCell>
                  <TableCell>{p.category ? (names.get(p.category) ?? p.category) : "—"}</TableCell>
                  <TableCell className={p.stock === 0 ? "text-end font-semibold text-destructive tabular-nums" : p.stock <= 3 ? "text-end font-semibold tabular-nums" : "text-end tabular-nums"}>{p.stock}</TableCell>
                  <TableCell className="text-end tabular-nums">{p.sold}</TableCell>
                  <TableCell className="text-end tabular-nums">{p.pending}</TableCell>
                  <TableCell className="whitespace-nowrap text-sm text-muted-foreground">{p.last ? when(new Date(p.last)) : "—"}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {t("inventory.none")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={q.page} pages={pages} total={total} base="/admin/inventory" params={params} />
    </>
  );
}
