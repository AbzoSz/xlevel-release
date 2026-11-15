"use client";

import { motion, type Variants } from "motion/react";
import { useEffect, useRef, useState, type ComponentProps, type ElementType } from "react";

const EASE = [0.16, 1, 0.3, 1] as const;

const group: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07, delayChildren: 0.05 } },
};

const item: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: EASE } },
};

type Tag = "div" | "section" | "ul" | "ol" | "li" | "header" | "footer" | "article" | "p" | "h2" | "h3" | "span" | "figure" | "dl";

/**
 * A block whose RevealItem children rise in one after another, once, as it enters the viewport.
 * Anything already scrolled past when it mounts (a late hydration, a jump link) is shown at once.
 */
export function Reveal({ as = "div", amount = 0.2, ...props }: { as?: Tag; amount?: number } & ComponentProps<typeof motion.div>) {
  const Comp = motion[as] as ElementType;
  const ref = useRef<HTMLElement>(null);
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([e]) => {
        if (e.isIntersecting || e.boundingClientRect.bottom < 0) {
          setShown(true);
          io.disconnect();
        }
      },
      { threshold: amount }
    );
    io.observe(el);
    return () => io.disconnect();
  }, [amount]);

  return <Comp ref={ref} initial="hidden" animate={shown ? "show" : "hidden"} variants={group} {...props} />;
}

export function RevealItem({ as = "div", ...props }: { as?: Tag } & ComponentProps<typeof motion.div>) {
  const Comp = motion[as] as ElementType;
  return <Comp data-reveal="" variants={item} {...props} />;
}
