"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Check, CircleHelp, Search, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Sheet, SheetContent, SheetDescription, SheetTitle } from "@/components/ui/sheet";
import { Slider } from "@/components/ui/slider";
import type { Product } from "@/data/types";
import { useCatalogText } from "@/i18n/catalog-text";
import { Bidi } from "@/i18n/Bidi";
import { type Build, type Check as BuildCheck, type Slot, fitOf, productsForSlot } from "@/lib/build";
import { useFormat } from "@/lib/format";
import { cn } from "cn";
import { ProductImage } from "@/components/shop/ProductImage";

/** The specs shown on each row, per slot (store spec labels); other slots show their first three. */
const ROW_SPECS: Partial<Record<Slot["id"], string[]>> = {
  cpu: ["Socket", "Cores / Threads", "Boost Clock"],
  motherboard: ["Socket", "Chipset", "Form Factor"],
  ram: ["Capacity", "Type", "Speed"],
  gpu: ["GPU", "Memory"],
  storage: ["Capacity", "Form Factor", "Interface"],
};

const SORTS = ["featured", "price-asc", "price-desc", "name"] as const;
type SortKey = (typeof SORTS)[number];

const specOf = (p: Product, label: string) => p.specs.find((s) => s.label === label)?.value;
const keyValue = (slot: Slot, p: Product) => (slot.keySpec === "vendor" ? (/radeon|amd/i.test(specOf(p, "GPU") ?? p.name) ? "AMD" : "NVIDIA") : slot.keySpec ? specOf(p, slot.keySpec) : undefined);

const subscribeWide = (cb: () => void) => {
  const mq = window.matchMedia("(min-width: 768px)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
};

/** Choosing a part for one slot: a dialog on desktop, a sheet from the bottom on phones. */
export function Picker({ slot, build, open, onOpenChange, onPick }: { slot: Slot; build: Build; open: boolean; onOpenChange: (open: boolean) => void; onPick: (slug: string) => void }) {
  const t = useTranslations("build");
  const tc = useTranslations("common");
  const locale = useLocale();
  const wide = useSyncExternalStore(subscribeWide, () => window.matchMedia("(min-width: 768px)").matches, () => true);
  const name = t(`slots.${slot.id}.name`);
  const body = <PickerBody key={slot.id} slot={slot} build={build} onPick={onPick} />;

  if (wide) {
    return (
      <Dialog open={open} onOpenChange={onOpenChange}>
        <DialogContent closeLabel={tc("close")} className="flex max-h-[min(860px,88svh)] flex-col gap-0 p-0 sm:max-w-3xl" dir={locale === "ar" ? "rtl" : "ltr"}>
          <div className="px-5 pt-5 pe-14">
            <DialogTitle className="text-lead font-semibold text-ink">{t("picker.title", { slot: name })}</DialogTitle>
            <DialogDescription className="mt-1 text-small text-soft">{t(`slots.${slot.id}.hint`)}</DialogDescription>
          </div>
          {body}
        </DialogContent>
      </Dialog>
    );
  }
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" closeLabel={tc("close")} className="flex max-h-[92svh] flex-col gap-0 rounded-t-2xl border-none bg-surface-1 p-0" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="px-4 pt-5 pe-12">
          <SheetTitle className="text-lead font-semibold text-ink">{t("picker.title", { slot: name })}</SheetTitle>
          <SheetDescription className="mt-1 text-small text-soft">{t(`slots.${slot.id}.hint`)}</SheetDescription>
        </div>
        {body}
      </SheetContent>
    </Sheet>
  );
}

function PickerBody({ slot, build, onPick }: { slot: Slot; build: Build; onPick: (slug: string) => void }) {
  const t = useTranslations("build");
  const ts = useTranslations("shop");
  const c = useCatalogText();
  const { egp } = useFormat();
  const all = useMemo(() => productsForSlot(slot), [slot]);
  const prices = all.map((p) => p.price);
  const lo = prices.length ? Math.min(...prices) : 0;
  const hi = prices.length ? Math.max(...prices) : 0;

  const [q, setQ] = useState("");
  const [brand, setBrand] = useState("");
  const [key, setKey] = useState("");
  const [range, setRange] = useState<[number, number]>([lo, hi]);
  const [sort, setSort] = useState<SortKey>("featured");

  const brands = [...new Set(all.map((p) => c.brand(p)))].sort((a, b) => a.localeCompare(b, "en"));
  const keyValues = [...new Set(all.map((p) => keyValue(slot, p)).filter(Boolean) as string[])].sort((a, b) => a.localeCompare(b, "en"));
  const chosen = new Set((build[slot.id] ?? []).map((l) => l.slug));

  const rows = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const list = all
      .filter((p) => !needle || `${p.name} ${p.brand} ${p.specs.map((s) => s.value).join(" ")}`.toLowerCase().includes(needle))
      .filter((p) => !brand || c.brand(p) === brand)
      .filter((p) => !key || keyValue(slot, p) === key)
      .filter((p) => p.price >= range[0] && p.price <= range[1])
      .map((p) => ({ p, fit: fitOf(build, slot.id, p) }));
    const order = { ok: 0, unknown: 1, fail: 2 } as const;
    const state = (f: ReturnType<typeof fitOf>) => (f.fail.length ? "fail" : f.unknown.length ? "unknown" : "ok");
    return list.sort((a, b) => {
      // parts that fit come first, whatever the sort; within each group, the chosen order
      const g = order[state(a.fit)] - order[state(b.fit)];
      if (g) return g;
      if (sort === "price-asc") return a.p.price - b.p.price;
      if (sort === "price-desc") return b.p.price - a.p.price;
      if (sort === "name") return a.p.name.localeCompare(b.p.name, "en");
      return 0;
    });
    // c.brand only changes with the language
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [all, q, brand, key, range, sort, build, slot]);

  const filtered = q || brand || key || range[0] !== lo || range[1] !== hi;
  const select = "h-10 min-w-0 rounded-(--radius) bg-surface-2 px-2.5 text-small text-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none";
  const slotName = t(`slots.${slot.id}.name`);
  const specName = slot.keySpec === "vendor" ? t("picker.vendor") : slot.keySpec ? c.specLabel(slot.keySpec) : "";

  return (
    <>
      <div className="grid gap-3 border-b border-surface-3 px-4 pt-4 pb-4 sm:px-5">
        <div className="relative">
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
          <label htmlFor={`pick-${slot.id}`} className="sr-only">
            {t("picker.search", { slot: slotName })}
          </label>
          <input
            id={`pick-${slot.id}`}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={t("picker.search", { slot: slotName })}
            autoComplete="off"
            spellCheck={false}
            className="h-11 w-full rounded-(--radius) bg-surface-2 ps-9 pe-3 text-body text-ink placeholder:text-soft focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          />
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <label className="grid gap-1 text-[12px] text-soft">
            {t("picker.brand")}
            <select value={brand} onChange={(e) => setBrand(e.target.value)} className={select}>
              <option value="">{t("picker.allBrands")}</option>
              {brands.map((b) => (
                <option key={b} value={b}>
                  {b}
                </option>
              ))}
            </select>
          </label>
          {keyValues.length > 1 ? (
            <label className="grid gap-1 text-[12px] text-soft">
              {t("picker.keySpec", { spec: specName })}
              <select value={key} onChange={(e) => setKey(e.target.value)} className={select}>
                <option value="">{t("picker.any")}</option>
                {keyValues.map((v) => (
                  <option key={v} value={v}>
                    {c.specValue(v)}
                  </option>
                ))}
              </select>
            </label>
          ) : null}
          <label className="grid gap-1 text-[12px] text-soft">
            {t("picker.sort")}
            <select value={sort} onChange={(e) => setSort(e.target.value as SortKey)} className={select}>
              {SORTS.map((s) => (
                <option key={s} value={s}>
                  {ts(`sort.${s}`)}
                </option>
              ))}
            </select>
          </label>
          {hi > lo ? (
            <div className="col-span-2 grid gap-1 sm:col-span-1">
              <span className="text-[12px] text-soft" id={`price-${slot.id}`}>
                {t("picker.price")}
              </span>
              <Slider
                min={lo}
                max={hi}
                step={50}
                value={range}
                onValueChange={(v) => setRange(v as [number, number])}
                aria-labelledby={`price-${slot.id}`}
                thumbLabels={[t("picker.priceMin"), t("picker.priceMax")]}
                className="mt-2"
              />
              <span className="text-[12px] text-soft tabular-nums">{t("picker.priceRange", { min: egp(range[0]), max: egp(range[1]) })}</span>
            </div>
          ) : null}
        </div>
        <div className="flex items-center justify-between gap-3 text-small text-soft">
          <span aria-live="polite">{t("picker.count", { count: rows.length })}</span>
          {filtered ? (
            <button
              type="button"
              onClick={() => {
                setQ("");
                setBrand("");
                setKey("");
                setRange([lo, hi]);
              }}
              className="min-h-9 rounded-(--radius) px-2 font-medium text-gold hover:underline focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
            >
              {t("picker.clear")}
            </button>
          ) : null}
        </div>
      </div>

      <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 py-2 sm:px-3">
        {rows.length === 0 ? <li className="p-6 text-center text-body text-soft">{t("picker.empty")}</li> : null}
        {rows.map(({ p, fit }) => (
          <Row key={p.slug} slot={slot} p={p} fit={fit} chosen={chosen.has(p.slug)} onPick={() => onPick(p.slug)} price={egp(p.price)} />
        ))}
      </ul>
    </>
  );
}

function Row({ slot, p, fit, chosen, onPick, price }: { slot: Slot; p: Product; fit: { fail: BuildCheck[]; unknown: BuildCheck[] }; chosen: boolean; onPick: () => void; price: string }) {
  const t = useTranslations("build");
  const c = useCatalogText();
  const bad = fit.fail.length > 0;
  const specs = (ROW_SPECS[slot.id] ?? p.specs.slice(0, 3).map((s) => s.label)).map((l) => specOf(p, l)).filter(Boolean) as string[];
  return (
    <li className={cn("flex items-center gap-3 rounded-(--radius) p-2 transition-colors sm:gap-4", chosen ? "bg-molten/[0.08]" : "hover:bg-surface-2/70", bad && "opacity-60")}>
      <span className="relative size-14 shrink-0 overflow-hidden rounded-(--radius) bg-void sm:size-16">
        {p.images[0] ? <ProductImage src={p.images[0]} alt="" fill sizes="64px" className="absolute inset-0" imageClassName={cn(bad && "grayscale")} /> : null}
      </span>
      <span className="min-w-0 flex-1">
        <span className="product-name line-clamp-2 text-small leading-snug font-medium text-ink rtl:text-right" dir="auto">
          {p.name}
        </span>
        <span className="mt-0.5 block truncate text-[12px] text-soft">
          {specs.map((s, i) => (
            <span key={i}>
              {i ? " · " : null}
              <Bidi>{c.specValue(s)}</Bidi>
            </span>
          ))}
        </span>
        <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12px]">
          {chosen ? (
            <span className="inline-flex items-center gap-1 font-semibold text-gold">
              <Check className="size-3.5" aria-hidden="true" />
              {t("picker.selected")}
            </span>
          ) : bad ? (
            <span className="inline-flex items-start gap-1 text-ember">
              <X className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              <span>
                <span className="font-semibold">{t("picker.doesntFit")}: </span>
                {fit.fail.map((f) => t(`checks.${f.key}.fail`, f.values)).join(" · ")}
              </span>
            </span>
          ) : fit.unknown.length ? (
            <span className="inline-flex items-center gap-1 text-soft">
              <CircleHelp className="size-3.5" aria-hidden="true" />
              {t("picker.unverified")}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 text-soft">
              <Check className="size-3.5 text-gold" aria-hidden="true" />
              {t("picker.fits")}
            </span>
          )}
        </span>
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1.5">
        <span className="figure text-small text-ink">{price}</span>
        <button
          type="button"
          onClick={onPick}
          disabled={chosen && !slot.qty && !slot.multi}
          aria-label={`${bad ? t("picker.pickAnyway") : t("picker.pick")}: ${p.name}`}
          className={cn(
            "inline-flex min-h-9 items-center rounded-(--radius) px-3 text-small font-semibold transition-colors focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none disabled:opacity-50",
            bad ? "bg-surface-3 text-ink hover:bg-gunmetal" : "bg-molten text-on-molten hover:bg-amber"
          )}
        >
          {bad ? t("picker.pickAnyway") : t("picker.pick")}
        </button>
      </span>
    </li>
  );
}
