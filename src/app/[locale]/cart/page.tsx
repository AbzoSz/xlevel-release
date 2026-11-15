import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { PageShell } from "@/components/shop/PageShell";
import { CartView } from "@/components/shop/CartView";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";

export async function generateMetadata({ params }: PageProps<"/[locale]/cart">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "cart" });
  return { title: t("title"), robots: { index: false }, ...pageMetadata(locale, "/cart") };
}

export default async function CartPage() {
  // this page's client components read products from the browser's catalogue, so it gets the whole (trimmed) list
  const list = await loadCatalog();
  return (
    <CatalogHydrator products={forClient(list)}>
      <CartPageView />
    </CatalogHydrator>
  );
}

function CartPageView() {
  const t = useTranslations("cart");
  return (
    <PageShell crumbs={[{ name: t("crumb") }]} className="max-w-5xl">
      <h1 className="mt-6 font-display text-[clamp(1.8rem,4vw,2.6rem)] font-black text-ink uppercase">{t("title")}</h1>
      <CartView />
    </PageShell>
  );
}
