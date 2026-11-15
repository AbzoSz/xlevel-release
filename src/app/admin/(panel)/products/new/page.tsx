import { PageTitle } from "@/components/admin/bits";
import { ProductForm } from "@/components/admin/ProductForm";
import { departments, subcategoriesByDepartment } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("products.new") };
}

export default async function NewProduct() {
  await requireAdmin();
  const { t, locale } = await getAdmin();
  return (
    <>
      <PageTitle>{t("products.new")}</PageTitle>
      <ProductForm initial={{ stock: 0, isActive: true }} departments={departments(locale)} subcategories={subcategoriesByDepartment(locale)} />
      <p className="mt-4 text-sm text-muted-foreground">{t("products.imagesLater")}</p>
    </>
  );
}
