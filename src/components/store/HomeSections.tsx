"use client";

import { useId, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { ArrowRight, Award, BadgePercent, Check, Flame, Headset, ShieldCheck, Sparkles, Star, Truck, Wrench, Zap } from "lucide-react";
import type { Product } from "@/data/types";
import { brands } from "@/data/site";
import { categoryHref, discountOf, productHref } from "@/lib/product-utils";
import { useFormat } from "@/lib/format";
import { ProductImage } from "@/components/shop/ProductImage";
import { CATEGORY_ICONS, CATEGORY_TINTS } from "./category-icons";
import { ProductRail } from "./ProductRail";
import { SectionHeading } from "./SectionHeading";
import { cn } from "cn";

const container = "mx-auto max-w-[1440px] px-5 sm:px-6 lg:px-10";

/* ---------- trusted brands: wordmarks scrolling past ---------- */

export function BrandMarquee() {
  const t = useTranslations("store");
  const row = (hidden: boolean) =>
    brands.map((b) => (
      <li key={`${hidden}-${b}`} aria-hidden={hidden || undefined} className="px-8 font-display text-xl font-extrabold tracking-[0.04em] whitespace-nowrap text-soft/55 transition-colors hover:text-ink sm:px-10 sm:text-2xl">
        {b}
      </li>
    ));
  return (
    <section aria-label={t("brands")} className="border-b border-surface-3 bg-surface-1/40">
      <div className={cn(container, "flex items-center gap-6 py-6 sm:py-7")}>
        <p className="hidden shrink-0 font-heading text-xs font-bold tracking-[0.3em] text-brand uppercase md:block">{t("brands")}</p>
        <div className="marquee-pause marquee-fade min-w-0 flex-1 overflow-hidden">
          <ul className="marquee items-center" style={{ "--marquee-dur": "35s" } as React.CSSProperties}>
            {row(false)}
            {row(true)}
          </ul>
        </div>
      </div>
    </section>
  );
}

/* ---------- shop by category ---------- */

export function CategoryTiles({ slugs }: { slugs: string[] }) {
  const t = useTranslations("store.categories");
  const c = useCatalogText();
  return (
    <section aria-labelledby="cats-title" className="py-12 sm:py-16">
      <div className={container}>
        <SectionHeading id="cats-title" eyebrow={t("eyebrow")} title={t("title")} />
        <ul className="no-scrollbar -mx-5 mt-8 flex gap-3 overflow-x-auto px-5 pb-2 sm:mx-0 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-0 md:grid-cols-6 xl:grid-cols-13">
          {slugs.map((slug) => {
            const Icon = CATEGORY_ICONS[slug];
            return (
              <li key={slug} className="w-[104px] shrink-0 sm:w-auto">
                <Link
                  href={categoryHref(slug)}
                  className="card-surface glow-border group flex h-full flex-col items-center gap-3 rounded-2xl px-2 pt-4 pb-4 text-center transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0"
                >
                  <span className="rounded-full p-[3px] ring-1 ring-white/10">
                    <span className={cn("grid size-[60px] place-items-center rounded-full bg-gradient-to-br text-white shadow-[inset_0_2px_6px_rgb(255_255_255/0.25),0_10px_24px_-10px_rgb(0_0_0/0.8)] transition-transform duration-300 group-hover:scale-105", CATEGORY_TINTS[slug])}>
                      <Icon className="size-6" aria-hidden="true" />
                    </span>
                  </span>
                  <span className="font-heading text-[13px] leading-tight font-bold text-ink">{c.catName(slug, slug)}</span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

/* ---------- our products: three collections behind tabs ---------- */

const TAB_ICONS = { featured: Star, best: Flame, latest: Sparkles } as const;
export type ShowcaseTab = { id: keyof typeof TAB_ICONS; products: Product[] };

export function ProductsShowcase({ tabs }: { tabs: ShowcaseTab[] }) {
  const t = useTranslations("store.products");
  const [active, setActive] = useState(tabs[0]?.id);
  const base = useId();
  const current = tabs.find((x) => x.id === active) ?? tabs[0];
  if (!current) return null;
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = tabs[(i + dir * (rtl ? -1 : 1) + tabs.length) % tabs.length];
    setActive(next.id);
    document.getElementById(`${base}-tab-${next.id}`)?.focus();
  };
  return (
    <section aria-labelledby="products-title" className="py-12 sm:py-16">
      <div className={container}>
        <SectionHeading
          id="products-title"
          eyebrow={t("eyebrow")}
          title={t("title")}
          lead={t("lead")}
          action={
            <div role="tablist" aria-label={t("tabsLabel")} className="no-scrollbar flex max-w-full gap-1 overflow-x-auto rounded-full border border-surface-3 bg-surface-1 p-1">
              {tabs.map((tab, i) => {
                const Icon = TAB_ICONS[tab.id];
                const on = tab.id === current.id;
                return (
                  <button
                    key={tab.id}
                    id={`${base}-tab-${tab.id}`}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-controls={`${base}-panel`}
                    tabIndex={on ? 0 : -1}
                    onClick={() => setActive(tab.id)}
                    onKeyDown={(e) => onKey(e, i)}
                    className={cn(
                      "inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full px-5 font-heading text-sm font-bold tracking-[0.04em] uppercase transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand",
                      on ? "bg-gradient-to-r from-brand to-brand-2 text-[#0a0a0a] shadow-[0_8px_22px_-10px_var(--brand-glow)]" : "text-soft hover:text-ink"
                    )}
                  >
                    <Icon className="size-4" aria-hidden="true" />
                    {t(`tabs.${tab.id}`)}
                  </button>
                );
              })}
            </div>
          }
        />
        <div id={`${base}-panel`} role="tabpanel" aria-labelledby={`${base}-tab-${current.id}`} className="mt-8">
          <ProductRail key={current.id} products={current.products} label={t(`tabs.${current.id}`)} />
        </div>
      </div>
    </section>
  );
}

/* ---------- hot deals: the biggest saving up front, the next ones beside it ---------- */

export function HotDeals({ deals }: { deals: Product[] }) {
  const t = useTranslations("store.deals");
  const c = useCatalogText();
  const locale = useLocale() as "en" | "ar";
  const { egp } = useFormat();
  const [lead, ...rest] = deals;
  return (
    <section aria-labelledby="deals-title" className="py-12 sm:py-16">
      <div className={container}>
        <SectionHeading id="deals-title" eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} action={{ href: "/offers", label: t("viewAll") }} />
        {!lead ? (
          <p className="card-surface mt-8 rounded-3xl p-8 text-soft">{t("none")}</p>
        ) : (
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.45fr_1fr]">
            <article className="shine-border relative isolate overflow-hidden rounded-3xl border border-surface-3 bg-[radial-gradient(120%_90%_at_0%_0%,rgb(var(--rgb-heat)/0.16),transparent_55%),linear-gradient(180deg,var(--surface-1),var(--ground))] p-6 sm:p-10">
              <div className="grid items-center gap-8 md:grid-cols-[1.1fr_1fr]">
                <div>
                  <p className="inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11px] font-extrabold tracking-[0.12em] text-brand uppercase">
                    <Zap className="size-3.5" aria-hidden="true" />
                    {t("limited")}
                  </p>
                  <h3 className="mt-5 font-display text-[clamp(1.5rem,3.2vw,2.35rem)] leading-[1.12] font-extrabold text-ink uppercase">
                    {discountOf(lead) > 0 ? t("headline", { percent: discountOf(lead), name: lead.name }) : lead.name}
                  </h3>
                  {lead.summary[locale] ? <p className="mt-4 max-w-[42ch] text-soft">{lead.summary[locale]}</p> : null}
                  <p className="mt-6 flex flex-wrap items-baseline gap-x-3">
                    <span className="font-display text-3xl font-black text-brand">{egp(lead.price)}</span>
                    {lead.oldPrice ? <span className="text-soft line-through">{egp(lead.oldPrice)}</span> : null}
                  </p>
                  {lead.oldPrice ? (
                    <p className="mt-3 inline-flex rounded-full bg-success/12 px-3 py-1 text-sm font-bold text-success">{t("youSave", { amount: egp(lead.oldPrice - lead.price) })}</p>
                  ) : null}
                  <div className="mt-7">
                    <Link href={productHref(lead.slug)} className="btn-primary">
                      {t("grab")}
                      <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
                <div className="relative">
                  {discountOf(lead) > 0 ? (
                  <span className="absolute -end-2 -top-4 z-10 grid size-20 rotate-12 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-center font-display leading-none text-[#0a0a0a] shadow-[0_12px_30px_-10px_var(--brand-glow)] sm:size-24">
                    <span>
                      <span className="block text-xl font-black sm:text-2xl">-{discountOf(lead)}%</span>
                      <span className="block text-[10px] font-bold tracking-[0.1em] uppercase">{t("offer")}</span>
                    </span>
                  </span>
                  ) : null}
                  <div className="force-dark relative aspect-[4/3] overflow-hidden rounded-2xl border border-surface-3">
                    {lead.images[0] ? <ProductImage src={lead.images[0]} alt="" fill sizes="(max-width: 768px) 90vw, 30vw" className="absolute inset-0" /> : null}
                  </div>
                </div>
              </div>
            </article>

            <div className="flex flex-col gap-4">
              <p className="flex items-center gap-2 font-heading text-sm font-bold tracking-[0.14em] text-brand uppercase">
                <Flame className="size-4" aria-hidden="true" />
                {t("more")}
              </p>
              <ul className="grid gap-4">
                {rest.slice(0, 3).map((p) => (
                  <li key={p.slug}>
                    <Link href={productHref(p.slug)} className="card-surface glow-border group flex items-center gap-4 rounded-2xl p-3 transition-transform duration-300 hover:-translate-y-0.5 motion-reduce:hover:translate-y-0">
                      <span className="force-dark relative size-24 shrink-0 overflow-hidden rounded-xl">
                        {p.images[0] ? <ProductImage src={p.images[0]} alt="" fill sizes="96px" className="absolute inset-0" /> : null}
                        {discountOf(p) > 0 ? (
                          <span className="absolute start-1.5 top-1.5 rounded-full bg-[#ff4d5e] px-1.5 py-0.5 text-[10px] font-extrabold text-white">-{discountOf(p)}%</span>
                        ) : null}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-[11px] font-bold tracking-[0.1em] text-soft uppercase">{c.brand(p)}</span>
                        <span className="product-name mt-0.5 block truncate font-heading text-base font-bold text-ink group-hover:text-brand">{p.name}</span>
                        <span className="mt-1 flex flex-wrap items-baseline gap-x-2">
                          <span className="font-display text-lg font-extrabold text-brand">{egp(p.price)}</span>
                          {p.oldPrice ? <span className="text-xs text-soft line-through">{egp(p.oldPrice)}</span> : null}
                        </span>
                        {p.oldPrice ? <span className="block text-xs font-bold text-success">{t("youSave", { amount: egp(p.oldPrice - p.price) })}</span> : null}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <Link
                href="/offers"
                className="mt-auto flex min-h-12 items-center justify-center gap-2 rounded-2xl border border-dashed border-surface-3 text-sm font-bold text-brand transition-colors hover:border-brand/60"
              >
                {t("viewAll")}
                <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
              </Link>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/* ---------- PC components rail ---------- */

export function ComponentsSection({ products }: { products: Product[] }) {
  const t = useTranslations("store.components");
  const ts = useTranslations("store");
  return (
    <section aria-labelledby="components-title" className="py-12 sm:py-16">
      <div className={container}>
        <SectionHeading id="components-title" eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} action={{ href: categoryHref("pc-components"), label: ts("viewAll") }} />
        <ProductRail products={products} label={t("title")} className="mt-8" />
      </div>
    </section>
  );
}

/* ---------- why X Level: the build service large, the five promises around it ---------- */

const PROMISES = [
  { key: "warranty", Icon: ShieldCheck },
  { key: "delivery", Icon: Truck },
  { key: "pricing", Icon: BadgePercent },
  { key: "support", Icon: Headset },
] as const;

function Tile({ n, Icon, title, body, className }: { n: string; Icon: typeof Wrench; title: string; body: string; className?: string }) {
  return (
    <div className={cn("card-surface spot-card group rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0", className)}>
      <span aria-hidden="true" className="absolute end-7 top-6 font-display text-4xl font-black text-ink/[0.07] transition-colors duration-300 group-hover:text-brand/25">
        {n}
      </span>
      <TileIcon Icon={Icon} />
      <h3 className="mt-8 font-heading text-lg font-bold text-ink transition-colors duration-300 group-hover:text-brand">{title}</h3>
      <p className="mt-2.5 max-w-[42ch] text-sm leading-relaxed text-soft">{body}</p>
    </div>
  );
}

/** The icon chip: on hover it glows, tips and grows a little. */
function TileIcon({ Icon, large }: { Icon: typeof Wrench; large?: boolean }) {
  return (
    <span className={cn("relative grid place-items-center", large ? "size-16" : "size-12")}>
      <span aria-hidden="true" className={cn("absolute inset-0 bg-brand/30 opacity-0 blur-xl transition-opacity duration-500 group-hover:opacity-100", large ? "rounded-2xl" : "rounded-xl")} />
      <span
        className={cn(
          "relative grid size-full place-items-center border border-brand/20 bg-gradient-to-br from-brand/20 to-brand-2/5 text-brand transition-transform duration-500 group-hover:scale-110 group-hover:-rotate-6 motion-reduce:transition-none motion-reduce:group-hover:transform-none",
          large ? "rounded-2xl" : "rounded-xl"
        )}
      >
        <Icon className={large ? "size-7" : "size-5"} aria-hidden="true" />
      </span>
    </span>
  );
}

/** Points every card's spotlight at the pointer (the cards read it as --mx/--my). */
function trackSpot(e: React.PointerEvent<HTMLElement>) {
  const card = (e.target as HTMLElement).closest<HTMLElement>(".spot-card");
  if (!card) return;
  const r = card.getBoundingClientRect();
  card.style.setProperty("--mx", `${e.clientX - r.left}px`);
  card.style.setProperty("--my", `${e.clientY - r.top}px`);
}

export function WhyXLevel() {
  const t = useTranslations("store.why");
  return (
    <section aria-labelledby="why-title" className="relative overflow-hidden border-y border-surface-3 bg-surface-1/40 py-16 sm:py-24">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10 opacity-60" />
      <div aria-hidden="true" className="absolute inset-x-0 top-0 -z-10 mx-auto h-64 max-w-3xl rounded-full bg-brand/10 blur-[120px]" />
      <div className={container}>
        <SectionHeading id="why-title" eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} center />
        <div onPointerMove={trackSpot} className="mt-12 grid gap-5 md:grid-cols-2 lg:grid-cols-4">
          <div className="card-surface spot-card group rounded-3xl p-7 transition-transform duration-300 hover:-translate-y-1 motion-reduce:hover:translate-y-0 md:col-span-2 lg:row-span-2">
            <span aria-hidden="true" className="absolute end-7 top-6 font-display text-5xl font-black text-ink/[0.07] transition-colors duration-300 group-hover:text-brand/25">
              01
            </span>
            <TileIcon Icon={Wrench} large />
            <h3 className="mt-8 font-display text-[clamp(1.4rem,2.6vw,2rem)] font-extrabold text-ink uppercase">{t("build.title")}</h3>
            <p className="mt-3 max-w-[48ch] text-soft">{t("build.body")}</p>
            <ol className="mt-8 grid gap-3">
              {(["checked", "assembled", "tested", "packed"] as const).map((step, i) => (
                <li key={step} className="flex items-center gap-3 rounded-xl border border-surface-3 bg-ground/40 px-4 py-3.5 transition-[border-color,transform] duration-300 hover:translate-x-1 hover:border-brand/40 motion-reduce:hover:translate-x-0 rtl:hover:-translate-x-1">
                  <span className="grid size-7 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-[#0a0a0a]">
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                  </span>
                  <span className="flex-1 text-sm font-semibold text-ink">{t(`build.steps.${step}`)}</span>
                  <span aria-hidden="true" className="font-mono text-[11px] text-soft">
                    0{i + 1}
                  </span>
                </li>
              ))}
            </ol>
            <div aria-hidden="true" className="mt-8 h-1.5 overflow-hidden rounded-full bg-surface-3">
              <div className="hud-bar h-full w-full rounded-full bg-gradient-to-r from-brand to-brand-2" />
            </div>
          </div>
          {PROMISES.map(({ key, Icon }, i) => (
            <Tile key={key} n={`0${i + 2}`} Icon={Icon} title={t(`items.${key}.title`)} body={t(`items.${key}.body`)} />
          ))}
          <Tile n="06" Icon={Award} title={t("items.trust.title")} body={t("items.trust.body")} className="md:col-span-2 lg:col-span-4" />
        </div>
      </div>
    </section>
  );
}
