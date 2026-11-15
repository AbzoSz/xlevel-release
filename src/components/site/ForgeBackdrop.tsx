"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "motion/react";

/**
 * The page's light: a fixed layer behind everything. Molten pools of light drift at different
 * speeds as the page scrolls, two soft beams cross like the streaks in the store's product art,
 * and a film grain keeps every gradient smooth (no banding).
 */
export function ForgeBackdrop() {
  const reduced = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const slow = useTransform(scrollYProgress, [0, 1], ["0vh", reduced ? "0vh" : "-30vh"]);
  const fast = useTransform(scrollYProgress, [0, 1], ["0vh", reduced ? "0vh" : "-70vh"]);
  const turn = useTransform(scrollYProgress, [0, 1], [reduced ? 0 : -8, reduced ? 0 : 10]);

  return (
    <div aria-hidden="true" className="forge">
      <motion.div className="forge__pool forge__pool--hero" style={{ y: slow }} />
      <motion.div className="forge__pool forge__pool--ember" style={{ y: fast }} />
      <motion.div className="forge__pool forge__pool--gold" style={{ y: slow }} />
      <motion.div className="forge__beams" style={{ rotate: turn, y: slow }}>
        <span />
        <span />
        <span />
      </motion.div>
      <div className="forge__vignette" />
      <div className="forge__grain" />
    </div>
  );
}
