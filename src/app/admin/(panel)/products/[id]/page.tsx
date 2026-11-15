import Link from "next/link";
import { notFound } from "next/navigation";
import { Badge } from "@/components/ui/badge";
import { PageTitle } from "@/components/admin/bits";
import { ImageManager } from "@/components/admin/ImageManager";
import { ProductForm } from "@/components/admin/ProductForm";
import { departments, productForEdit, subcategoriesByDepartment } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";
import { listImages } from "@/app/admin/actions";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("products.edit") };
}

export default async function EditProduct({ params }: PageProps<"/admin/products/[id]">) {
  await requireAdmin();
  const { t, locale } = await getAdmin();
  const { id } = await params;
  const p = productForEdit(id);
  if (!p) notFound();
  return (
    <>
      <PageTitle
        actions={
          p.isActive ? (
            <Link href={`/${locale}/product/${p.slug}`} target="_blank" className="text-sm underline underline-offset-4">
              {t("products.viewInStore")}
            </Link>
          ) : (
            <Badge variant="outline">{t("common.archived")}</Badge>
          )
        }
      >
        <bdi>{p.nameEn}</bdi>
      </PageTitle>
      <div className="grid gap-8">
        <ProductForm
          initial={{ ...p, compareAtPriceEgp: p.compareAtPriceEgp ?? null }}
          departments={departments(locale)}
          subcategories={subcategoriesByDepartment(locale)}
        />
        <ImageManager productId={p.id} images={await listImages(p.id)} />
      </div>
    </>
  );
}
