"use client";

import { motion } from "motion/react";
import { transitionWithDelay } from "./motion-utils";
import { radarCssVars, useRadarStable } from "./radar-context";

export interface RadarGridProps {
  /** Show level value labels. Default: true */
  showLabels?: boolean;
  /** Grid line stroke color. Default: var(--border) */
  stroke?: string;
  /** Grid line stroke opacity. Default: 0.6 */
  strokeOpacity?: number;
  /** Additional class name */
  className?: string;
}

export function RadarGrid({
  showLabels = true,
  stroke = radarCssVars.border,
  strokeOpacity = 0.6,
  className = "",
}: RadarGridProps) {
  const {
    metrics,
    radius,
    levels,
    animate,
    enterTransition,
    staggerScale,
    enterDurationMs,
    motionReplayKey,
    getAngle,
  } = useRadarStable();

  const durationFactor = enterDurationMs / 1100;
  const gridStagger = 0.08 * staggerScale * durationFactor;


  const labelDelay = levels * gridStagger * 0.5;

  return (
    <g className={className}>
      {/* Concentric grid circles */}
      {[...new Array(levels)].map((_, i) => {
        const targetRadius = ((i + 1) * radius) / levels;
        return (
          <motion.g
            animate={{ scale: 1, opacity: 1 }}
            initial={
              animate ? { scale: 0, opacity: 0 } : { scale: 1, opacity: 1 }
            }
            // biome-ignore lint/suspicious/noArrayIndexKey: Static grid levels
            key={`grid-${i}-${motionReplayKey}`}
            style={{ transformOrigin: "0px 0px" }}
            transition={
              animate
                ? transitionWithDelay(enterTransition, i * gridStagger, {
                    type: "spring",
                    stiffness: 100,
                    damping: 15,
                    mass: 1,
                  })
                : undefined
            }
          >
            {/* X Level: rings are drawn from the same angles as the data and axes (the stock LineRadial was offset by
                half a step, which showed as inverted triangles on three-axis charts) */}
            <path
              d={`M ${metrics.map((_, m) => `${targetRadius * Math.cos(getAngle(m))},${targetRadius * Math.sin(getAngle(m))}`).join(" L ")} Z`}
              fill="none"
              stroke={stroke}
              strokeLinejoin="round"
              strokeOpacity={strokeOpacity}
              strokeWidth={1}
            />
          </motion.g>
        );
      })}

      {/* Grid level labels */}
      {showLabels &&
        [...new Array(levels)].map((_, i) => (
          <motion.g
            animate={{ opacity: 1 }}
            initial={animate ? { opacity: 0 } : { opacity: 1 }}
            // biome-ignore lint/suspicious/noArrayIndexKey: Static grid levels
            key={`level-label-${i}-${motionReplayKey}`}
            transition={
              animate
                ? transitionWithDelay(
                    enterTransition,
                    labelDelay + i * 0.06 * durationFactor
                  )
                : undefined
            }
          >
            <text
              dominantBaseline="middle"
              fill={radarCssVars.foregroundMuted}
              fontSize={9}
              textAnchor="start"
              x={4}
              y={-((i + 1) * radius) / levels}
            >
              {((i + 1) * 100) / levels}
            </text>
          </motion.g>
        ))}
    </g>
  );
}

RadarGrid.displayName = "RadarGrid";

export default RadarGrid;
