"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTheme } from "next-themes";
import { useTranslations } from "next-intl";
import { Moon, Sun } from "lucide-react";
import { LOGO_ASPECT, LogoArt } from "./LogoArt";
import type { Theme } from "./ThemeProvider";
import { useTier } from "@/lib/quality";
import { cn } from "cn";

/*
 * The theme switch as one signature moment (about 1.8s):
 *   0.0–0.4  grow    the navbar logo lifts out of its slot and grows to the centre (Motion shared layout, layoutId),
 *                    the page dims behind it
 *   0.4–0.9  recolour the other version of the logo is revealed over it, top to bottom, with a glowing edge
 *   0.7–1.3  sweep   the whole page changes theme with the same top-to-bottom wipe (View Transitions API;
 *                    a short crossfade where it isn't supported)
 *   1.3–1.8  return  the logo shrinks back into the navbar, now in the new colours
 * Reduced motion: no grow, no wipes, a 250ms crossfade. Clicks during a run are ignored.
 */

type Phase = "idle" | "prep" | "lift" | "return";

const T = { lift: 400, wipeStart: 400, wipe: 500, sweepAt: 700, sweep: 600, returnAt: 1300, done: 1800 } as const;
const EASE = [0.65, 0, 0.35, 1] as const;
const LOGO_ID = "brand-logo";

type Ctx = { phase: Phase; from: Theme; to: Theme; toggle: () => void; theme: Theme | null };
const ThemeTransitionContext = createContext<Ctx | null>(null);

export function useThemeTransition() {
  const ctx = useContext(ThemeTransitionContext);
  if (!ctx) throw new Error("useThemeTransition must be used inside ThemeTransitionProvider");
  return ctx;
}

/**
 * next-themes owns the class. flushSync commits its state and runs its effect (which swaps the class on <html>) before
 * returning, so the class changes exactly once, inside the view-transition callback. Setting it by hand as well would
 * make next-themes swap it again a task later and restyle the whole page a second time.
 */
function applyTheme(next: Theme, setTheme: (t: string) => void) {
  flushSync(() => setTheme(next));
}

/** The short crossfade: reduced motion, the low tier, and the fallback where the full wipe can't run. */
function crossfade(run: () => void) {
  const el = document.documentElement;
  const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
  // A view-transition crossfade: the browser fades a snapshot of the old page into the new one on the compositor, so
  // the main thread only restyles once. (Transitioning every element's colours instead cost seconds on slow CPUs.)
  // Without the API the theme simply changes.
  if (!doc.startViewTransition) return run();
  doc
    .startViewTransition(() => {
      el.dataset.themeFade = "";
      el.classList.add("theme-switching");
      run();
    })
    .finished.finally(() => {
      delete el.dataset.themeFade;
      el.classList.remove("theme-switching");
    });
}

export function ThemeTransitionProvider({ children }: { children: React.ReactNode }) {
  const { resolvedTheme, setTheme } = useTheme();
  const reduced = useReducedMotion();
  // high: the logo grows, recolours and returns over the wipe; medium: the page wipe alone; low: a short crossfade
  const tier = useTier();
  const [phase, setPhase] = useState<Phase>("idle");
  const [dir, setDir] = useState<{ from: Theme; to: Theme }>({ from: "dark", to: "light" });
  const running = useRef(false);
  const timers = useRef<number[]>([]);

  useEffect(() => () => timers.current.forEach((t) => window.clearTimeout(t)), []);

  const theme = resolvedTheme === "light" || resolvedTheme === "dark" ? resolvedTheme : null;

  const toggle = useCallback(() => {
    if (running.current || !theme) return;
    running.current = true;
    const from = theme;
    const to: Theme = from === "dark" ? "light" : "dark";
    setDir({ from, to });
    const at = (ms: number, fn: () => void) => timers.current.push(window.setTimeout(fn, ms));
    const html = document.documentElement;
    const finish = () => {
      // normally already gone with the transition; only a skipped transition leaves it here
      if (html.classList.contains("theme-switching")) html.classList.remove("theme-switching");
      setPhase("idle");
      running.current = false;
      timers.current = [];
    };

    if (reduced || tier === "low") {
      crossfade(() => applyTheme(to, setTheme));
      at(280, finish);
      return;
    }
    if (tier === "medium") {
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
      if (!doc.startViewTransition) {
        crossfade(() => applyTheme(to, setTheme));
        at(280, finish);
        return;
      }
      doc
        .startViewTransition(() => {
          html.dataset.themeWipe = to;
          html.classList.add("theme-switching");
          applyTheme(to, setTheme);
        })
        .finished.finally(() => {
          delete html.dataset.themeWipe;
          html.classList.remove("theme-switching");
          finish();
        });
      return;
    }

    setPhase("prep");
    // one frame with the layoutId on the navbar logo, so the overlay copy has a box to grow from
    requestAnimationFrame(() => requestAnimationFrame(() => setPhase("lift")));

    at(T.sweepAt, () => {
      const doc = document as Document & { startViewTransition?: (cb: () => void) => { finished: Promise<void> } };
      if (doc.startViewTransition) {
        // Every change on <html> restyles the whole page, so they all ride on the one restyle the theme change forces:
        // the wipe flag and `theme-switching` (no other CSS transition runs under the wipe) go on inside the callback,
        // with the theme, and come off together once the transition is over.
        doc
          .startViewTransition(() => {
            html.dataset.themeWipe = to;
            html.classList.add("theme-switching");
            applyTheme(to, setTheme);
          })
          .finished.finally(() => {
            delete html.dataset.themeWipe;
            html.classList.remove("theme-switching");
          });
      } else {
        // the fallback crossfade is itself made of transitions
        crossfade(() => applyTheme(to, setTheme));
      }
    });
    at(T.returnAt, () => setPhase("return"));
    at(T.done, finish);
  }, [theme, reduced, setTheme, tier]);

  return (
    <ThemeTransitionContext.Provider value={{ phase, from: dir.from, to: dir.to, toggle, theme }}>
      {children}
      <TransitionOverlay phase={phase} from={dir.from} to={dir.to} />
    </ThemeTransitionContext.Provider>
  );
}

/** Dim layer and the large logo. It has its own view-transition name, so it stays live above the page wipe. */
function TransitionOverlay({ phase, from, to }: { phase: Phase; from: Theme; to: Theme }) {
  const active = phase === "lift" || phase === "return";
  return (
    <div aria-hidden="true" className={cn("pointer-events-none fixed inset-0 z-[90]", active && "pointer-events-auto")} style={{ viewTransitionName: active ? "theme-logo" : undefined }}>
      <AnimatePresence>
        {phase === "lift" ? (
          <motion.div
            key="dim"
            className="absolute inset-0 bg-shade/45"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: T.lift / 1000, ease: EASE }}
          />
        ) : null}
      </AnimatePresence>
      {phase === "lift" ? (
        <div className="absolute inset-0 grid place-items-center">
          <motion.div layoutId={LOGO_ID} transition={{ layout: { duration: T.lift / 1000, ease: EASE } }} className={cn("relative w-[min(64vw,440px)]", LOGO_ASPECT)}>
            {/* the old version is cut away from the top exactly as the new one is revealed, so nothing lingers beneath */}
            <motion.div
              className="absolute inset-0"
              initial={{ clipPath: "inset(0% 0 0 0)" }}
              animate={{ clipPath: "inset(100% 0 0 0)" }}
              transition={{ delay: T.wipeStart / 1000, duration: T.wipe / 1000, ease: EASE }}
            >
              <LogoArt variant={from} sizes="440px" />
            </motion.div>
            {/* the new version, revealed downward over the old one */}
            <motion.div
              className="absolute inset-0"
              initial={{ clipPath: "inset(0 0 100% 0)" }}
              animate={{ clipPath: "inset(0 0 0% 0)" }}
              transition={{ delay: T.wipeStart / 1000, duration: T.wipe / 1000, ease: EASE }}
            >
              <LogoArt variant={to} sizes="440px" />
            </motion.div>
            <motion.span
              className={cn("logo-wipe-edge", to === "light" ? "logo-wipe-edge--light" : "logo-wipe-edge--dark")}
              initial={{ top: "0%", opacity: 0 }}
              animate={{ top: "100%", opacity: [0, 1, 1, 0] }}
              transition={{ delay: T.wipeStart / 1000, duration: T.wipe / 1000, ease: EASE, opacity: { delay: T.wipeStart / 1000, duration: T.wipe / 1000, times: [0, 0.1, 0.85, 1] } }}
            />
          </motion.div>
        </div>
      ) : null}
    </div>
  );
}

/**
 * The navbar logo. Both theme versions are in the markup and CSS shows the right one, so the first paint is correct
 * before hydration. During a theme switch it hands its place to the overlay copy (same layoutId) and leaves a
 * same-size placeholder, so the logo is never shown twice and nothing shifts.
 */
export function NavbarLogo() {
  const { phase } = useThemeTransition();
  const box = cn("relative block h-[52px] shrink-0", LOGO_ASPECT);
  if (phase === "lift") return <span className={box} aria-hidden="true" />;
  const art = (
    <>
      <LogoArt variant="dark" sizes="64px" eager className="light:hidden" />
      <LogoArt variant="light" sizes="64px" eager className="hidden light:block" />
    </>
  );
  if (phase === "idle") {
    return (
      <span data-logo-target="" className={box}>
        {art}
      </span>
    );
  }
  return (
    <motion.span layoutId={LOGO_ID} data-logo-target="" transition={{ layout: { duration: (T.done - T.returnAt) / 1000, ease: EASE } }} className={box}>
      {art}
    </motion.span>
  );
}

const subscribeNoop = () => () => {};

/** Sun in dark mode (switch to light), moon in light mode. CSS picks the icon, so it's right before hydration. */
export function ThemeToggle({ className, variant = "icon" }: { className?: string; variant?: "icon" | "switch" }) {
  const { toggle, theme, phase } = useThemeTransition();
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const t = useTranslations("theme");
  const label = theme === "light" ? t("toDark") : t("toLight");
  if (variant === "switch") {
    // a pill track with a lit knob: moon at the start in dark mode, sun at the end in light mode
    return (
      <button
        type="button"
        onClick={toggle}
        aria-label={mounted && theme ? label : t("toLight")}
        aria-busy={phase !== "idle" || undefined}
        className={cn(
          "relative inline-flex h-10 w-16 shrink-0 items-center rounded-full border border-surface-3 bg-surface-1 p-1 transition-colors hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
          className
        )}
      >
        <span className="grid size-8 place-items-center rounded-full bg-gradient-to-r from-brand to-brand-2 text-[#0a0a0a] shadow-[0_6px_16px_-6px_var(--brand-glow)] transition-transform duration-300 light:translate-x-6 rtl:light:-translate-x-6">
          <Moon className="size-4 light:hidden" aria-hidden="true" />
          <Sun className="hidden size-4 light:block" aria-hidden="true" />
        </span>
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={mounted && theme ? label : undefined}
      aria-busy={phase !== "idle" || undefined}
      className={cn(
        "relative grid size-11 shrink-0 place-items-center rounded-(--radius) text-ink transition-colors duration-200 hover:bg-line/5 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none light:hover:text-molten",
        className
      )}
    >
      <Sun className="size-5 light:hidden" aria-hidden="true" />
      <Moon className="hidden size-5 light:block" aria-hidden="true" />
      {!mounted ? (
        <>
          <span className="sr-only light:hidden">{t("toLight")}</span>
          <span className="sr-only hidden light:inline">{t("toDark")}</span>
        </>
      ) : null}
    </button>
  );
}
