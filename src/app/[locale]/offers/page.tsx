import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { discountOf } from "@/lib/catalog";
import { OffersView } from "@/components/store/OffersView";

export async function generateMetadata({ params }: PageProps<"/[locale]/offers">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "store.offers" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...pageMetadata(locale, "/offers", { title, description }) };
}

/** Every product with a was-price, biggest saving first. */
export default async function OffersPage() {
  const list = await loadCatalog();
  const deals = list.filter((p) => discountOf(p) > 0).sort((a, b) => discountOf(b) - discountOf(a));
  return <OffersView products={forClient(deals)} />;
}
