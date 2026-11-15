"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Link, useRouter } from "@/i18n/navigation";
import { AnimatePresence, motion } from "motion/react";
import { Check, ExternalLink, Plus, X } from "lucide-react";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Plot } from "@/components/ui/hairline-lazy";
import type { Product } from "@/data/types";
import { productHref, products, productsIn } from "@/lib/catalog";
import { compareByKey, compareCategories, compareHref, type CompareKey } from "@/lib/compare";
import { CPU_METRICS, GPU_INDEX, GPU_RES, perfOf, rank, sourcesFor, specTable, summarise } from "@/lib/compare-rows";
import { MAX_COMPARE, useCompare } from "@/lib/stores";
import { useFormat } from "@/lib/format";
import dynamic from "next/dynamic";
import { shortName } from "@/lib/compare-rows";

/* the charts (recharts and the radar) load in their own chunk, after the picker and the summary are on screen */
const chartBox = () => <div className="mt-2 h-40 rounded-(--radius) bg-surface-1" aria-hidden="true" />;
const PerfBars = dynamic(() => import("./PerfBars").then((m) => m.PerfBars), { loading: chartBox });
const RadarCompare = dynamic(() => import("./RadarCompare").then((m) => m.RadarCompare), { loading: () => <div className="aspect-[16/9] rounded-(--radius) bg-surface-1" aria-hidden="true" /> });
import { useCatalogText } from "@/i18n/catalog-text";
import { Bidi } from "@/i18n/Bidi";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

const ease = [0.16, 1, 0.3, 1] as const;

export function CompareView() {
  const t = useTranslations("compare");
  const sp = useSearchParams();
  const router = useRouter();
  const tray = useCompare();

  const cat = compareByKey(sp.get("cat"));
  const ids = useMemo(() => {
    if (!cat) return [];
    const raw = (sp.get("ids") ?? "").split(",").filter(Boolean);
    return [...new Set(raw)].filter((id) => products[id]?.category === cat.slug).slice(0, MAX_COMPARE);
  }, [sp, cat]);
  const items = ids.map((id) => products[id]);

  const go = (key: string, next: string[]) => router.replace(compareHref(key, next), { scroll: false });

  // arriving without a category: pick up what's in the tray
  useEffect(() => {
    if (sp.get("cat")) return;
    const fromTray = compareCategories.find((c) => c.slug === tray.cat);
    if (fromTray && tray.ids.length) go(fromTray.key, tray.ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only on arrival
  }, []);

  // the URL is the source of truth; keep the floating tray in step with it
  useEffect(() => {
    if (!cat) return;
    if (tray.cat !== cat.slug || tray.ids.join() !== ids.join()) tray.replace(cat.slug, ids);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- tray methods are stable enough; compare by value
  }, [cat?.slug, ids.join()]);

  return (
    <div className="mt-8">
      <section aria-labelledby="step-cat">
        <h2 id="step-cat" className="text-small font-semibold text-soft">
          {t("step1")}
        </h2>
        <div role="group" aria-labelledby="step-cat" className="mt-3 flex flex-wrap gap-1.5">
          {compareCategories.map((c) => {
            const on = c.key === cat?.key;
            return (
              <button
                key={c.key}
                type="button"
                aria-pressed={on}
                onClick={() => !on && go(c.key, [])}
                className={cn(
                  "inline-flex min-h-11 items-center gap-2 rounded-(--radius) px-4 text-small font-medium transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  on ? "bg-ink text-ground" : "bg-surface-2 text-ink hover:bg-surface-3"
                )}
              >
                {t(`cats.${c.key}.label`)}
                <span className={cn("tabular-nums", on ? "text-ground/60" : "text-soft")}>{productsIn(c.slug).length}</span>
              </button>
            );
          })}
        </div>
      </section>

      {cat ? (
        <section aria-labelledby="step-pick" className="mt-8">
          <h2 id="step-pick" className="text-small font-semibold text-soft">
            {t("step2", { max: MAX_COMPARE, cats: t(`cats.${cat.key}.plural`) })}
          </h2>
          <ul className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
            <AnimatePresence initial={false} mode="popLayout">
              {items.map((p) => (
                <motion.li key={p.slug} layout initial={{ opacity: 0, scale: 0.96 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }} transition={{ duration: 0.3, ease }}>
                  <PickedCard p={p} onRemove={() => go(cat.key, ids.filter((i) => i !== p.slug))} />
                </motion.li>
              ))}
              {items.length < MAX_COMPARE ? (
                <motion.li key="add" layout transition={{ duration: 0.3, ease }}>
                  <Picker catSlug={cat.slug} catKey={cat.key} picked={ids} onPick={(slug) => go(cat.key, [...ids, slug])} />
                </motion.li>
              ) : null}
            </AnimatePresence>
          </ul>
        </section>
      ) : null}

      {cat && items.length >= 2 ? <Results catKey={cat.key} items={items} /> : <EmptyState hasCat={!!cat} count={items.length} />}
    </div>
  );
}

function PickedCard({ p, onRemove }: { p: Product; onRemove: () => void }) {
  const t = useTranslations("compare");
  const { egp } = useFormat();
  return (
    <div className="relative flex h-full flex-col rounded-(--radius) bg-surface-1 p-3">
      <div className="relative aspect-square overflow-hidden rounded-(--radius) bg-void">
        <ProductImage src={p.images[0]} alt="" fill sizes="(max-width: 768px) 45vw, 22vw" className="absolute inset-0" />
      </div>
      <Link href={productHref(p.slug)} dir="auto" className="product-name mt-3 line-clamp-2 text-small leading-snug font-medium text-ink hover:text-gold rtl:text-right">
        {p.name}
      </Link>
      <p className="figure mt-1 text-small text-gold">{egp(p.price)}</p>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t("remove", { name: p.name })}
        className="absolute end-4 top-4 grid size-9 place-items-center rounded-full bg-void/85 text-ink ring-1 ring-line/15 hover:bg-ember focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
      >
        <X className="size-4" aria-hidden="true" />
      </button>
    </div>
  );
}

/** Searchable product picker for the chosen category. */
function Picker({ catSlug, catKey, picked, onPick }: { catSlug: string; catKey: CompareKey; picked: string[]; onPick: (slug: string) => void }) {
  const t = useTranslations("compare");
  const { egp } = useFormat();
  const one = t(`cats.${catKey}.one`);
  const plural = t(`cats.${catKey}.plural`);
  const [open, setOpen] = useState(false);
  const options = productsIn(catSlug);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <button
            type="button"
            className="flex aspect-[1/1.25] h-full min-h-48 w-full flex-col items-center justify-center gap-3 rounded-(--radius) border border-dashed border-line/15 text-small font-medium text-ink transition-colors hover:border-molten/60 hover:bg-surface-1 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none data-popup-open:border-molten"
          />
        }
      >
        <span className="grid size-11 place-items-center rounded-full bg-surface-2 text-gold">
          <Plus className="size-5" aria-hidden="true" />
        </span>
        {picked.length ? t("addAnother", { one }) : t("addFirst", { one })}
      </PopoverTrigger>
      <PopoverContent align="start" className="w-[min(380px,calc(100vw-32px))] gap-0 p-0">
        <Command loop>
          <CommandInput placeholder={t("searchIn", { cats: plural })} />
          <CommandList className="max-h-80">
            <CommandEmpty>{t("noMatch", { cats: plural })}</CommandEmpty>
            <CommandGroup>
              {options.map((p) => {
                const on = picked.includes(p.slug);
                return (
                  <CommandItem
                    key={p.slug}
                    value={`${p.name} ${p.brand}`}
                    disabled={on}
                    onSelect={() => {
                      onPick(p.slug);
                      setOpen(false);
                    }}
                    className="gap-3 py-2"
                  >
                    <span className="relative size-10 shrink-0 overflow-hidden rounded-(--radius) bg-void">
                      <ProductImage src={p.images[0]} alt="" fill sizes="40px" className="absolute inset-0" />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="product-name line-clamp-2 text-small text-ink rtl:text-right" dir="auto">
                        {p.name}
                      </span>
                      <span className="text-small text-soft tabular-nums">{egp(p.price)}</span>
                    </span>
                    {on ? <Check className="size-4 text-gold" aria-label={t("alreadyPicked")} /> : null}
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </CommandList>
        </Command>
      </PopoverContent>
    </Popover>
  );
}

function EmptyState({ hasCat, count }: { hasCat: boolean; count: number }) {
  const t = useTranslations("compare");
  return (
    <section aria-labelledby="cmp-empty" className="mt-10 grid items-center gap-8 rounded-(--radius) bg-surface-1 p-6 sm:p-10 md:grid-cols-[minmax(0,1fr)_minmax(0,360px)]">
      <div>
        <h2 id="cmp-empty" className="text-lead font-semibold text-ink">
          {!hasCat ? t("emptyNoCat") : count === 1 ? t("emptyOne") : t("emptyTwo")}
        </h2>
        <p className="mt-3 max-w-[52ch] text-body text-soft">{t("emptyBody")}</p>
        <p className="mt-3 max-w-[52ch] text-small text-soft">{t("emptyTip")}</p>
      </div>
      {/* the one figure on this page: a plot waiting for data */}
      <div className="mx-auto aspect-5/4 w-full max-w-[360px]">
        <Plot label={t("emptyFigure")} className="size-full" />
      </div>
    </section>
  );
}

function Results({ catKey, items }: { catKey: CompareKey; items: Product[] }) {
  const t = useTranslations("compare");
  const ts = useTranslations("compare.summary");
  const tCommon = useTranslations("common");
  const { egp } = useFormat();
  const table = specTable(catKey, items, egp);
  const summary = summarise(catKey, items, table, ts);
  const srcs = sourcesFor(items, table);
  const hasPerf = (catKey === "gpu" || catKey === "cpu") && items.some((p) => perfOf(p.slug, catKey === "gpu" ? "index" : "gaming") || perfOf(p.slug, "single"));

  return (
    <motion.div key={items.map((p) => p.slug).join()} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4, ease }}>
      {summary.length ? (
        <section aria-labelledby="cmp-summary" className="mt-12 rounded-(--radius) bg-surface-1 p-5 sm:p-8">
          <h2 id="cmp-summary" className="text-lead font-semibold text-ink">
            {t("inShort")}
          </h2>
          <ul className="mt-4 grid gap-2.5 text-body text-ink">
            {summary.map((s) => (
              <li key={s} className="flex gap-3">
                <span aria-hidden="true" className="mt-2.5 size-1.5 shrink-0 rounded-full bg-molten" />
                {s}
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {catKey === "gpu" || catKey === "cpu" ? (
        <section aria-labelledby="cmp-perf" className="mt-12">
          <h2 id="cmp-perf" className="text-lead font-semibold text-ink">
            {t("performance")}
          </h2>
          {hasPerf ? <p className="mt-2 max-w-[70ch] text-small text-soft">{t("perfNote")}</p> : null}
          {catKey === "gpu" ? (
            <div className="mt-6 grid gap-10">
              <PerfBars metric={GPU_INDEX} items={items} max={100} />
              {GPU_RES.map((g) => {
                const top = Math.max(1, ...g.metrics.flatMap((m) => items.map((p) => perfOf(p.slug, m.key)?.value ?? 0)));
                return (
                  <div key={g.group}>
                    <h3 className="text-body font-semibold text-soft">{t("groupPerRes", { group: t(`groups.${g.group}`) })}</h3>
                    <div className="mt-3 grid gap-8 lg:grid-cols-3">
                      {g.metrics.map((m) => (
                        <PerfBars key={m.key} metric={m} items={items} max={top} />
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="mt-6 grid gap-8 lg:grid-cols-3">
              {CPU_METRICS.map((m) => (
                <PerfBars key={m.key} metric={m} items={items} max={100} />
              ))}
            </div>
          )}
        </section>
      ) : null}

      {catKey === "gpu" || catKey === "cpu" ? (
        <section aria-labelledby="cmp-radar" className="mt-12">
          <h2 id="cmp-radar" className="text-lead font-semibold text-ink">
            {t("atAGlance")}
          </h2>
          <div className="mt-4">
            <RadarCompare catKey={catKey} catSlug={compareByKey(catKey)!.slug} items={items} />
          </div>
        </section>
      ) : null}

      <SpecTable table={table} items={items} />

      <section aria-labelledby="cmp-sources" className="mt-12">
        <h2 id="cmp-sources" className="text-lead font-semibold text-ink">
          {t("sources")}
        </h2>
        <p className="mt-2 text-small text-soft">
          {table.manufacturer ? t("sourcesMaker") : t("sourcesStore")} {t("sourcesNotVerified")}
        </p>
        {srcs.length ? (
          <ul className="mt-4 grid gap-2 sm:grid-cols-2">
            {srcs.map((s) => (
              <li key={s.id}>
                <a
                  href={s.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex h-full items-start justify-between gap-3 rounded-(--radius) bg-surface-1 p-3 text-small hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
                >
                  <span>
                    <span className="block text-ink" lang="en">
                      {s.name}
                    </span>
                    <span className="block text-soft">{t("accessed", { date: s.accessed })}</span>
                  </span>
                  <ExternalLink className="mt-0.5 size-4 shrink-0 text-gold" aria-hidden="true" />
                  <span className="sr-only">{tCommon("opensInNewTab")}</span>
                </a>
              </li>
            ))}
          </ul>
        ) : null}
      </section>
    </motion.div>
  );
}

function SpecTable({ table, items }: { table: ReturnType<typeof specTable>; items: Product[] }) {
  const t = useTranslations("compare");
  const c = useCatalogText();
  const notes = new Map(t.raw("notePairs") as [string, string][]);
  const rowLabel = (r: (typeof table.rows)[number]) => (r.label ? c.specLabel(r.label) : t(`rows.${r.labelKey ?? r.key}`));
  return (
    <section aria-labelledby="cmp-specs" className="mt-12">
      <h2 id="cmp-specs" className="text-lead font-semibold text-ink">
        {t("specs")}
      </h2>
      <p className="mt-2 text-small text-soft">
        <span className="me-1.5 inline-block rounded-(--radius) bg-molten/15 px-1.5 font-semibold text-gold">{t("best")}</span>
        {t("bestNote")}
      </p>
      <div className="mt-4 overflow-x-auto overscroll-x-contain rounded-(--radius) bg-surface-1" tabIndex={0} role="region" aria-label={t("tableRegion")}>
        <table className="w-full min-w-[640px] border-collapse text-start text-small">
          <thead>
            <tr>
              <th scope="col" className="sticky start-0 z-10 w-44 bg-surface-1 p-3 text-start font-medium text-soft">
                <span className="sr-only">{t("specColumn")}</span>
              </th>
              {items.map((p) => (
                <th key={p.slug} scope="col" className="p-3 text-start align-bottom font-semibold text-ink">
                  <Link href={productHref(p.slug)} className="hover:text-gold" dir="auto">
                    {shortName(p)}
                  </Link>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {table.rows.map((r) => {
              const cells = table.cells[r.key];
              const { best, diff } = rank(r, cells, items);
              return (
                <tr key={r.key} className="border-t border-surface-3">
                  <th scope="row" className="sticky start-0 z-10 bg-surface-1 p-3 text-start align-top font-medium text-soft">
                    {rowLabel(r)}
                  </th>
                  {cells.map((cell, i) => {
                    const win = best.includes(i);
                    return (
                      <td key={i} className={cn("p-3 align-top", win && "bg-molten/[0.08]")}>
                        {cell ? (
                          <>
                            <span className={cn("text-body tabular-nums", win ? "font-semibold text-gold" : "text-ink")}><Bidi>{r.label ? c.specValue(cell.display) : cell.display}</Bidi></span>
                            {win ? <span className="ms-2 rounded-(--radius) bg-molten/15 px-1.5 py-0.5 text-[12px] font-semibold text-gold">{t("best")}</span> : null}
                            {diff[i] !== null ? (
                              <span className="ms-2 text-[13px] text-soft tabular-nums" dir="ltr">
                                {diff[i]! > 0 ? "+" : ""}
                                {diff[i]}%
                              </span>
                            ) : null}
                            {cell.note ? <span className="mt-0.5 block text-[12px] text-soft">{notes.get(cell.note) ?? cell.note}</span> : null}
                          </>
                        ) : (
                          <span className="text-soft">{t("na")}</span>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
