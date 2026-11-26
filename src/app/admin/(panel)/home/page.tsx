import { PageTitle } from "@/components/admin/bits";
import { HomePicksEditor, type PickProduct } from "@/components/admin/HomePicksEditor";
import { getAdmin } from "@/lib/admin-i18n";
import { loadCatalog } from "@/lib/catalog-server";
import { discountOf } from "@/lib/catalog";
import { resolveHomeLists } from "@/lib/home-lists";
import { getHomePicks, HOME_LIST_MAX, HOME_LISTS } from "@/lib/site-settings";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.home") };
}

/** Which products the home page shows in "Our products" (three tabs), hot deals and the PC components rail. */
export default async function HomePicksPage() {
  await requireAdmin();
  const { t, locale, egp } = await getAdmin();
  const [catalog, picks] = await Promise.all([loadCatalog(), getHomePicks()]);
  const lists = resolveHomeLists(catalog, picks);

  // a slim row per product: enough to search, recognise and order them
  const products: PickProduct[] = catalog.map((p) => ({
    id: p.id,
    name: locale === "ar" && p.nameAr ? p.nameAr : p.name,
    search: [p.name, p.nameAr ?? "", p.brand, p.sku, p.slug].join(" ").toLowerCase(),
    brand: p.brand,
    sku: p.sku,
    image: p.images[0] ?? null,
    price: egp(p.price),
    discount: discountOf(p),
  }));

  return (
    <>
      <PageTitle>{t("nav.home")}</PageTitle>
      <p className="mb-6 max-w-3xl text-sm text-pretty text-muted-foreground">{t("home.lead")}</p>
      <HomePicksEditor
        products={products}
        lists={HOME_LISTS.map((id) => ({
          id,
          max: HOME_LIST_MAX[id],
          custom: !!picks[id],
          // what the store shows now: the picks, or the automatic choice
          shown: lists[id].map((p) => p.id),
        }))}
      />
    </>
  );
}
