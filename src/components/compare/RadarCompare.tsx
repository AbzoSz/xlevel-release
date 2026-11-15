"use client";

import { useMemo, useRef, useState } from "react";
import { useInView, useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { RadarArea } from "@/components/charts/radar-area";
import { RadarAxis } from "@/components/charts/radar-axis";
import { RadarChart } from "@/components/charts/radar-chart";
import { RadarGrid } from "@/components/charts/radar-grid";
import { RadarLabels } from "@/components/charts/radar-labels";
import { performance, sources, specs } from "@/data/benchmarks";
import type { Product } from "@/data/types";
import { productsIn } from "@/lib/catalog";
import { shortName } from "@/lib/compare-rows";
import { Bidi } from "@/i18n/Bidi";
import { cn } from "cn";

/** A raw reading for one product on one axis, with where it came from. */
type Reading = { value: number; display: string; source: string };

/** `id` names the axis in compare.radar.axes (label, and what the raw number means). */
type Axis = {
  key: string;
  id: string;
  read: (slug: string) => Reading | null;
};

const perf = (slug: string, key: string) => performance[slug]?.[key];
const spec = (slug: string, key: string) => specs[slug]?.[key];
const srcName = (id: string) => sources[id]?.name.replace(/\s*\(page \d\)$/, "") ?? id;

const fps = (key: string) => (slug: string): Reading | null => {
  const p = perf(slug, key);
  return p ? { value: p.value, display: `${p.value} fps`, source: srcName(p.source) } : null;
};
const score = (key: string) => (slug: string): Reading | null => {
  const p = perf(slug, key);
  return p ? { value: p.value, display: `${p.value}%`, source: srcName(p.source) } : null;
};
/** performance per watt: a published result divided by the maker's rated power, both cited */
const perWatt = (perfKey: string, powerKey: string, unit: string) => (slug: string): Reading | null => {
  const p = perf(slug, perfKey);
  const w = spec(slug, powerKey);
  if (!p || !w || typeof w.value !== "number") return null;
  const v = p.value / w.value;
  return { value: v, display: `${v.toFixed(3)} ${unit} (${p.value} ÷ ${w.display})`, source: `${srcName(p.source)} ÷ ${srcName(w.source)}` };
};

const AXES: Record<"gpu" | "cpu", Axis[]> = {
  gpu: [
    { key: "1080", id: "1080", read: fps("raster-1080") },
    { key: "1440", id: "1440", read: fps("raster-1440") },
    { key: "4k", id: "4k", read: fps("raster-4k") },
    { key: "rt", id: "rt", read: fps("rt-1440") },
    { key: "eff", id: "gpuEff", read: perWatt("raster-1440", "power", "fps/W") },
    {
      key: "vram",
      id: "vram",
      read: (slug) => {
        const s = spec(slug, "vram");
        return s && typeof s.value === "number" ? { value: s.value, display: s.display, source: srcName(s.source) } : null;
      },
    },
  ],
  cpu: [
    { key: "single", id: "single", read: score("single") },
    { key: "multi", id: "multi", read: score("multi") },
    { key: "gaming", id: "gaming", read: score("gaming") },
    { key: "eff", id: "cpuEff", read: perWatt("multi", "tdp", "pts/W") },
  ],
};

const SERIES = ["var(--series-1)", "var(--series-2)", "var(--series-3)", "var(--series-4)"];

/**
 * Radar of the picked products. Each axis is scaled 0–100 against the best product in the whole category that has
 * the figure. An axis is shown only when every picked product has verified data for it; the rest are listed below.
 */
export function RadarCompare({ catKey, catSlug, items }: { catKey: "gpu" | "cpu"; catSlug: string; items: Product[] }) {
  const reduced = useReducedMotion();
  const t = useTranslations("compare.radar");
  const tc = useTranslations("compare.cats");
  const axisLabel = (a: Axis) => t(`axes.${a.id}.label`);
  const box = useRef<HTMLDivElement>(null);
  // the series draw in the first time the chart scrolls into view
  const seen = useInView(box, { once: true, amount: 0.35 });
  const [active, setActive] = useState<number | null>(null);

  const { axes, dropped, best } = useMemo(() => {
    const all = AXES[catKey];
    const axes = all.filter((a) => items.every((p) => a.read(p.slug)));
    const dropped = all.filter((a) => !axes.includes(a));
    const catalog = productsIn(catSlug);
    const best = Object.fromEntries(axes.map((a) => [a.key, Math.max(...catalog.map((p) => a.read(p.slug)?.value ?? 0))]));
    return { axes, dropped, best };
  }, [catKey, catSlug, items]);

  const data = items.map((p, i) => ({
    label: shortName(p),
    color: SERIES[i],
    values: Object.fromEntries(axes.map((a) => [a.key, Math.round((a.read(p.slug)!.value / best[a.key]) * 100)])),
  }));

  const missingNote = dropped.length ? (
    <p className="mt-3 text-small text-soft">
      {t("leftOut", { axes: dropped.map(axisLabel).join("، ") })}
    </p>
  ) : null;

  if (axes.length < 3) {
    return (
      <div className="rounded-(--radius) bg-surface-1 p-5">
        <p className="text-body text-ink">{t("notEnough")}</p>
        {missingNote}
      </div>
    );
  }

  const shown = active ?? 0;

  return (
    <figure className="grid gap-6 rounded-(--radius) bg-surface-1 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,22rem)] lg:items-center">
      <div ref={box} className="mx-auto aspect-square w-full max-w-[520px]" aria-hidden="true">
        {seen ? (
          <RadarChart data={data} metrics={axes.map((a) => ({ key: a.key, label: axisLabel(a) }))} margin={56} animate={!reduced} hoveredIndex={active} onHoverChange={setActive}>
            <RadarGrid showLabels={false} stroke="var(--chart-grid)" strokeOpacity={1} />
            <RadarAxis stroke="var(--chart-grid)" strokeOpacity={1} />
            <RadarLabels fontSize={13} offset={26} />
            {data.map((_, i) => (
              <RadarArea key={i} index={i} />
            ))}
          </RadarChart>
        ) : null}
      </div>

      <div>
        <figcaption className="text-body font-semibold text-ink">{t("title")}</figcaption>
        <p className="mt-1 text-small text-soft">{t("scaled", { one: tc(`${catKey}.one`) })}</p>

        {/* legend: also the keyboard way in: focus or hover a product to highlight it and read its figures */}
        <ul className="mt-4 grid grid-cols-1 gap-1.5" aria-label={t("legend")}>
          {items.map((p, i) => (
            <li key={p.slug}>
              <button
                type="button"
                aria-pressed={active === i}
                onClick={() => setActive(active === i ? null : i)}
                onMouseEnter={() => setActive(i)}
                onMouseLeave={() => setActive(null)}
                onFocus={() => setActive(i)}
                onBlur={() => setActive(null)}
                className={cn(
                  "flex min-h-11 w-full items-center gap-3 rounded-(--radius) px-3 text-start text-small text-ink transition-colors hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none",
                  active === i && "bg-surface-2"
                )}
              >
                <span aria-hidden="true" className="size-3 shrink-0 rounded-full" style={{ background: SERIES[i] }} />
                <span className="min-w-0 flex-1 truncate rtl:text-right" dir="auto">
                  {p.name}
                </span>
              </button>
            </li>
          ))}
        </ul>

        <div aria-live="polite" className="mt-4 rounded-(--radius) bg-surface-2 p-3">
          <p className="text-small font-semibold text-ink" dir="auto">
            {items[shown].name}
          </p>
          <dl className="mt-2 grid gap-1.5 text-small">
            {axes.map((a) => {
              const r = a.read(items[shown].slug)!;
              return (
                <div key={a.key} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-2">
                  <dt className="text-soft">{axisLabel(a)}</dt>
                  <dd className="text-ink tabular-nums">
                    <Bidi>{r.display}</Bidi> <span className="text-soft">· <bdi dir="ltr">{t("outOf", { v: data[shown].values[a.key] })}</bdi></span>
                    <span className="block text-[12px] text-soft" dir="ltr" lang="en">
                      {r.source}
                    </span>
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
        {missingNote}
      </div>

      {/* the same figures for screen readers (sr-only sits on a wrapper: a table ignores the 1px box and would overflow) */}
      <div className="sr-only">
      <table>
        <caption>{t("caption")}</caption>
        <thead>
          <tr>
            <th scope="col">{t("product")}</th>
            {axes.map((a) => (
              <th key={a.key} scope="col">
                {axisLabel(a)} ({t(`axes.${a.id}.unit`)})
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((p, i) => (
            <tr key={p.slug}>
              <th scope="row">{p.name}</th>
              {axes.map((a) => {
                const r = a.read(p.slug)!;
                return (
                  <td key={a.key}>
                    {t("cell", { display: r.display, score: data[i].values[a.key], source: r.source })}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
      </div>
    </figure>
  );
}
