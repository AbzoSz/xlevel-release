import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageShell } from "@/components/shop/PageShell";
import { CheckoutView } from "@/components/shop/CheckoutView";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";

export async function generateMetadata({ params }: PageProps<"/[locale]/checkout">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "checkout" });
  return { title: t("title"), robots: { index: false } };
}

export default async function CheckoutPage() {
  // this page's client components read products from the browser's catalogue, so it gets the whole (trimmed) list
  const list = await loadCatalog();
  return (
    <CatalogHydrator products={forClient(list)}>
      <CheckoutPageView />
    </CatalogHydrator>
  );
}

function CheckoutPageView() {
  const t = useTranslations();
  return (
    <PageShell crumbs={[{ name: t("cart.crumb"), href: "/cart" }, { name: t("checkout.crumb") }]} className="max-w-5xl">
      <h1 className="display mt-6 text-head text-ink">{t("checkout.title")}</h1>
      <CheckoutView />
    </PageShell>
  );
}
