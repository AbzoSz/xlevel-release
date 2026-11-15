import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { catalogText } from "@/i18n/catalog-text";
import { pageMetadata } from "@/i18n/metadata";
import { categoryList } from "@/data/categories";
import { getCategory, productsIn } from "@/lib/catalog";
import { CategoryView } from "@/components/shop/CategoryView";
import { loadCatalog } from "@/lib/catalog-server";

/**
 * Every valid URL here is prerendered by generateStaticParams, so navigations are already instant.
 * The page resolves params before streaming on purpose: an unknown slug must answer with a real 404 status,
 * which a Suspense-wrapped lookup could not do once the shell had been sent.
 */
export const instant = false;

export function generateStaticParams() {
  return categoryList.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/category/[slug]">): Promise<Metadata> {
  await loadCatalog();
  const { locale, slug } = await params;
  const c = getCategory(slug);
  if (!c) return {};
  const t = await getTranslations({ locale, namespace: "shop" });
  const ct = catalogText(await getTranslations({ locale }));
  const title = ct.catName(c.slug, c.name);
  const description = t("categoryMeta", { tagline: ct.catTagline(c.slug, c.tagline), count: productsIn(c.slug).length });
  return { title, description, ...pageMetadata(locale, `/category/${slug}`, { title, description }) };
}

export default async function CategoryPage({ params }: PageProps<"/[locale]/category/[slug]">) {
  await loadCatalog();
  const category = getCategory((await params).slug);
  if (!category) notFound();
  return <CategoryView category={category} />;
}
