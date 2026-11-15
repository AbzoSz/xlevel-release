"use client";

import Image from "next/image";
import { useEffect, useRef } from "react";
import {
  animate,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowUpRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { heroParts, type Part } from "@/data/site";
import { products } from "@/lib/catalog";
import { useFormat } from "@/lib/format";
import { HERO_POSTER } from "@/components/pc3d/poster";
import "./hero-pc.css";
import { ProductImage } from "@/components/shop/ProductImage";

const SPRING = { stiffness: 120, damping: 18, mass: 0.6 };

export function HeroPC({ sectionRef }: { sectionRef: React.RefObject<HTMLElement | null> }) {
  const reduced = useReducedMotion();
  const t = useTranslations("heroBuild");
  const stageRef = useRef<HTMLDivElement>(null);

  // idle float: an eased rise and settle, never a linear bob
  const floatY = useMotionValue(0);
  const shadowScale = useTransform(floatY, [-18, 0], [0.8, 1]);
  const shadowBlur = useTransform(floatY, [-18, 0], ["blur(18px)", "blur(10px)"]);
  const shadowOpacity = useTransform(floatY, [-18, 0], [0.55, 0.9]);
  const glowOpacity = useTransform(floatY, [-18, 0], [0.6, 0.95]);

  // cursor tilt, spring-smoothed
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, SPRING);
  const rotateY = useSpring(ry, SPRING);

  // scroll parallax: the PC drops back slower than the field behind it
  const { scrollYProgress } = useScroll({ target: sectionRef, offset: ["start start", "end start"] });
  const pcY = useTransform(scrollYProgress, [0, 1], [0, 150]);
  const fieldY = useTransform(scrollYProgress, [0, 1], [0, 60]);

  useEffect(() => {
    if (reduced) return;
    const float = animate(floatY, [0, -18, 0], { duration: 6.5, ease: "easeInOut", repeat: Infinity });

    const touch = window.matchMedia("(hover: none)").matches;
    if (touch) {
      // no gyroscope: a gentle sway instead
      const sway = animate(ry, [-5, 5, -5], { duration: 9, ease: "easeInOut", repeat: Infinity });
      const nod = animate(rx, [1.5, -1.5, 1.5], { duration: 11, ease: "easeInOut", repeat: Infinity });
      return () => {
        float.stop();
        sway.stop();
        nod.stop();
      };
    }

    const section = sectionRef.current;
    const onMove = (e: PointerEvent) => {
      const r = stageRef.current?.getBoundingClientRect();
      if (!r) return;
      const nx = ((e.clientX - (r.left + r.width / 2)) / r.width) * 2;
      const ny = ((e.clientY - (r.top + r.height / 2)) / r.height) * 2;
      ry.set(Math.max(-1, Math.min(1, nx)) * 9);
      rx.set(Math.max(-1, Math.min(1, ny)) * -6);
    };
    const onLeave = () => {
      rx.set(0);
      ry.set(0);
    };
    section?.addEventListener("pointermove", onMove);
    section?.addEventListener("pointerleave", onLeave);
    return () => {
      float.stop();
      section?.removeEventListener("pointermove", onMove);
      section?.removeEventListener("pointerleave", onLeave);
    };
  }, [reduced, floatY, rx, ry, sectionRef]);

  // pause the RGB pulse and embers when the hero is off screen
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => el.toggleAttribute("data-offscreen", !e.isIntersecting));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={stageRef} className="hero-pc relative">
      <motion.div aria-hidden="true" className="hero-pc__field" style={{ y: fieldY }}>
        <div className="hero-pc__embers">
          {Array.from({ length: 12 }, (_, i) => (
            <span key={i} style={{ "--i": i } as React.CSSProperties} />
          ))}
        </div>
      </motion.div>

      <motion.div className="hero-pc__depth" style={{ y: pcY }}>
        <motion.div aria-hidden="true" className="hero-pc__glow" style={{ opacity: glowOpacity }} />
        <motion.div
          aria-hidden="true"
          className="hero-pc__shadow"
          style={{ scaleX: shadowScale, scaleY: shadowScale, filter: shadowBlur, opacity: shadowOpacity }}
        />
        <motion.div style={{ y: floatY }}>
          <motion.div className="hero-pc__tilt" style={{ rotateX, rotateY }}>
            <div className="hero-pc__frame">
              <Image
                src={HERO_POSTER}
                alt={t("posterAlt")}
                fill
                priority
                sizes="(max-width: 768px) 92vw, (max-width: 1280px) 50vw, 640px"
                className="object-contain"
              />
              {heroParts.map((part) => (
                <Hotspot key={part.id} part={part} />
              ))}
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </div>
  );
}

function Hotspot({ part }: { part: Part }) {
  const t = useTranslations("heroBuild");
  const tc = useTranslations("common");
  const { egp } = useFormat();
  const p = part.product ? products[part.product] : undefined;
  const label = t(`parts.${part.id}`);
  const name = p?.name ?? t("psuFallback");
  return (
    <Popover>
      <PopoverTrigger
        openOnHover
        delay={60}
        closeDelay={120}
        render={
          <button
            type="button"
            className="hotspot"
            style={{ left: `${part.x}%`, top: `${part.y}%` }}
            aria-label={t("hotspotLabel", { part: label, name })}
          />
        }
      >
        <span className="hotspot__ring" aria-hidden="true" />
        <span className="hotspot__core" aria-hidden="true" />
      </PopoverTrigger>
      <PopoverContent
        side="top"
        sideOffset={14}
        className="w-[min(18rem,calc(100vw-32px))] gap-3 rounded-(--radius) bg-surface-2 p-3 shadow-(--shadow-float) ring-0" // taste-skill-ignore: popover floats
      >
        <div className="flex gap-3">
          {p?.images[0] ? (
            <ProductImage src={p.images[0]} alt="" width={72} height={72} className="size-[72px] shrink-0 rounded-(--radius)" />
          ) : null}
          <div className="min-w-0">
            <p className="text-small text-soft">{label}</p>
            <p className="text-body leading-snug font-medium text-ink">{name}</p>
            {p ? <p className="figure mt-1 text-body text-gold">{egp(p.price)}</p> : null}
          </div>
        </div>
        <Link
          href={part.href}
          className="flex items-center justify-between rounded-(--radius) bg-surface-3 px-3 py-2.5 text-small font-medium text-ink transition-colors duration-200 hover:bg-gunmetal"
        >
          {p ? tc("viewProduct") : t("askPsu")}
          <ArrowUpRight className="size-4 text-gold" aria-hidden="true" />
        </Link>
      </PopoverContent>
    </Popover>
  );
}
