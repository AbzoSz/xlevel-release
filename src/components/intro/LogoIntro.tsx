"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { animate } from "motion/react";
import { createFire, type FireEmitter } from "./fire";
import { currentTier } from "@/lib/quality";
import {
  ART,
  BLADE_A,
  BLADE_A_POLY,
  BLADE_A_START,
  BLADE_B,
  BLADE_B_POLY,
  CROSS,
  EMBLEM_BOTTOM,
  LETTERS,
  RING,
  VIEW,
  WORD_TOP,
  dashSegments,
  polyClip,
  rectClip,
} from "./geometry";
import "./intro.css";

export const INTRO_SESSION_KEY = "xlevel-intro-seen";
const LOGO = "/brand/xlevel-logo-alpha.png";
/** Light mode: the whole blue-and-gold logo (its frame is the full VIEW box). Its black ground is screened away while it plays. */
const LOGO_LIGHT = "/brand/xlevel-logo-light.png";
const EASE_IN_OUT = [0.65, 0, 0.35, 1] as const;

/** Tells the page where the intro is: "handoff" (logo leaving, reveal the hero) and "done". */
function signal(detail: "handoff" | "done") {
  window.dispatchEvent(new CustomEvent("xlevel:intro", { detail }));
}

function ArtLayer({ clip, className, layer }: { clip?: string; className?: string; layer: string }) {
  return (
    <div className={`xl-intro__layer ${className ?? ""}`} data-layer={layer} style={clip ? { clipPath: clip } : undefined}>
      {/* lazy, like the light version below: each sits in display:none in the other theme and is then never fetched; the
          visible one is on screen, so it still loads at once (the art appears 1.6s into the animation) */}
      <Image src={LOGO} alt="" fill sizes="(max-width: 640px) 62vw, 470px" loading="lazy" draggable={false} />
    </div>
  );
}

/**
 * First-load intro: fire draws the X, it cools into the logo, the wordmark stamps in,
 * and the finished logo flies into the navbar. An overlay over a page that is already rendered.
 */
export function LogoIntro() {
  const t = useTranslations("intro");
  const [gone, setGone] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const html = document.documentElement;
    const mode = html.dataset.intro;
    const root = rootRef.current;
    if (!root || (mode !== "play" && mode !== "reduced")) {
      setGone(true);
      return;
    }

    const $ = <T extends Element>(sel: string) => root.querySelector<T>(sel)!;
    const $$ = <T extends Element>(sel: string) => Array.from(root.querySelectorAll<T>(sel));
    const box = $<HTMLDivElement>(".xl-intro__box");
    const backdrop = $<HTMLDivElement>(".xl-intro__bg");
    const skipBtn = $<HTMLButtonElement>(".xl-intro__skip");
    const full = $<HTMLDivElement>('[data-layer="full"]');
    const pieces = $$<HTMLDivElement>('.xl-intro__layer:not([data-layer="full"])');
    const lightArt = $<HTMLDivElement>(".xl-intro__light");
    const light = html.classList.contains("light");

    let disposed = false;
    let handedOff = false;
    const cleanups: (() => void)[] = [];

    const finish = () => {
      if (disposed) return;
      try {
        sessionStorage.setItem(INTRO_SESSION_KEY, "1");
      } catch {}
      html.dataset.intro = "done";
      signal("done");
      requestAnimationFrame(() => setGone(true));
    };

    /** Shared-element handoff: the overlay logo lands exactly on the navbar logo, then swaps for it. */
    const handoff = async (duration: number) => {
      if (handedOff) return;
      handedOff = true;
      full.style.opacity = "1";
      pieces.forEach((p) => (p.style.opacity = "0"));
      if (light) {
        // from here it is the navbar logo: whole and unclipped
        lightArt.style.clipPath = "none";
        lightArt.style.opacity = "1";
      }
      signal("handoff");
      animate(skipBtn, { opacity: 0 }, { duration: 0.15 });
      animate($(".xl-intro__fx"), { opacity: 0 }, { duration: 0.2 });
      animate(backdrop, { opacity: 0 }, { duration: (duration / 1000) * 0.9, ease: EASE_IN_OUT });

      const target = document.querySelector<HTMLElement>("[data-logo-target]");
      const from = box.getBoundingClientRect();
      if (target && target.offsetWidth > 0 && from.width > 0) {
        const t = target.getBoundingClientRect();
        // dark: the cut-out art (ART inside VIEW) lands on the navbar art; light: the whole frame lands on the navbar logo
        const s = light ? t.width / from.width : t.width / ((from.width * ART.w) / VIEW.w);
        const x = light ? t.left - from.left : t.left - from.left - (s * from.width * ART.x) / VIEW.w;
        const y = light ? t.top - from.top : t.top - from.top - (s * from.height * ART.y) / VIEW.h;
        await animate(box, { x, y, scale: s }, { duration: duration / 1000, ease: EASE_IN_OUT });
      } else {
        await animate(box, { opacity: 0, scale: 0.9 }, { duration: duration / 1000 });
      }
      finish();
    };

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") skip();
    };
    window.addEventListener("keydown", onKey);
    cleanups.push(() => window.removeEventListener("keydown", onKey));

    let skip = () => {
      handoff(320);
    };
    skipBtn.addEventListener("click", () => skip());

    if (mode === "reduced") {
      // No drawing, no particles: the static logo fades in, holds, and the page fades up.
      const t = window.setTimeout(async () => {
        signal("handoff");
        await animate(root, { opacity: 0 }, { duration: 0.4 });
        finish();
      }, 1100);
      skip = () => {
        window.clearTimeout(t);
        finish();
      };
      return () => {
        disposed = true;
        window.clearTimeout(t);
        cleanups.forEach((c) => c());
      };
    }

    /* ---- Full intro ---- */
    const svg = $<SVGSVGElement>("svg.xl-intro__svg");
    const canvas = $<HTMLCanvasElement>(".xl-intro__fire");
    const turbulence = $<SVGFETurbulenceElement>("#xl-flame-noise");
    const pathsA = $$<SVGPathElement>('[data-burn="a"]');
    const pathsB = $$<SVGPathElement>('[data-burn="b"]');
    const ringPath = $<SVGCircleElement>(".xl-intro__ring");
    const lenA = pathsA[0].getTotalLength();
    const lenB = pathsB[0].getTotalLength();
    const ringLen = 2 * Math.PI * RING.r;
    const CORE = 150;

    const prime = (paths: SVGPathElement[], len: number) =>
      paths.forEach((p) => {
        const core = p.dataset.role === "core";
        p.style.strokeDasharray = core ? `${CORE} ${len * 2}` : `${len} ${len}`;
        p.style.strokeDashoffset = core ? `${CORE}` : `${len}`;
      });
    prime(pathsA, lenA);
    prime(pathsB, lenB);
    ringPath.style.strokeDasharray = `${ringLen} ${ringLen}`;
    ringPath.style.strokeDashoffset = `${ringLen}`;

    // particles per tier (src/lib/quality.ts): all of them on high, half on medium, none on low (the strokes still draw)
    const tier = currentTier();
    const particles = tier === "high" ? 1 : tier === "medium" ? 0.5 : 0;
    let lastNoise = 0;
    const noFire: FireEmitter = { emitAt() {}, burst() {}, stop() {}, destroy() {} };
    const fire = particles
      ? createFire(canvas, (now) => {
          if (now - lastNoise > 70) {
            lastNoise = now;
            turbulence.setAttribute("seed", String((Math.random() * 100) | 0));
          }
        })
      : noFire;
    cleanups.push(() => fire.destroy());

    const toScreen = (x: number, y: number) => {
      const m = svg.getScreenCTM();
      if (!m) return { x, y };
      const p = new DOMPoint(x, y).matrixTransform(m);
      return { x: p.x, y: p.y };
    };

    const drawStroke = (paths: SVGPathElement[], len: number, p: number) => {
      const at = len * p;
      paths.forEach((path) => {
        path.style.strokeDashoffset = path.dataset.role === "core" ? `${CORE - at}` : `${len - at}`;
      });
      if (p <= 0 || p >= 1) return;
      const tip = paths[0].getPointAtLength(at);
      const back = paths[0].getPointAtLength(Math.max(0, at - 6));
      const a = toScreen(tip.x, tip.y);
      const b = toScreen(back.x, back.y);
      const d = Math.hypot(a.x - b.x, a.y - b.y) || 1;
      fire.emitAt(a.x, a.y, (a.x - b.x) / d, (a.y - b.y) / d, 4 * particles);
    };

    const burnA = { p: 0 };
    const burnB = { p: 0 };
    const flare = $<SVGCircleElement>(".xl-intro__flare");
    const ember = $<SVGCircleElement>(".xl-intro__ember");
    const burnGroup = $<SVGGElement>(".xl-intro__burn");
    const ringGroup = $<SVGGElement>(".xl-intro__ringgroup");
    const dashes = $$<SVGPathElement>(".xl-intro__dash");
    const shimmer = $<SVGFEDisplacementMapElement>("#xl-shimmer-map");
    const letters = $$<HTMLDivElement>('[data-layer^="letter"]');

    // anime.js is fetched only when the intro actually plays (once a session), not with the page
    let tl: { pause: () => unknown; play: () => unknown } | null = null;
    import("animejs").then(({ createTimeline, stagger }) => {
      if (disposed || handedOff) return;
      const timeline = createTimeline({ autoplay: true, onComplete: () => handoff(560) });
      tl = timeline;
      timeline
        .add(ember, { opacity: [0, 0.95], scale: [0.3, 1], duration: 300, ease: "outQuad" }, 0)
        .add(burnA, { p: [0, 1], duration: 680, ease: "inOutSine", onUpdate: () => drawStroke(pathsA, lenA, burnA.p) }, 300)
        .add(ember, { opacity: 0, duration: 260 }, 520)
        .add(burnB, { p: [0, 1], duration: 620, ease: "inOutSine", onUpdate: () => drawStroke(pathsB, lenB, burnB.p) }, 940)
        .call(() => {
          const c = toScreen(CROSS.x, CROSS.y);
          fire.burst(c.x, c.y, Math.round(70 * particles));
        }, 1200)
        .add(flare, { opacity: [0, 1, 0], scale: [0.2, 1.5], duration: 460, ease: "outQuad" }, 1180)
        // fire cools into metal: the real artwork fades in under the flames, the flames die back
        .add('[data-layer="blade-a"]', { opacity: [0, 1], duration: 520, ease: "outQuad" }, 1600)
        .add('[data-layer="blade-b"]', { opacity: [0, 1], duration: 520, ease: "outQuad" }, 1700)
        .add(burnGroup, { opacity: [1, 0], duration: 620, ease: "inQuad" }, 1700)
        .call(() => fire.stop(), 1800)
        // the dark ring draws round, then the dashed inner ring lights segment by segment
        .add(ringPath, { strokeDashoffset: [ringLen, 0], duration: 420, ease: "inOutQuad" }, 1650)
        .add(dashes, { opacity: [0, 1], duration: 140, ease: "outQuad", delay: stagger(11) }, 1960)
        .add('[data-layer="emblem"]', { opacity: [0, 1], duration: 300, ease: "outQuad" }, 2150)
        .add(ringGroup, { opacity: [1, 0], duration: 240 }, 2330)
        // LEVƎ⅃ stamps in letter by letter with a short heat shimmer
        .add(letters, { opacity: [0, 1], translateY: ["-26%", "0%"], scale: [1.22, 1], duration: 340, ease: "out(3)", delay: stagger(85) }, 2300)
        .add(shimmer, { scale: [26, 0], duration: 820, ease: "outQuad" }, 2300);
      if (light) {
        // the blue-and-gold logo is a different render, so it cools in whole, top to bottom, instead of piece by piece
        timeline.call(() => {
          animate(lightArt, { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"], opacity: [1, 1] }, { duration: 1.1, ease: EASE_IN_OUT });
        }, 1600);
      }
    });

    skip = () => {
      tl?.pause();
      fire.stop();
      handoff(320);
    };

    const onVisibility = () => (document.hidden ? tl?.pause() : !handedOff && tl?.play());
    document.addEventListener("visibilitychange", onVisibility);
    cleanups.push(() => document.removeEventListener("visibilitychange", onVisibility));

    return () => {
      disposed = true;
      tl?.pause();
      cleanups.forEach((c) => c());
    };
  }, []);

  if (gone) return null;

  const dashPaths = dashSegments();
  return (
    <div ref={rootRef} className="xl-intro">
      <div className="xl-intro__bg" />
      <canvas className="xl-intro__fire xl-intro__fx" aria-hidden="true" />
      <div className="xl-intro__box" aria-hidden="true">
        <div
          className="xl-intro__art"
          style={{
            left: `${(ART.x / VIEW.w) * 100}%`,
            top: `${(ART.y / VIEW.h) * 100}%`,
            width: `${(ART.w / VIEW.w) * 100}%`,
            height: `${(ART.h / VIEW.h) * 100}%`,
          }}
        >
          <ArtLayer layer="emblem" clip={rectClip(0, 0, VIEW.w, EMBLEM_BOTTOM)} />
          <ArtLayer layer="blade-a" clip={polyClip(BLADE_A_POLY)} />
          <ArtLayer layer="blade-b" clip={polyClip(BLADE_B_POLY)} />
          <div className="xl-intro__letters">
            {LETTERS.map(([x0, x1], i) => (
              <ArtLayer key={i} layer={`letter-${i}`} clip={rectClip(x0, WORD_TOP, x1, VIEW.h)} />
            ))}
          </div>
          <ArtLayer layer="full" className="xl-intro__full" />
        </div>
        <div className="xl-intro__light">
          <Image src={LOGO_LIGHT} alt="" fill sizes="(max-width: 640px) 78vw, 600px" loading="lazy" draggable={false} />
        </div>

        <svg className="xl-intro__svg xl-intro__fx" viewBox={`0 0 ${VIEW.w} ${VIEW.h}`}>
          <defs>
            <linearGradient id="xl-heat" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" style={{ stopColor: "var(--xl-heat-1)" }} />
              <stop offset="0.35" style={{ stopColor: "var(--xl-heat-2)" }} />
              <stop offset="0.65" style={{ stopColor: "var(--xl-heat-3)" }} />
              <stop offset="1" style={{ stopColor: "var(--xl-heat-4)" }} />
            </linearGradient>
            <radialGradient id="xl-flare">
              <stop offset="0" style={{ stopColor: "var(--xl-core)" }} />
              <stop offset="0.25" style={{ stopColor: "var(--xl-heat-1)" }} />
              <stop offset="0.6" style={{ stopColor: "var(--xl-heat-3)" }} stopOpacity="0.55" />
              <stop offset="1" style={{ stopColor: "var(--xl-heat-4)" }} stopOpacity="0" />
            </radialGradient>
            <filter id="xl-flame" x="-30%" y="-30%" width="160%" height="160%">
              <feTurbulence id="xl-flame-noise" type="fractalNoise" baseFrequency="0.018 0.045" numOctaves="2" seed="3" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="18" xChannelSelector="R" yChannelSelector="G" result="flicker" />
              <feGaussianBlur in="flicker" stdDeviation="14" result="glow" />
              <feMerge>
                <feMergeNode in="glow" />
                <feMergeNode in="flicker" />
              </feMerge>
            </filter>
            <filter id="xl-shimmer" x="-10%" y="-20%" width="120%" height="140%">
              <feTurbulence type="turbulence" baseFrequency="0.012 0.09" numOctaves="1" seed="7" result="n" />
              <feDisplacementMap id="xl-shimmer-map" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>

          <circle className="xl-intro__ember" cx={BLADE_A_START.x} cy={BLADE_A_START.y} r="46" fill="url(#xl-flare)" />

          <g className="xl-intro__burn" filter="url(#xl-flame)" fill="none" strokeLinecap="butt">
            {(["a", "b"] as const).map((k) => {
              const d = k === "a" ? BLADE_A : BLADE_B;
              return (
                <g key={k}>
                  <path data-burn={k} data-role="glow" d={d} style={{ stroke: "var(--xl-heat-4)" }} strokeOpacity="0.55" strokeWidth="132" />
                  <path data-burn={k} data-role="body" d={d} stroke="url(#xl-heat)" strokeWidth="78" />
                  <path data-burn={k} data-role="core" d={d} style={{ stroke: "var(--xl-core)" }} strokeWidth="22" />
                </g>
              );
            })}
          </g>

          <circle className="xl-intro__flare" cx={CROSS.x} cy={CROSS.y} r="150" fill="url(#xl-flare)" />

          <g className="xl-intro__ringgroup" fill="none">
            <circle className="xl-intro__ring" cx={RING.cx} cy={RING.cy} r={RING.r} style={{ stroke: "var(--xl-ring)" }} strokeWidth="14" transform={`rotate(-90 ${RING.cx} ${RING.cy})`} />
            {dashPaths.map((d, i) => (
              <path key={i} className="xl-intro__dash" d={d} style={{ stroke: "var(--xl-dash)" }} strokeWidth="9" strokeLinecap="round" />
            ))}
          </g>
        </svg>
      </div>
      <button type="button" className="xl-intro__skip">
        {t("skip")}
      </button>
    </div>
  );
}
