"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useLocale, useTranslations } from "next-intl";
import { ArrowUp } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/data/types";
import { productHref } from "@/lib/product-utils";
import { ProductImage } from "@/components/shop/ProductImage";
import { cn } from "cn";

/**
 * A pinned, scroll-driven showcase: the section is one screen tall per product, its stage sticks to the viewport, and
 * scrolling steps through the products (the photo card, a giant ghosted name behind it, and the caption all change).
 * Under reduced motion it is a plain stack, one product per screen.
 */
export function AboutSpotlight({ products }: { products: Product[] }) {
  const t = useTranslations("store.about");
  const locale = useLocale() as "en" | "ar";
  const reduced = useReducedMotion();
  const section = useRef<HTMLElement>(null);
  const [index, setIndex] = useState(0);
  const total = products.length;

  useEffect(() => {
    if (reduced) return;
    const onScroll = () => {
      const el = section.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const run = el.offsetHeight - window.innerHeight;
      const progress = Math.min(Math.max(-r.top / Math.max(run, 1), 0), 0.999);
      setIndex(Math.floor(progress * total));
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [reduced, total]);

  if (!total) return null;

  if (reduced) {
    return (
      <section aria-label={t("spotlightLabel")} className="bg-void">
        {products.map((p, i) => (
          <Stage key={p.slug} p={p} i={i} total={total} locale={locale} />
        ))}
      </section>
    );
  }

  const p = products[index];
  return (
    <section ref={section} aria-label={t("spotlightLabel")} className="relative bg-void" style={{ height: `${total * 100}svh` }}>
      <div className="sticky top-[var(--nav-h)] h-[calc(100svh-var(--nav-h))] overflow-hidden">
        <AnimatePresence mode="wait">
          <motion.div key={p.slug} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }} className="absolute inset-0">
            <Stage p={p} i={index} total={total} locale={locale} animated />
          </motion.div>
        </AnimatePresence>
        {/* progress dots */}
        <ol aria-hidden="true" className="absolute end-10 top-1/2 hidden -translate-y-1/2 flex-col items-center gap-3 md:flex">
          {products.map((x, i) => (
            <li key={x.slug} className={cn("w-1 rounded-full transition-all duration-300", i === index ? "h-6 bg-accent-blue" : "h-1 bg-soft/50")} />
          ))}
        </ol>
        <p className="absolute end-10 bottom-8 hidden items-center gap-3 font-mono text-[11px] tracking-[0.3em] text-soft uppercase md:flex">
          {t("scroll")}
          <span className="grid size-10 place-items-center rounded-full border border-surface-3">
            <ArrowUp className="size-4 rotate-180" aria-hidden="true" />
          </span>
        </p>
      </div>
    </section>
  );
}

function Stage({ p, i, total, locale, animated }: { p: Product; i: number; total: number; locale: "en" | "ar"; animated?: boolean }) {
  const t = useTranslations("store.about");
  const caption = p.summary[locale] || p.name;
  return (
    <div className={cn("relative flex flex-col justify-end overflow-hidden px-5 pb-10 sm:px-10 sm:pb-14", animated ? "h-full" : "min-h-svh")}>
      <div aria-hidden="true" className="absolute inset-x-0 top-1/2 -translate-y-1/2 overflow-hidden text-center font-display text-[22vw] leading-none font-black whitespace-nowrap text-white/[0.04] uppercase">
        {p.name.split(" ").slice(-2).join(" ")}
      </div>
      <div aria-hidden="true" className="absolute top-1/2 left-1/2 size-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-brand/15 blur-[120px]" />
      <Link
        href={productHref(p.slug)}
        aria-label={`${t("view")}: ${p.name}`}
        className="force-dark absolute top-[42%] left-1/2 aspect-square w-[min(72vw,430px)] -translate-x-1/2 -translate-y-1/2 overflow-hidden rounded-3xl border border-white/10 shadow-[0_40px_90px_-30px_rgb(0_0_0/0.9)] transition-transform duration-500 hover:scale-[1.02] motion-reduce:hover:scale-100"
      >
        {p.images[0] ? <ProductImage src={p.images[0]} alt="" fill sizes="430px" className="absolute inset-0" imageClassName="object-cover" /> : null}
      </Link>
      <div className="relative">
        <p className="font-mono text-xs font-bold tracking-[0.3em] text-accent-blue uppercase">{t("spotlight", { n: String(i + 1).padStart(2, "0"), total: String(total).padStart(2, "0") })}</p>
        <h2 className="product-name mt-3 font-display text-[clamp(1.6rem,4.6vw,3.4rem)] leading-[1.05] font-black text-white uppercase">{p.name}</h2>
        <p className="mt-3 max-w-2xl font-mono text-xs tracking-[0.2em] text-white/60 uppercase" dir="auto">
          {caption}
        </p>
      </div>
    </div>
  );
}
