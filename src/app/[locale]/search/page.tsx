import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { PageShell } from "@/components/shop/PageShell";
import { SearchResults } from "@/components/shop/SearchResults";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";

export async function generateMetadata({ params }: PageProps<"/[locale]/search">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "search" });
  return { title: t("title"), description: t("metaDescription"), ...pageMetadata(locale, "/search") };
}

export default async function SearchPage() {
  // the results are found in the browser, so it gets the whole (trimmed) catalogue
  const list = await loadCatalog();
  return (
    <CatalogHydrator products={forClient(list)}>
      <SearchPageView />
    </CatalogHydrator>
  );
}

function SearchPageView() {
  const t = useTranslations("search");
  return (
    <PageShell crumbs={[{ name: t("title") }]}>
      {/* a full-screen placeholder, so nothing below starts in view and jumps when the results arrive */}
      <Suspense
        fallback={
          <div className="min-h-svh">
            <h1 className="mt-6 font-display text-[clamp(1.8rem,4.5vw,2.8rem)] font-black text-ink uppercase">{t("title")}</h1>
          </div>
        }
      >
        <SearchResults />
      </Suspense>
    </PageShell>
  );
}
