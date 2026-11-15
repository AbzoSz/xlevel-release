"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, X } from "lucide-react";
import { loadFullCatalog, products } from "@/lib/catalog";
import { compareBySlug, compareHref } from "@/lib/compare";
import { MAX_COMPARE, useCompare } from "@/lib/stores";
import { ProductImage } from "@/components/shop/ProductImage";

/**
 * The floating compare tray: what you've picked (max four, one department), and the way to the comparison. It reads
 * the catalogue, so CompareTray loads it only once something is picked; `status` is the last announcement.
 */
export function CompareTrayPanel({ status }: { status: string }) {
  const cmp = useCompare();
  const t = useTranslations("tray");
  const tc = useTranslations("compare.cats");
  const pathname = usePathname();
  // clearing is immediate, with a few seconds to take it back
  const [cleared, setCleared] = useState<{ cat: string; ids: string[] } | null>(null);
  useEffect(() => {
    if (!cleared) return;
    const t = window.setTimeout(() => setCleared(null), 7000);
    return () => window.clearTimeout(t);
  }, [cleared]);

  const cat = compareBySlug(cmp.cat ?? "");
  // category and product pages don't ship the catalogue to the browser; fetch it when the tray holds parts it lacks
  const [, setLoaded] = useState(0);
  const missing = cmp.ids.some((id) => !products[id]);
  useEffect(() => {
    if (missing) void loadFullCatalog().then(() => setLoaded((n) => n + 1));
  }, [missing]);
  const picked = cmp.ids.map((id) => products[id]).filter(Boolean);
  const shown = picked.length > 0 && !!cat && pathname !== "/compare" && pathname !== "/build";

  return (
    <AnimatePresence>
      {cleared && !shown ? (
        <motion.div
          key="undo"
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed start-4 bottom-4 z-40 flex items-center gap-3 rounded-(--radius) bg-surface-2/95 py-2 ps-4 pe-2 text-small text-ink shadow-(--shadow-float) ring-1 ring-line/[0.06] backdrop-blur-xl sm:start-1/2 sm:-translate-x-1/2 rtl:sm:translate-x-1/2"
        >
          {t("cleared")}
          <button
            type="button"
            onClick={() => {
              cmp.replace(cleared.cat, cleared.ids);
              setCleared(null);
            }}
            className="min-h-10 rounded-(--radius) px-3 font-semibold text-gold hover:bg-surface-3 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          >
            {t("undo")}
          </button>
        </motion.div>
      ) : null}
      {shown ? (
        <motion.aside
          key="tray"
          aria-label={t("region")}
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: 24 }}
          transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          className="fixed start-4 bottom-4 z-40 w-[min(560px,calc(100vw-104px))] rounded-(--radius) bg-surface-2/95 p-3 shadow-(--shadow-float) ring-1 ring-line/[0.06] backdrop-blur-xl sm:start-1/2 sm:-translate-x-1/2 rtl:sm:translate-x-1/2"
        >
          {status ? <p className="mb-2 px-1 text-small text-gold">{status}</p> : null}
          <div className="flex items-center gap-3">
            <ul className="flex min-w-0 flex-1 gap-2" aria-label={t("picked", { count: picked.length, max: MAX_COMPARE, cats: tc(`${cat.key}.plural`) })}>
              {Array.from({ length: MAX_COMPARE }, (_, i) => {
                const p = picked[i];
                return (
                  <li key={p?.slug ?? `empty-${i}`} className="relative size-12 shrink-0 max-[420px]:size-10">
                    {p ? (
                      <>
                        <ProductImage src={p.images[0]} alt={p.name} fill sizes="48px" className="absolute inset-0 rounded-(--radius)" />
                        <button
                          type="button"
                          onClick={() => cmp.toggle(p.slug, p.category)}
                          aria-label={t("remove", { name: p.name })}
                          className="absolute -end-1.5 -top-1.5 grid size-6 place-items-center rounded-full bg-void text-ink ring-1 ring-line/20 hover:bg-ember focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                        >
                          <X className="size-3.5" aria-hidden="true" />
                        </button>
                      </>
                    ) : (
                      <span aria-hidden="true" className="block size-full rounded-(--radius) border border-dashed border-line/15" />
                    )}
                  </li>
                );
              })}
            </ul>
            <div className="flex shrink-0 items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  const prev = { cat: cmp.cat!, ids: cmp.ids };
                  cmp.clear();
                  setCleared(prev);
                }}
                className="hidden min-h-11 rounded-(--radius) px-3 text-small text-soft hover:text-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none sm:block"
              >
                {t("clear")}
              </button>
              <Link
                href={compareHref(cat.key, cmp.ids)}
                className="chamfer inline-flex h-11 items-center gap-2 bg-molten px-4 text-small font-semibold text-on-molten transition-colors hover:bg-amber focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-surface-2 focus-visible:outline-none"
              >
                {t("go")}
                <span className="tabular-nums">({picked.length})</span>
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}
