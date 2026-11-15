"use client";

import Image from "next/image";
import dynamic from "next/dynamic";
import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { ArrowUpRight, Boxes, MessageCircle, MousePointerClick, Rotate3d, X } from "lucide-react";
import { contact } from "@/data/contact";
import { useFormat } from "@/lib/format";
import { useTier, type Tier } from "@/lib/quality";
import { BUILD_LABELS, buildTotal, labelItem } from "@/components/pc3d/parts";
import type { PartId } from "@/components/pc3d/model";
import { HeroPC } from "./HeroPC";
import { HERO_POSTER, HERO_POSTER_LIGHT } from "@/components/pc3d/poster";
import { cn } from "cn";
import "@/components/pc3d/pc3d.css";

const loadCanvas = () => import("@/components/pc3d/PCCanvas");
const PCCanvas = dynamic(loadCanvas, { ssr: false });

/** Lighting choices per theme: heat in dark mode; the light logo's blues and gold in light mode (no orange).
 * Names are heroBuild.glow.<id>. */
export const GLOW_SETS = {
  dark: [
    { id: "molten", value: "#ff7a1a" },
    { id: "ember", value: "#ff3d0a" },
    { id: "gold", value: "#ffc22e" },
    { id: "ice", value: "#7fd8ff" },
  ],
  light: [
    { id: "cobalt", value: "#2f6ef0" },
    { id: "ice", value: "#66bef5" },
    { id: "royal", value: "#1f66af" },
    { id: "gold", value: "#f7c75c" },
  ],
} as const;
type Tone = keyof typeof GLOW_SETS;

/** The WhatsApp message for this build, in the visitor's language. */
function useQuoteHref() {
  const t = useTranslations("heroBuild");
  const { egp } = useFormat();
  const lines = BUILD_LABELS.map((l) => `• ${t(`parts.${l.id}`)}: ${labelItem(l).name ?? t("psuFallback")}`).join("\n");
  const text = t("quoteMessage", { lines, total: egp(buildTotal) });
  return `${contact.whatsapp.href}?text=${encodeURIComponent(text)}`;
}

function canUseWebGL() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** The hero's interactive build: a real-time 3D rig you can turn, open up and recolour. */
export function HeroBuild({ sectionRef, onOpenChange }: { sectionRef: React.RefObject<HTMLElement | null>; onOpenChange?: (open: boolean) => void }) {
  const t = useTranslations("heroBuild");
  const tc = useTranslations("common");
  const { egp } = useFormat();
  const quoteHref = useQuoteHref();
  const [mode, setMode] = useState<"poster" | "3d" | "fallback">("poster");
  const [ready, setReady] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [focus, setFocus] = useState<PartId | null>(null);
  // one remembered choice per theme; the canvas follows whichever theme is on
  const [glowIds, setGlowIds] = useState<Record<Tone, string>>({ dark: "molten", light: "cobalt" });
  // the theme is never read here: both themes' colours go down, CSS and the canvas pick the one that applies, so a theme
  // switch doesn't re-render the hero or the 3D scene
  const pick = (t: Tone) => (GLOW_SETS[t].find((g) => g.id === glowIds[t]) ?? GLOW_SETS[t][0]).value;
  const glowDark = pick("dark");
  const glowLight = pick("light");
  const glows = useMemo(() => ({ dark: glowDark, light: glowLight }), [glowDark, glowLight]);
  const [env, setEnv] = useState<{ reduced: boolean; quality: Tier }>({ reduced: false, quality: "high" });
  const [fading, setFading] = useState(false);
  const tier = useTier();
  /** Loads the 3D scene (three.js is fetched only now) and swaps it in for the still once its first frame is drawn. */
  const start = () => {
    if (mode !== "poster") return;
    if (!canUseWebGL()) return setMode("fallback");
    setEnv({ reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches, quality: tier === "high" ? "high" : "medium" });
    setMode("3d");
  };

  /** Opening the build re-frames the hero, so the stage dips out and back in rather than stretching. */
  const setOpen = (next: boolean, part: PartId | null = null) => {
    setFocus(part);
    if (next === exploded) return;
    const apply = () => {
      setExploded(next);
      onOpenChange?.(next);
    };
    if (env.reduced) return apply();
    setFading(true);
    window.setTimeout(() => {
      apply();
      window.setTimeout(() => setFading(false), 60);
    }, 200);
  };

  /*
   * When the 3D scene loads depends on the device (src/lib/quality.ts). The still is a render of this exact model, so
   * until then the hero looks the same:
   *  - high: once the intro is over and the browser is idle
   *  - medium: at the visitor's first interaction (pointer, touch, wheel or key), so the page's load stays light
   *  - low: only from the "View in 3D" button
   */
  useEffect(() => {
    if (!tier || tier === "low" || mode !== "poster") return;
    const cleanups: (() => void)[] = [];
    const go = () => {
      if (tier === "high") {
        const id = window.requestIdleCallback ? window.requestIdleCallback(start, { timeout: 1200 }) : window.setTimeout(start, 300);
        cleanups.push(() => (window.cancelIdleCallback ? window.cancelIdleCallback(id as number) : window.clearTimeout(id as number)));
        return;
      }
      const events = ["pointerdown", "keydown", "wheel", "touchstart", "pointermove"] as const;
      const once = () => {
        events.forEach((e) => window.removeEventListener(e, once));
        start();
      };
      events.forEach((e) => window.addEventListener(e, once, { passive: true }));
      cleanups.push(() => events.forEach((e) => window.removeEventListener(e, once)));
    };
    // the intro owns the first seconds; the still holds the spot meanwhile
    const intro = document.documentElement.dataset.intro;
    if (intro === "play" || intro === "reduced") {
      const onIntro = (e: Event) => (e as CustomEvent).detail === "done" && go();
      window.addEventListener("xlevel:intro", onIntro);
      cleanups.push(() => window.removeEventListener("xlevel:intro", onIntro));
    } else go();
    return () => cleanups.forEach((c) => c());
    // start reads the latest tier and mode; re-running on them is what this effect is for
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tier, mode]);

  useEffect(() => {
    if (!exploded) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  if (mode === "fallback") return <HeroPC sectionRef={sectionRef} />;

  return (
    <div className="hero-build">
      <div className={cn("hero-build__stage", exploded && "hero-build__stage--open", fading && "hero-build__stage--fading")}>
        <div aria-hidden="true" className="hero-build__floor" />
        <div aria-hidden="true" className="hero-build__glow" style={{ "--glow-dark": glowDark, "--glow-light": glowLight } as React.CSSProperties} />
        {/* a still of this exact model at rest, in the canvas's own box: the live render takes over without a visible change */}
        {/* one still per theme; CSS shows the right one before hydration, so the first frame always matches the theme */}
        <div className={cn("hero-build__poster", ready && "hero-build__poster--gone")}>
          <Image src={HERO_POSTER} alt={t("posterAlt")} fill priority fetchPriority="high" sizes="(max-width: 768px) 125vw, (max-width: 1024px) 95vw, 68vw" className="object-contain light:hidden" />
          {/* lazy: in dark mode (the default) it sits in display:none and is never fetched */}
          <Image src={HERO_POSTER_LIGHT} alt={t("posterAlt")} fill loading="lazy" sizes="(max-width: 768px) 125vw, (max-width: 1024px) 95vw, 68vw" className="hidden object-contain light:block" />
        </div>
        {mode === "3d" ? (
          <div className={cn("hero-build__canvas", ready && "hero-build__canvas--ready")}>
            <PCCanvas
              glows={glows}
              exploded={exploded}
              focus={focus}
              reduced={env.reduced}
              quality={env.quality === "high" ? "high" : "medium"}
              onReady={() => setReady(true)}
              onSelect={(id) => setOpen(true, id)}
            />
          </div>
        ) : null}
      </div>

      {/* controls */}
      <div className="relative z-10 mt-4 flex flex-col items-center gap-4">
        <p className="flex items-center gap-2 text-small text-soft">
          <MousePointerClick className="size-4 text-gold" aria-hidden="true" />
          {exploded ? t("tapHint") : t("dragHint")}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          {mode === "poster" && tier === "low" ? (
            <button
              type="button"
              onClick={start}
              className="chamfer inline-flex h-11 items-center gap-2 bg-molten px-5 text-[length:var(--step-small)] font-semibold text-on-molten transition-[background-color,transform] duration-200 hover:bg-amber active:scale-[0.97]"
            >
              <Rotate3d className="size-4" aria-hidden="true" />
              {t("view3d")}
            </button>
          ) : null}
          <button
            type="button"
            onClick={() => {
              // exploring needs the 3D scene: load it now if the device tier was waiting for a reason to
              start();
              setOpen(!exploded);
            }}
            aria-pressed={exploded}
            className="chamfer inline-flex h-11 items-center gap-2 bg-surface-2 px-5 text-[length:var(--step-small)] font-semibold text-ink transition-[background-color,transform] duration-200 hover:bg-surface-3 active:scale-[0.97]"
          >
            {exploded ? <X className="size-4" aria-hidden="true" /> : <Boxes className="size-4 text-gold" aria-hidden="true" />}
            {exploded ? t("close") : t("explore")}
          </button>
          {(Object.keys(GLOW_SETS) as Tone[]).map((tone) => (
            <fieldset key={tone} className={cn("items-center gap-1.5 rounded-full bg-surface-1/80 p-1.5", tone === "light" ? "hidden light:flex" : "flex light:hidden")}>
              <legend className="sr-only">{t("lighting")}</legend>
              {GLOW_SETS[tone].map((g) => (
                <label key={g.id} className="relative grid size-8 cursor-pointer place-items-center rounded-full" title={t(`glow.${g.id}`)}>
                  <input
                    type="radio"
                    name={`glow-${tone}`}
                    value={g.id}
                    checked={glowIds[tone] === g.id}
                    onChange={() => setGlowIds((cur) => ({ ...cur, [tone]: g.id }))}
                    className="peer sr-only"
                  />
                  <span
                    className="size-5 rounded-full ring-2 ring-transparent ring-offset-2 ring-offset-surface-1 transition-[box-shadow,transform] duration-200 peer-checked:ring-ink peer-focus-visible:ring-gold hover:scale-110"
                    style={{ background: g.value, boxShadow: `0 0 14px ${g.value}` }}
                  />
                  <span className="sr-only">{t(`glow.${g.id}`)}</span>
                </label>
              ))}
            </fieldset>
          ))}
        </div>

        <AnimatePresence>
          {exploded ? (
            <motion.div
              key="total"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-xl"
            >
              {/* phones: the parts as a list instead of floating cards */}
              <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:hidden">
                {BUILD_LABELS.map((l) => {
                  const p = labelItem(l);
                  return (
                    <li key={l.id}>
                      <Link href={p.href} className={cn("flex items-center gap-3 rounded-lg bg-surface-1/90 p-2 pe-3 ring-1 ring-line/5 transition-colors hover:bg-surface-2", focus === l.id && "ring-molten")}>
                        {p.image ? <Image src={p.image} alt="" width={48} height={48} className="size-12 rounded-md object-cover" /> : <span className="size-12 rounded-md bg-surface-3" />}
                        <span className="min-w-0 flex-1">
                          <span className="block text-small text-gold">{t(`parts.${l.id}`)}</span>
                          <span className="block truncate text-small font-medium text-ink">{p.name ?? t("psuFallback")}</span>
                        </span>
                        <span className="figure text-small text-ink">{p.price === null ? tc("askUs") : egp(p.price)}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
              <div className="mt-3 flex flex-col items-center justify-between gap-3 rounded-lg bg-surface-1/90 p-3 ring-1 ring-line/5 sm:flex-row lg:mt-0">
                <p className="text-small text-soft">
                  {t("listedTotal")} <span className="figure ms-1 text-body text-ink">{egp(buildTotal)}</span>
                </p>
                <a
                  href={quoteHref}
                  target="_blank"
                  rel="noopener"
                  className="chamfer inline-flex h-11 items-center gap-2 bg-molten px-5 text-[length:var(--step-small)] font-semibold text-on-molten transition-[background-color,transform] duration-200 hover:bg-amber active:scale-[0.97]"
                >
                  <MessageCircle className="size-4" aria-hidden="true" />
                  {t("quote")}
                  <ArrowUpRight className="size-4" aria-hidden="true" />
                </a>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </div>
  );
}
