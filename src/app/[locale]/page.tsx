import { Suspense } from "react";
import { Hero } from "@/components/site/Hero";
import { BrandMarquee, CategoryTiles, ComponentsSection, HotDeals, ProductsShowcase, WhyXLevel, type ShowcaseTab } from "@/components/store/HomeSections";
import { forClient, homeCatalog, loadCatalog } from "@/lib/catalog-server";
import { homeDepartments } from "@/data/site";
import { CatalogHydrator } from "@/components/site/CatalogHydrator";
import { ShardsBackdrop } from "@/components/site/ShardsBackdrop";
import type { Product } from "@/data/types";
import { getHomePicks } from "@/lib/site-settings";
import { resolveHomeLists } from "@/lib/home-lists";

/** The departments in the order the store shows them on its home page. */
const TILE_ORDER = ["gaming-pcs", "laptops", "pc-components", "graphics-cards", "processors", "motherboards", "ram", "storage", "monitors", "peripherals", "accessories", "mobile-phones", "business-pcs"];

export default async function Home() {
  const [list, picks] = await Promise.all([loadCatalog(), getHomePicks()]);
  // the admin's picks (/admin/home), or the store's automatic choice for a list left automatic
  const lists = resolveHomeLists(list, picks);
  const tabs: ShowcaseTab[] = (["featured", "best", "latest"] as const).map((id) => ({ id, products: forClient(lists[id]) }));
  // the lead deal keeps its summary for the feature card
  const deals: Product[] = lists.deals.slice(0, 4).map((p, i) => (i === 0 ? { ...forClient([p])[0], summary: p.summary } : forClient([p])[0]));
  const components = forClient(lists.components);

  // the hero (3D build parts, stats) reads the client catalogue subset
  const home = homeCatalog(list);
  return (
    <CatalogHydrator products={home.products} counts={home.counts}>
      {/* the broken-glass shards behind the page (dark mode; light mode has the smoke from the layout) */}
      <ShardsBackdrop />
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
