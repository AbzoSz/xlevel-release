"use client";

import { Bar, BarChart, Cell, LabelList, XAxis, YAxis } from "recharts";
import { useEffect, useState } from "react";
import { useReducedMotion } from "motion/react";
import { useTranslations } from "next-intl";
import { ChartContainer, ChartTooltip, type ChartConfig } from "@/components/ui/chart";
import type { Product } from "@/data/types";
import type { Metric } from "@/lib/compare-rows";
import { perfOf, shortName } from "@/lib/compare-rows";

export { shortName };


/**
 * One metric, one horizontal bar per product on a shared zero-based axis. The leader is molten, the rest steel,
 * and every bar carries its value, so colour is never the only cue. Products without a published figure are listed under it.
 */
export function PerfBars({ metric, items, max, title }: { metric: Metric; items: Product[]; max?: number; title?: string }) {
  const reduced = useReducedMotion();
  const t = useTranslations("compare");
  const config = { value: { label: t("score"), color: "var(--molten)" } } satisfies ChartConfig;
  const label = title ?? t(`metrics.${metric.key}.label`);
  // phones get a narrower name column so the bars keep their length
  const [wide, setWide] = useState(true);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 640px)");
    const on = () => setWide(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);
  const data = items
    .map((p) => ({ name: shortName(p), full: p.name, value: perfOf(p.slug, metric.key)?.value, shownAs: perfOf(p.slug, metric.key)?.shownAs }))
    .filter((d): d is { name: string; full: string; value: number; shownAs: string } => d.value !== undefined);
  const missing = items.filter((p) => !perfOf(p.slug, metric.key));
  const top = Math.max(...data.map((d) => d.value));
  const fmt = (v: number) => (metric.unit === "%" ? t("pct", { v }) : t("fps", { v }));

  return (
    <figure className="min-w-0">
      <figcaption className="flex items-baseline justify-between gap-3">
        <span className="text-body font-semibold text-ink">{label}</span>
        <span className="text-small text-soft">{t(`metrics.${metric.key}.hint`)}</span>
      </figcaption>
      {data.length ? (
        <ChartContainer
          config={config}
          className="mt-2 aspect-auto w-full"
          dir="ltr"
          style={{ height: data.length * 46 + 12 }}
          role="img"
          aria-label={`${label}: ${data.map((d) => `${d.full} ${fmt(d.value)}`).join("; ")}`}
        >
          <BarChart data={data} layout="vertical" margin={{ top: 4, right: 84, bottom: 4, left: 0 }} barCategoryGap={8}>
            <XAxis type="number" hide domain={[0, max ?? "dataMax"]} />
            <YAxis
              type="category"
              dataKey="name"
              width={wide ? 150 : 104}
              tickLine={false}
              axisLine={false}
              tick={{ fill: "var(--soft)", fontSize: 13 }}
              tickFormatter={(v: string) => (v.length > 22 ? `${v.slice(0, 21)}…` : v)}
            />
            <ChartTooltip
              cursor={{ fill: "rgb(255 255 255 / 0.04)" }}
              content={({ active, payload }) => {
                const d = payload?.[0]?.payload as (typeof data)[number] | undefined;
                if (!active || !d) return null;
                return (
                  <div className="rounded-(--radius) bg-surface-2 px-3 py-2 text-small shadow-(--shadow-float) ring-1 ring-line/[0.06]">
                    <p className="font-medium text-ink">{d.full}</p>
                    <p className="mt-0.5 text-soft">
                      {fmt(d.value)} <span className="text-soft">· {t("publishedAs", { v: d.shownAs })}</span>
                    </p>
                  </div>
                );
              }}
            />
            <Bar dataKey="value" radius={4} isAnimationActive={!reduced} animationDuration={900} animationEasing="ease-out" minPointSize={2}>
              {data.map((d) => (
                <Cell key={d.full} fill={d.value === top ? "var(--molten)" : "var(--chart-rest)"} />
              ))}
              <LabelList dataKey="value" position="right" offset={8} formatter={(v) => fmt(Number(v))} className="fill-ink text-[13px] font-semibold tabular-nums" />
            </Bar>
          </BarChart>
        </ChartContainer>
      ) : null}
      {missing.length ? (
        <p className="mt-1 text-small text-soft">
          {t("naList", { names: missing.map((p) => shortName(p)).join("، ") })}
        </p>
      ) : null}
    </figure>
  );
}
