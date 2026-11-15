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

/** Every section a department declares, including empty ones, so old links still land somewhere useful. */
export function generateStaticParams() {
  return categoryList.flatMap((c) => (c.subcategories ?? []).map((s) => ({ slug: c.slug, sub: s.slug })));
}

export async function generateMetadata({ params }: PageProps<"/[locale]/category/[slug]/[sub]">): Promise<Metadata> {
  await loadCatalog();
  const { locale, slug, sub } = await params;
  const c = getCategory(slug);
  const s = c?.subcategories?.find((x) => x.slug === sub);
  if (!c || !s) return {};
  const t = await getTranslations({ locale, namespace: "shop" });
  const ct = catalogText(await getTranslations({ locale }));
  const subName = ct.subName(s.slug, s.name);
  const title = `${subName} · ${ct.catName(c.slug, c.name)}`;
  const description = t("subMeta", { sub: subName, count: productsIn(slug, sub).length });
  return { title, description, ...pageMetadata(locale, `/category/${slug}/${sub}`, { title, description }) };
}

export default async function SubcategoryPage({ params }: PageProps<"/[locale]/category/[slug]/[sub]">) {
  await loadCatalog();
  const { slug, sub } = await params;
  const category = getCategory(slug);
  if (!category?.subcategories?.some((s) => s.slug === sub)) notFound();
  return <CategoryView category={category} sub={sub} />;
}
