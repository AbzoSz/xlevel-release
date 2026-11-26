"use client";

import dynamic from "next/dynamic";
import { useEffect, useMemo, useRef, useState } from "react";
import { animate } from "motion/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowRight, Headset, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { heroStats } from "@/data/site";
import { BUILD_LABELS } from "@/components/pc3d/labels";
import { products } from "@/lib/catalog";
import { categoryHref, productHref } from "@/lib/product-utils";
import { useFormat } from "@/lib/format";
import { useTier } from "@/lib/quality";
import type { CasePart, CasePartKey } from "@/components/pc3d/CaseScene";
import { HeroGutters } from "./HeroGutters";

// three.js arrives only with the scene, after the page is interactive
const CaseScene = dynamic(() => import("@/components/pc3d/CaseScene"), { ssr: false });

const TRUST = [
  { key: "warranty", Icon: ShieldCheck },
  { key: "delivery", Icon: Truck },
  { key: "support", Icon: Headset },
] as const;

/** The case's lighting colours the visitor can switch between; names are store.scene.glow.<id>. */
const RGB_OPTIONS = [
  { id: "cobalt", value: "#2f7dff" },
  { id: "molten", value: "#ff7a1a" },
  { id: "ember", value: "#ff2d3d" },
  { id: "violet", value: "#a855f7" },
  { id: "ice", value: "#38d9ff" },
  { id: "acid", value: "#39ff88" },
] as const;
type RgbId = (typeof RGB_OPTIONS)[number]["id"];
const RGB_KEY = "xlevel-rgb";

/** The 3D case's parts → the build's parts in labels.ts (which name the real products). */
const PART_SOURCE: Record<CasePartKey, (typeof BUILD_LABELS)[number]["id"]> = {
  gpu: "gpu",
  cooler: "cpu",
  ram: "ram",
  motherboard: "board",
  psu: "psu",
  fans: "fans",
};

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

export function Hero() {
  const t = useTranslations("store.hero");
  const ts = useTranslations("store.scene");
  const { egp, num } = useFormat();
  const statsRef = useRef<HTMLDListElement>(null);
  const tier = useTier();
  const [show3d, setShow3d] = useState(false);
  // the visitor's last lighting colour (a per-browser convenience: storage may be blocked). Only the 3D scene, which
  // mounts after hydration, reads it, so the server's default never meets a different client value in the markup.
  const [rgbId, setRgbId] = useState<RgbId>(() => {
    try {
      const saved = typeof window === "undefined" ? null : localStorage.getItem(RGB_KEY);
      return saved && RGB_OPTIONS.some((o) => o.id === saved) ? (saved as RgbId) : "cobalt";
    } catch {
      return "cobalt";
    }
  });
  const rgb = RGB_OPTIONS.find((o) => o.id === rgbId)?.value ?? RGB_OPTIONS[0].value;
  const pickRgb = (id: RgbId) => {
    setRgbId(id);
    try {
      localStorage.setItem(RGB_KEY, id);
    } catch {}
  };

  const parts = useMemo<CasePart[]>(
    () =>
      (Object.keys(PART_SOURCE) as CasePartKey[]).map((key) => {
        const label = BUILD_LABELS.find((l) => l.id === PART_SOURCE[key])!;
        const p = label.product ? products[label.product] : undefined;
        return {
          key,
          label: ts(`parts.${key}`),
          title: p?.name ?? null,
          price: p ? egp(p.price) : null,
          image: p?.images[0] ?? null,
          href: p ? productHref(p.slug) : (label.fallback?.href ?? categoryHref("pc-components")),
        };
      }),
    [ts, egp]
  );

  // the scene loads once the browser is idle (on the slowest devices, at the first interaction instead)
  useEffect(() => {
    if (!tier || show3d) return;
    if (!canUseWebGL()) return;
    if (tier === "low") {
      const events = ["pointerdown", "keydown", "wheel", "touchstart"] as const;
      const once = () => {
        events.forEach((e) => window.removeEventListener(e, once));
        setShow3d(true);
      };
      events.forEach((e) => window.addEventListener(e, once, { passive: true }));
      return () => events.forEach((e) => window.removeEventListener(e, once));
    }
    const id = window.requestIdleCallback ? window.requestIdleCallback(() => setShow3d(true), { timeout: 1200 }) : window.setTimeout(() => setShow3d(true), 300);
    return () => (window.cancelIdleCallback ? window.cancelIdleCallback(id as number) : window.clearTimeout(id as number));
  }, [tier, show3d]);

  // the stats count up once
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !statsRef.current) return;
    const runs = [...statsRef.current.querySelectorAll<HTMLElement>("[data-count]")].map((el, i) => {
      const to = Number(el.dataset.count);
      return animate(0, to, { duration: 1.6, delay: 0.2 + i * 0.12, ease: [0.16, 1, 0.3, 1], onUpdate: (v) => (el.textContent = num(Math.round(v))) });
    });
    return () => runs.forEach((r) => r.stop());
    // once, on mount
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section id="top" aria-labelledby="hero-title" className="relative isolate overflow-hidden border-b border-surface-3">
      {/* backdrop: the grid, an orange pool on the left, a blue one behind the case, and two light beams */}
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      <div aria-hidden="true" className="absolute -start-40 top-1/3 -z-10 size-[620px] rounded-full bg-brand/20 blur-[140px]" />
      <div aria-hidden="true" className="absolute -end-20 top-1/4 -z-10 size-[560px] rounded-full bg-accent-blue/15 blur-[140px]" />
      <div aria-hidden="true" className="hero-beams pointer-events-none absolute inset-0 -z-10" />
      <HeroGutters />

      <div className="mx-auto grid max-w-7xl items-center gap-6 px-5 pt-10 pb-10 sm:px-6 sm:pt-14 lg:grid-cols-2 lg:gap-8 lg:px-10 lg:pt-14 lg:pb-12">
        <div className="text-center lg:text-start">
          <p className="inline-flex items-center gap-2 rounded-full border border-brand/25 bg-brand/10 px-4 py-1.5 font-heading text-xs font-bold tracking-[0.22em] text-brand uppercase">
            <span aria-hidden="true" className="pulse-glow size-2 rounded-full bg-brand shadow-[0_0_10px_var(--brand)]" />
            {t("eyebrow")}
          </p>
          <h1 id="hero-title" className="mt-6 font-display text-[clamp(2.3rem,9vw,4.25rem)] leading-[1.02] font-black tracking-[-0.01em] text-ink uppercase">
            <span className="block sm:whitespace-nowrap">{t("title1")}</span>
            <span className="text-gradient block pb-1 sm:whitespace-nowrap">{t("title2")}</span>
          </h1>
          <p className="mx-auto mt-6 max-w-[34rem] text-base leading-relaxed text-soft sm:text-lg lg:mx-0">{t("lead")}</p>

          <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:justify-center lg:justify-start">
            <Link href={categoryHref("gaming-pcs")} className="btn-primary">
              {t("shop")}
              <ArrowRight className="size-4 rtl:rotate-180" aria-hidden="true" />
            </Link>
            <Link href={categoryHref("pc-components")} className="btn-ghost">
              <Sparkles className="size-4 text-brand" aria-hidden="true" />
              {t("browse")}
            </Link>
          </div>

          <ul className="mt-8 flex flex-wrap justify-center gap-x-5 gap-y-2 text-[13px] font-semibold text-soft lg:justify-start">
            {TRUST.map(({ key, Icon }) => (
              <li key={key} className="flex items-center gap-2">
                <Icon className="size-4 text-brand" aria-hidden="true" />
                {t(`trust.${key}`)}
              </li>
            ))}
          </ul>

          <dl ref={statsRef} className="card-surface mt-10 hidden max-w-md grid-cols-3 divide-x divide-surface-3 overflow-hidden rounded-2xl sm:grid rtl:divide-x-reverse">
            {heroStats().map((s) => (
              <div key={s.key} className="flex flex-col-reverse items-center justify-end gap-1.5 px-3 py-5 text-center">
                <dt className="text-[11px] font-bold tracking-[0.08em] text-soft uppercase">{t(`stats.${s.key}`)}</dt>
                <dd className="font-display text-2xl font-black text-ink">
                  <span data-count={s.value}>{num(s.value)}</span>
                  {s.key === "products" ? "+" : s.suffix}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="relative -mx-5 h-[420px] sm:mx-0 sm:h-[520px] lg:h-[620px]">
          {/* holds the space and the glow until the scene's first frame */}
          <div aria-hidden="true" className="absolute inset-x-[15%] bottom-[8%] h-10 rounded-full bg-accent-blue/25 blur-2xl" />
          {show3d ? (
            <CaseScene
              rgbColor={rgb}
              controls={
                <fieldset className="pointer-events-auto flex items-center gap-0.5 rounded-full border border-white/12 bg-[rgba(10,12,18,0.78)] p-1 shadow-lg backdrop-blur-md">
                  <legend className="sr-only">{ts("lighting")}</legend>
                  {RGB_OPTIONS.map((o) => (
                    <label key={o.id} className="relative grid size-8 cursor-pointer place-items-center rounded-full" title={ts(`glow.${o.id}`)}>
                      <input type="radio" name="hero-rgb" value={o.id} checked={rgbId === o.id} onChange={() => pickRgb(o.id)} className="peer sr-only" />
                      <span
                        aria-hidden="true"
                        className="size-4.5 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-[#0a0c12] transition-[box-shadow,transform] duration-200 peer-checked:ring-white peer-focus-visible:ring-brand hover:scale-110 motion-reduce:transition-none motion-reduce:hover:scale-100"
                        style={{ background: o.value, boxShadow: `0 0 12px ${o.value}` }}
                      />
                      <span className="sr-only">{ts(`glow.${o.id}`)}</span>
                    </label>
                  ))}
                </fieldset>
              }
              parts={parts}
              text={{ dragHint: ts("dragHint"), explore: ts("explore"), close: ts("close"), browse: ts("browse"), canvasLabel: ts("canvasLabel") }}
            />
          ) : null}
        </div>
      </div>
    </section>
  );
}
