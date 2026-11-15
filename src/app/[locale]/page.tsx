import { Suspense } from "react";
import { Hero } from "@/components/site/Hero";
import { BrandMarquee, CategoryTiles, ComponentsSection, HotDeals, ProductsShowcase, WhyXLevel, type ShowcaseTab } from "@/components/store/HomeSections";
import { forClient, homeCatalog, loadCatalog } from "@/lib/catalog-server";
import { discountOf, productsIn } from "@/lib/catalog";
import { homeDepartments, shopTabs } from "@/data/site";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";
import type { Product } from "@/data/types";

/** The departments in the order the store shows them on its home page. */
const TILE_ORDER = ["gaming-pcs", "laptops", "pc-components", "graphics-cards", "processors", "motherboards", "ram", "storage", "monitors", "peripherals", "accessories", "mobile-phones", "business-pcs"];

export default async function Home() {
  const list = await loadCatalog();
  const bySlug = new Map(list.map((p) => [p.slug, p]));
  const pick = (slugs: string[]) => slugs.flatMap((s) => (bySlug.has(s) ? [bySlug.get(s)!] : []));

  const tabs: ShowcaseTab[] = (["featured", "best", "latest"] as const).map((id) => ({
    id,
    products: forClient(pick(shopTabs.find((t) => t.id === id)?.items ?? [])),
  }));
  // biggest saving first; the lead deal keeps its summary for the feature card
  const onOffer = list.filter((p) => discountOf(p) > 0).sort((a, b) => discountOf(b) - discountOf(a));
  const deals: Product[] = onOffer.slice(0, 4).map((p, i) => (i === 0 ? { ...forClient([p])[0], summary: p.summary } : forClient([p])[0]));
  // the store's chosen components, then the newest of the rest
  const chosen = pick(shopTabs.find((t) => t.id === "components")?.items ?? []);
  const newest = [...productsIn("pc-components")].reverse().filter((p) => !chosen.includes(p));
  const components = forClient([...chosen, ...newest].slice(0, 12));

  // the hero (3D build parts, stats) reads the client catalogue subset
  const home = homeCatalog(list);
  return (
    <CatalogHydrator products={home.products} counts={home.counts}>
      <main id="main" className="flex-1">
        <Suspense>
          <Hero />
        </Suspense>
        <BrandMarquee />
        <CategoryTiles slugs={TILE_ORDER.filter((s) => homeDepartments.some((d) => d.slug === s))} />
        <ProductsShowcase tabs={tabs} />
        <HotDeals deals={deals} />
        <ComponentsSection products={components} />
        <WhyXLevel />
      </main>
    </CatalogHydrator>
  );
}
