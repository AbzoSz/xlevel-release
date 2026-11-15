import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { pageMetadata } from "@/i18n/metadata";
import { PageShell } from "@/components/shop/PageShell";
import { BuildView } from "@/components/build/BuildView";
import { forClient, loadCatalog } from "@/lib/catalog-server";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";

export async function generateMetadata({ params }: PageProps<"/[locale]/build">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "build" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...pageMetadata(locale, "/build", { title, description }) };
}

export default async function BuildPage() {
  // this page's client components read products from the browser's catalogue, so it gets the whole (trimmed) list
  const list = await loadCatalog();
  return (
    <CatalogHydrator products={forClient(list)}>
      <BuildPageView />
    </CatalogHydrator>
  );
}

function BuildPageView() {
  const t = useTranslations("build");
  return (
    <PageShell crumbs={[{ name: t("crumb") }]}>
      <header className="mt-6 grid gap-4 lg:grid-cols-12 lg:items-end">
        <h1 className="display text-head text-ink lg:col-span-7">{t.rich("title", { br: () => <br /> })}</h1>
        <p className="max-w-[46ch] text-body text-soft lg:col-span-5">{t("lead")}</p>
      </header>
      <BuildView />
    </PageShell>
  );
}
