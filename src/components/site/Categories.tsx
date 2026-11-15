"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import FlipCard from "@/components/reactbits/FlipCard";
import { ThemedImage } from "@/components/theme/ThemedImage";
import { homeDepartments } from "@/data/site";
import { categoryHref, productHref, productsIn } from "@/lib/catalog";
import { useFormat } from "@/lib/format";
import { Reveal, RevealItem } from "./Reveal";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

/**
 * Links inside a flip card must not flip it: they stop the card's pointer and key handlers,
 * so a click or Enter on a link always navigates.
 */
const stay = {
  onPointerDown: (e: React.PointerEvent) => e.stopPropagation(),
  onKeyDown: (e: React.KeyboardEvent) => e.stopPropagation(),
};

function useCardHeight() {
  const [h, setH] = useState(400);
  useEffect(() => {
    const set = () => setH(window.innerWidth < 640 ? 260 : window.innerWidth < 1024 ? 340 : 380);
    set();
    window.addEventListener("resize", set);
    return () => window.removeEventListener("resize", set);
  }, []);
  return h;
}

/** All twelve departments as cards: the front shows the category, flip (tap, drag or Enter) to see what's in it. */
export function Categories() {
  const height = useCardHeight();
  const t = useTranslations("catSection");
  const c = useCatalogText();
  const { egp } = useFormat();
  return (
    <section id="categories" aria-labelledby="categories-title" className="frame mx-auto max-w-[1552px] pt-(--section-gap)">
      <Reveal className="grid grid-cols-1 items-end gap-x-6 gap-y-5 lg:grid-cols-12">
        <RevealItem as="h2" id="categories-title" className="display text-head text-ink lg:col-span-7">
          {t.rich("title", { br: () => <br /> })}
        </RevealItem>
        <RevealItem as="p" className="max-w-[44ch] text-body text-ink lg:col-span-5 lg:justify-self-end">
          {t("lead")} <span className="text-soft">{t("flipHint")}</span>
        </RevealItem>
      </Reveal>

      <Reveal as="ul" amount={0.05} className="mt-12 grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
        {homeDepartments.map((dep) => {
          const picks = productsIn(dep.slug).slice(0, 2);
          const isRender = dep.image.endsWith(".png");
          const name = c.catName(dep.slug, dep.name);
          const tagline = c.catTagline(dep.slug, dep.tagline);
          return (
            <RevealItem as="li" key={dep.slug} className="min-w-0">
              <FlipCard
                className="cat-flip"
                ariaLabel={t("flipLabel", { name })}
                width={320}
                height={height}
                radius={20}
                background="var(--surface-1)"
                color="var(--ink)"
                tiltMax={10}
                glareOpacity={0.18}
                hoverScale={1.03}
                shadowOpacity={0.55}
                front={
                  <div className="force-dark relative h-full w-full bg-void">
                    <ThemedImage
                      src={dep.image}
                      srcLight={dep.imageLight}
                      alt=""
                      fill
                      sizes="(max-width: 640px) 46vw, (max-width: 1024px) 31vw, 24vw"
                      className={cn(isRender ? "object-contain p-[10%]" : "object-cover", dep.imageClassName)}
                      draggable={false}
                    />
                    <div aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/90 via-black/30 to-transparent" />
                    <div className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-2 p-3 sm:p-5">
                      <div className="min-w-0">
                        <h3 className="text-body leading-tight font-semibold text-ink font-stretch-112% sm:text-lead">{name}</h3>
                        <p className="mt-1 hidden text-small text-soft sm:block">{tagline}</p>
                      </div>
                      <span aria-hidden="true" className="grid size-8 shrink-0 place-items-center rounded-full bg-line/10 text-gold sm:size-9">
                        <RefreshCw className="size-4" />
                      </span>
                    </div>
                  </div>
                }
                back={
                  <div className="relative flex h-full flex-col p-3 sm:p-5">
                    <div aria-hidden="true" className="cat-flip__glow" />
                    <p className="text-[12px] font-bold tracking-[0.08em] text-gold uppercase">{tagline}</p>
                    <h3 className="mt-1.5 text-body leading-tight font-semibold text-ink font-stretch-112% sm:text-lead">{name}</h3>
                    {picks.length ? (
                      <ul className="mt-3 grid min-w-0 grid-cols-1 gap-2 max-sm:hidden">
                        {picks.map((p) => {
                          return (
                            <li key={p.slug} className="min-w-0">
                              <Link
                                href={productHref(p.slug)}
                                {...stay}
                                className="flex w-full min-w-0 items-center gap-3 overflow-hidden rounded-xl bg-line/4 p-2 transition-colors hover:bg-line/9"
                              >
                                {p.images[0] ? (
                                  <ProductImage src={p.images[0]} alt="" width={44} height={44} className="size-11 shrink-0 rounded-lg" draggable={false} />
                                ) : (
                                  <span aria-hidden="true" className="size-11 shrink-0 rounded-lg bg-surface-3" />
                                )}
                                <span className="min-w-0 flex-1">
                                  <span className="product-name block truncate text-small font-medium text-ink rtl:text-right" dir="auto">
                                    {p.name}
                                  </span>
                                  <span className="figure block text-small text-gold">{egp(p.price)}</span>
                                </span>
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    ) : (
                      <p className="mt-3 text-small text-soft max-sm:hidden">{t("empty")}</p>
                    )}
                    <Link
                      href={categoryHref(dep.slug)}
                      {...stay}
                      className="chamfer mt-auto flex h-10 items-center justify-between gap-2 bg-molten px-3 text-small font-semibold text-on-molten transition-colors hover:bg-amber sm:h-11 sm:px-4"
                    >
                      {t("shop", { name })}
                      <ArrowUpRight className="size-4 shrink-0" aria-hidden="true" />
                    </Link>
                  </div>
                }
              />
            </RevealItem>
          );
        })}
      </Reveal>
    </section>
  );
}
