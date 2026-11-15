"use client";

import { useRef } from "react";
import { motion, useMotionTemplate, useMotionValue, useReducedMotion, useSpring, useTransform } from "motion/react";
import { cn } from "cn";

const SPRING = { stiffness: 160, damping: 20, mass: 0.5 };

/**
 * A frame that leans toward the pointer and carries a soft light where the pointer is.
 * Touch and reduced motion get a still frame.
 */
export function TiltFrame({
  children,
  className,
  max = 6,
  glare = true,
}: {
  children: React.ReactNode;
  className?: string;
  max?: number;
  glare?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rx = useSpring(useTransform(py, [0, 1], [max, -max]), SPRING);
  const ry = useSpring(useTransform(px, [0, 1], [-max, max]), SPRING);
  const gx = useTransform(px, (v) => `${v * 100}%`);
  const gy = useTransform(py, (v) => `${v * 100}%`);
  const light = useMotionTemplate`radial-gradient(420px circle at ${gx} ${gy}, rgb(255 214 150 / 0.14), transparent 60%)`;

  return (
    <motion.div
      ref={ref}
      className={cn("relative [perspective:1000px]", className)}
      onPointerMove={(e) => {
        if (reduced || e.pointerType !== "mouse") return;
        const r = ref.current!.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width);
        py.set((e.clientY - r.top) / r.height);
      }}
      onPointerLeave={() => {
        px.set(0.5);
        py.set(0.5);
      }}
    >
      <motion.div className="relative h-full w-full [transform-style:preserve-3d]" style={reduced ? undefined : { rotateX: rx, rotateY: ry }}>
        {children}
        {glare && !reduced ? <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-[inherit]" style={{ background: light }} /> : null}
      </motion.div>
    </motion.div>
  );
}
