import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Pager, PageTitle, one, pageOf } from "@/components/admin/bits";
import { categoryNames, departments, productPage } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";
import { ProductImage } from "@/components/shop/ProductImage";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.products") };
}

const select = "h-8 rounded-lg border border-input bg-background px-2 text-sm";

export default async function AdminProducts({ searchParams }: PageProps<"/admin/products">) {
  await requireAdmin();
  const { t, egp, locale } = await getAdmin();
  const sp = await searchParams;
  const q = { search: one(sp.q), category: one(sp.category), status: one(sp.status) ?? "active", page: pageOf(sp.page) };
  const { rows, total, pages } = productPage(q);
  const cats = departments(locale);
  const names = categoryNames(locale);
  return (
    <>
      <PageTitle
        actions={
          <Button nativeButton={false} render={<Link href="/admin/products/new" />}>
            <Plus aria-hidden="true" /> {t("products.new")}
          </Button>
        }
      >
        {t("nav.products")}
      </PageTitle>

      <form className="mb-4 flex flex-wrap items-end gap-2" role="search">
        <label className="grid gap-1 text-sm">
          <span>{t("common.search")}</span>
          <Input name="q" defaultValue={q.search} placeholder={t("products.searchPlaceholder")} className="w-64" />
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("common.category")}</span>
          <select name="category" defaultValue={q.category ?? ""} className={select}>
            <option value="">{t("common.allCategories")}</option>
            {cats.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm">
          <span>{t("common.status")}</span>
          <select name="status" defaultValue={q.status} className={select}>
            <option value="active">{t("common.active")}</option>
            <option value="archived">{t("common.archived")}</option>
            <option value="all">{t("common.all")}</option>
          </select>
        </label>
        <Button type="submit" variant="secondary">
          {t("common.filter")}
        </Button>
      </form>

      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-14">
                <span className="sr-only">{t("common.image")}</span>
              </TableHead>
              <TableHead>{t("common.name")}</TableHead>
              <TableHead>{t("common.sku")}</TableHead>
              <TableHead>{t("common.category")}</TableHead>
              <TableHead className="text-end">{t("common.price")}</TableHead>
              <TableHead className="text-end">{t("common.stock")}</TableHead>
              <TableHead>{t("common.status")}</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.length ? (
              rows.map((p) => (
                <TableRow key={p.id}>
                  <TableCell>
                    {p.image ? (
                      <ProductImage src={`/media/product-images/${p.image}`} alt="" width={40} height={40} className="size-10 rounded" />
                    ) : (
                      <span className="block size-10 rounded bg-muted" />
                    )}
                  </TableCell>
                  {/* cells don't wrap by default and a table cell ignores max-width: long names wrap (two lines at most) in a sized box */}
                  <TableCell className="w-full min-w-56 whitespace-normal">
                    <Link href={`/admin/products/${p.id}`} dir="auto" title={p.name} className="line-clamp-2 max-w-xl font-medium break-words hover:underline">
                      {p.name}
                    </Link>
                    {p.brand ? <span className="block text-xs text-muted-foreground">{p.brand}</span> : null}
                  </TableCell>
                  <TableCell className="font-mono text-xs">{p.sku}</TableCell>
                  <TableCell>{p.category ? (names.get(p.category) ?? p.category) : "—"}</TableCell>
                  <TableCell className="text-end tabular-nums">{egp(p.price)}</TableCell>
                  <TableCell className={p.stock <= 3 ? "text-end font-semibold text-destructive tabular-nums" : "text-end tabular-nums"}>{p.stock}</TableCell>
                  <TableCell>{p.active ? <Badge variant="secondary">{t("common.active")}</Badge> : <Badge variant="outline">{t("common.archived")}</Badge>}</TableCell>
                </TableRow>
              ))
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {t("products.none")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
      <Pager page={q.page} pages={pages} total={total} base="/admin/products" params={{ q: q.search, category: q.category, status: q.status }} />
    </>
  );
}
