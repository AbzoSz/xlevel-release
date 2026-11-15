import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { PageShell } from "@/components/shop/PageShell";
import { CompareView } from "@/components/compare/CompareView";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";

export async function generateMetadata({ params }: PageProps<"/[locale]/compare">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "compare" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...pageMetadata(locale, "/compare", { title, description }) };
}

export default async function ComparePage() {
  // this page's client components read products from the browser's catalogue, so it gets the whole (trimmed) list
  const list = await loadCatalog();
  return (
    <CatalogHydrator products={forClient(list)}>
      <ComparePageView />
    </CatalogHydrator>
  );
}

function ComparePageView() {
  const t = useTranslations("compare");
  return (
    <PageShell crumbs={[{ name: t("crumb") }]}>
      <h1 className="display mt-6 text-head text-ink">{t.rich("title", { br: () => <br /> })}</h1>
      {/* the placeholder fills the screen, so the footer never starts in view and jumps when the comparison arrives */}
      <Suspense fallback={<div className="mt-8 min-h-svh rounded-(--radius) bg-surface-1" aria-hidden="true" />}>
        <CompareView />
      </Suspense>
    </PageShell>
  );
}
