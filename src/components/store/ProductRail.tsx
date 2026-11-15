"use client";

import { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { Product } from "@/data/types";
import { ProductTile } from "@/components/site/ProductTile";
import { cn } from "cn";

/** Pixels per second the rail drifts by on its own. */
const SPEED = 40;
/** How long a hand on the rail (a swipe, a wheel, an arrow) holds the drift. */
const HOLD_MS = 2500;

const reducedMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/**
 * A row of product cards that drifts on its own, endlessly: the cards run past in reading direction (right to left in
 * English), the list held twice so the seam never shows. It stops while the pointer or focus is on it, while it is off
 * screen, and for a moment after any swipe or arrow. Under reduced motion it is a plain snapping scroller.
 */
export function ProductRail({ products, label, className }: { products: Product[]; label: string; className?: string }) {
  const t = useTranslations("store");
  const track = useRef<HTMLUListElement>(null);
  const [auto, setAuto] = useState(false);
  const [edges, setEdges] = useState({ start: true, end: false });
  // read by the animation loop without restarting it
  const hold = useRef({ hover: false, focus: false, touch: false, until: 0, visible: true });

  // drift only where motion is welcome and there are enough cards to loop
  useEffect(() => {
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => setAuto(!mq.matches && products.length > 3);
    update();
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, [products.length]);

  // the edges matter only when the rail doesn't loop
  useEffect(() => {
    const el = track.current;
    if (!el || auto) return;
    const update = () => {
      // scrollLeft runs negative in right-to-left layouts
      const x = Math.abs(el.scrollLeft);
      setEdges({ start: x < 4, end: x + el.clientWidth >= el.scrollWidth - 4 });
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [products, auto]);

  useEffect(() => {
    const el = track.current;
    if (!el || !auto) return;
    const h = hold.current;
    const rtl = getComputedStyle(el).direction === "rtl";
    const sign = rtl ? -1 : 1;
    // one copy of the list, measured from the first card to the first card of the second copy
    const period = () => {
      const items = el.children;
      const first = items[0] as HTMLElement | undefined;
      const twin = items[products.length] as HTMLElement | undefined;
      return first && twin ? Math.abs(twin.offsetLeft - first.offsetLeft) : 0;
    };
    // the position is kept as a float here: scrollLeft rounds, which would stall a slow drift
    let pos = Math.abs(el.scrollLeft);
    let last = performance.now();
    let raf = 0;

    const tick = (now: number) => {
      const dt = Math.min(now - last, 64);
      last = now;
      const actual = Math.abs(el.scrollLeft);
      // someone else moved it (a swipe, the wheel, an arrow): follow them and hold for a moment
      const moved = Math.abs(actual - pos) > 2;
      if (moved) {
        pos = actual;
        h.until = now + HOLD_MS;
      }
      const span = period();
      if (span > 0 && h.visible && !h.hover && !h.focus && !h.touch && now > h.until) {
        pos += (SPEED * dt) / 1000;
        if (pos >= span) pos -= span;
        el.scrollLeft = sign * pos;
      } else if (span > 0 && pos >= span && !moved && !h.touch) {
        // once a hand-scroll settles past the first copy, wrap it too, so the end never runs out
        pos -= span;
        el.scrollLeft = sign * pos;
      }
      raf = requestAnimationFrame(tick);
    };

    const io = new IntersectionObserver(([e]) => (h.visible = e.isIntersecting));
    io.observe(el);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
    };
  }, [auto, products]);

  const go = (dir: 1 | -1) => {
    const el = track.current;
    if (!el) return;
    const rtl = getComputedStyle(el).direction === "rtl";
    const card = el.querySelector("li");
    const step = card ? card.getBoundingClientRect().width + 20 : el.clientWidth * 0.8;
    if (auto) {
      hold.current.until = performance.now() + HOLD_MS;
      // stepping back from the very start: jump to the same spot in the second copy first
      const twin = el.children[products.length] as HTMLElement | undefined;
      const span = twin ? Math.abs(twin.offsetLeft - (el.children[0] as HTMLElement).offsetLeft) : 0;
      if (dir < 0 && Math.abs(el.scrollLeft) < step && span) el.scrollLeft = (rtl ? -1 : 1) * (Math.abs(el.scrollLeft) + span);
    }
    el.scrollBy({ left: dir * step * (rtl ? -1 : 1), behavior: reducedMotion() ? "auto" : "smooth" });
  };

  const arrow = "absolute top-[38%] z-20 grid size-10 -translate-y-1/2 place-items-center rounded-full border border-surface-3 bg-ground/85 text-ink shadow-lg backdrop-blur-md transition-[opacity,border-color] hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand disabled:pointer-events-none disabled:opacity-0";
  const list = auto ? [...products, ...products] : products;

  return (
    <div
      className={cn("relative", className)}
      onPointerEnter={(e) => e.pointerType === "mouse" && (hold.current.hover = true)}
      onPointerLeave={() => (hold.current.hover = false)}
      onFocus={() => (hold.current.focus = true)}
      onBlur={(e) => !e.currentTarget.contains(e.relatedTarget) && (hold.current.focus = false)}
      onTouchStart={() => (hold.current.touch = true)}
      onTouchEnd={() => {
        hold.current.touch = false;
        hold.current.until = performance.now() + HOLD_MS;
      }}
    >
      <ul
        ref={track}
        aria-label={label}
        className={cn(
          "no-scrollbar -mx-5 flex gap-5 overflow-x-auto px-5 pt-1 pb-6 sm:-mx-6 sm:px-6 lg:-mx-10 lg:px-10",
          !auto && "snap-x snap-mandatory scroll-px-5 sm:scroll-px-6 lg:scroll-px-10"
        )}
      >
        {list.map((p, i) => {
          const twin = i >= products.length;
          return (
            <li key={`${twin ? "b" : "a"}-${p.slug}`} aria-hidden={twin || undefined} inert={twin || undefined} className={cn("w-[72vw] max-w-[280px] shrink-0 sm:w-[280px]", !auto && "snap-start")}>
              <ProductTile p={p} />
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => go(-1)} disabled={!auto && edges.start} aria-label={t("prev")} className={cn(arrow, "start-0 sm:-start-2")}>
        <ChevronLeft className="size-5 rtl:rotate-180" aria-hidden="true" />
      </button>
      <button type="button" onClick={() => go(1)} disabled={!auto && edges.end} aria-label={t("next")} className={cn(arrow, "end-0 sm:-end-2")}>
        <ChevronRight className="size-5 rtl:rotate-180" aria-hidden="true" />
      </button>
    </div>
  );
}
