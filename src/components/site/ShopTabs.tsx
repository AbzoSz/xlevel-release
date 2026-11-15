"use client";

import { useId, useState, useSyncExternalStore } from "react";
import { AnimatePresence, LayoutGroup, motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { products } from "@/lib/catalog";
import { shopTabs } from "@/data/site";
import { ProductTile } from "./ProductTile";
import { Reveal, RevealItem } from "./Reveal";

const EASE = [0.16, 1, 0.3, 1] as const;

const readShopParam = () => new URLSearchParams(window.location.search).get("shop");
const subscribeToHistory = (cb: () => void) => {
  window.addEventListener("popstate", cb);
  return () => window.removeEventListener("popstate", cb);
};

/** The four product rails of the old page, folded into one section: same products, one place to browse them. */
export function ShopTabs() {
  const indicator = useId();
  const t = useTranslations("shopTabs");
  // the open list is part of the URL (?shop=best), so it can be linked and survives a refresh
  const fromUrl = useSyncExternalStore(subscribeToHistory, readShopParam, () => null);
  const [picked, setPicked] = useState<string | null>(null);
  const tab = picked ?? (shopTabs.some((t) => t.id === fromUrl) ? fromUrl! : shopTabs[0].id);
  const current = shopTabs.find((t) => t.id === tab)!;

  const select = (id: string) => {
    setPicked(id);
    const url = new URL(window.location.href);
    if (id === shopTabs[0].id) url.searchParams.delete("shop");
    else url.searchParams.set("shop", id);
    window.history.replaceState(null, "", url);
  };

  return (
    <section id="shop" aria-labelledby="shop-title" className="frame mx-auto max-w-[1552px] pt-(--section-gap)">
      <Tabs value={tab} onValueChange={(v) => select(String(v))} className="gap-0">
        <div className="flex flex-col gap-8 lg:flex-row lg:items-end lg:justify-between">
          <Reveal className="min-w-0 flex-1">
            <RevealItem as="h2" id="shop-title" className="display text-head text-ink">
              <AnimatePresence mode="wait" initial={false}>
                <motion.span
                  key={current.id}
                  className="block"
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -12 }}
                  transition={{ duration: 0.25, ease: EASE }}
                >
                  {t(`tabs.${current.id}.heading`)}
                </motion.span>
              </AnimatePresence>
            </RevealItem>
            <RevealItem as="p" className="mt-4 max-w-[48ch] text-body text-ink" aria-live="polite">
              {t(`tabs.${current.id}.body`)}
            </RevealItem>
          </Reveal>

          <TabsList
            variant="line"
            aria-label={t("label")}
            className="h-auto w-auto max-w-none flex-wrap justify-start gap-1 lg:shrink-0"
          >
            <LayoutGroup id={indicator}>
              {shopTabs.map((tb) => (
                <TabsTrigger
                  key={tb.id}
                  value={tb.id}
                  className="relative h-11 flex-none rounded-(--radius) px-4 text-small font-medium text-soft after:hidden hover:text-ink data-active:text-on-molten dark:data-active:border-transparent dark:data-active:bg-transparent dark:data-active:text-on-molten"
                >
                  {tab === tb.id ? (
                    <motion.span
                      layoutId="shop-tab"
                      aria-hidden="true"
                      className="absolute inset-0 -z-0 rounded-(--radius) bg-molten"
                      transition={{ duration: 0.45, ease: EASE }}
                    />
                  ) : null}
                  <span className="relative">{t(`tabs.${tb.id}.label`)}</span>
                </TabsTrigger>
              ))}
            </LayoutGroup>
          </TabsList>
        </div>

        <TabsContent value={tab} className="mt-10">
          <ul className="grid grid-cols-2 gap-2.5 sm:gap-4 lg:grid-cols-4">
            <AnimatePresence mode="popLayout" initial={false}>
              {current.items.map((slug, i) => (
                <motion.li
                  key={slug}
                  layout
                  className="min-w-0"
                  initial={{ opacity: 0, y: 24 }}
                  animate={{ opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE, delay: i * 0.035 } }}
                  exit={{ opacity: 0, transition: { duration: 0.15 } }}
                  transition={{ layout: { duration: 0.45, ease: EASE } }}
                >
                  <ProductTile p={products[slug]} />
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        </TabsContent>

        {current.viewAll ? (
          <div className="mt-8 flex justify-end">
            <Link
              href={current.viewAll}
              className="group inline-flex items-center gap-2 rounded-(--radius) py-2 text-body font-medium text-gold hover:underline hover:underline-offset-4"
            >
              {t("viewAll", { name: t(`tabs.${current.id}.label`) })}
              <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1 rtl:group-hover:-translate-x-1" aria-hidden="true" />
            </Link>
          </div>
        ) : null}
      </Tabs>
    </section>
  );
}
