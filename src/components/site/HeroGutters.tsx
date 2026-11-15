import type { CSSProperties } from "react";
import { cn } from "cn";

/** A neon outline: the colour as the stroke, with a tight and a wide glow behind it. */
const neon = (color: string): CSSProperties => ({
  color,
  filter: `drop-shadow(0 0 6px color-mix(in srgb, ${color} 70%, transparent)) drop-shadow(0 0 18px color-mix(in srgb, ${color} 35%, transparent))`,
});

const BLUE = "var(--accent-blue)";
const ORANGE = "var(--brand)";

/** Each piece bobs on its own beat, so the two columns never move in step. */
function Bob({ delay, dur = 6, className, children }: { delay: number; dur?: number; className?: string; children: React.ReactNode }) {
  return (
    <div className={cn("hero-bob", className)} style={{ animationDelay: `${delay}s`, animationDuration: `${dur}s` }}>
      {children}
    </div>
  );
}

function Key({ k, lit }: { k: string; lit?: boolean }) {
  return (
    <span
      className="grid size-11 place-items-center rounded-lg border font-display text-sm font-black"
      style={
        lit
          ? {
              borderColor: "color-mix(in srgb, var(--brand) 90%, transparent)",
              background: "color-mix(in srgb, var(--brand) 22%, transparent)",
              color: "#fff",
              boxShadow: "0 0 18px -2px color-mix(in srgb, var(--brand) 70%, transparent), inset 0 -3px 0 color-mix(in srgb, var(--brand) 50%, transparent)",
            }
          : {
              borderColor: "color-mix(in srgb, var(--brand) 40%, transparent)",
              background: "color-mix(in srgb, var(--brand) 6%, transparent)",
              color: "var(--brand)",
              boxShadow: "inset 0 -3px 0 color-mix(in srgb, var(--brand) 25%, transparent)",
            }
      }
    >
      {k}
    </span>
  );
}

const column = "pointer-events-none absolute inset-y-0 z-0 hidden w-[calc((100%-80rem)/2+1.5rem)] flex-col items-center justify-center gap-10 [mask-image:linear-gradient(to_bottom,transparent,#000_18%,#000_82%,transparent)] min-[1480px]:flex";

/**
 * The gamer's desk in the hero's side margins on wide screens: a controller, WASD and a crosshair on the left; a headset,
 * an FPS readout and a mouse on the right. Pure decoration, drawn in the theme's orange and blue.
 */
export function HeroGutters() {
  return (
    <>
      <div aria-hidden="true" className={cn(column, "left-0")}>
        <div className="absolute inset-y-[12%] right-0 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />
        <Bob delay={0} className="w-[78%] max-w-[190px]">
          <div className="-rotate-12" style={neon(BLUE)}>
            <svg viewBox="0 0 200 130" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" className="w-full">
              <path d="M52 18h96c24 0 38 14 44 40l7 34c4 22-14 34-30 22l-24-18H55l-24 18c-16 12-34 0-30-22l7-34c6-26 20-40 44-40z" fill="currentColor" fillOpacity="0.06" />
              <path d="M78 18c2-6 6-9 12-9h20c6 0 10 3 12 9" opacity="0.6" />
              <path d="M46 52h10v-10h10v10h10v10H66v10H56V62H46z" fill="currentColor" fillOpacity="0.25" />
              <circle cx="146" cy="42" r="6" />
              <circle cx="160" cy="56" r="6" fill="currentColor" fillOpacity="0.5" />
              <circle cx="132" cy="56" r="6" />
              <circle cx="146" cy="70" r="6" />
              <circle cx="80" cy="84" r="12" />
              <circle cx="80" cy="84" r="5" fill="currentColor" fillOpacity="0.35" />
              <circle cx="120" cy="84" r="12" />
              <circle cx="120" cy="84" r="5" fill="currentColor" fillOpacity="0.35" />
              <path d="M92 46h16" opacity="0.6" />
            </svg>
          </div>
        </Bob>
        <Bob delay={-2} dur={7}>
          <div dir="ltr" className="flex flex-col items-center gap-1.5">
            <Key k="W" lit />
            <div className="flex gap-1.5">
              <Key k="A" />
              <Key k="S" />
              <Key k="D" />
            </div>
          </div>
        </Bob>
        <Bob delay={-4} dur={5} className="w-14 opacity-70">
          <div style={neon(BLUE)}>
            <svg viewBox="0 0 100 100" fill="none" stroke="currentColor" strokeWidth="2" className="hero-spin w-full">
              <circle cx="50" cy="50" r="30" opacity="0.6" />
              <circle cx="50" cy="50" r="3" fill="currentColor" />
              <path d="M50 6v22M50 72v22M6 50h22M72 50h22" />
              <path d="M22 22l6 6M78 22l-6 6M22 78l6-6M78 78l-6-6" opacity="0.4" />
            </svg>
          </div>
        </Bob>
      </div>

      <div aria-hidden="true" className={cn(column, "right-0")}>
        <div className="absolute inset-y-[12%] left-0 w-px bg-gradient-to-b from-transparent via-white/10 to-transparent" />
        <Bob delay={-1} dur={6.5} className="w-[62%] max-w-[150px]">
          <div className="rotate-6" style={neon(ORANGE)}>
            <svg viewBox="0 0 160 170" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="w-full">
              <path d="M24 98V82a56 56 0 0 1 112 0v16" />
              <path d="M36 70a46 46 0 0 1 88 0" opacity="0.45" />
              <rect x="12" y="90" width="32" height="56" rx="13" fill="currentColor" fillOpacity="0.08" />
              <rect x="116" y="90" width="32" height="56" rx="13" fill="currentColor" fillOpacity="0.08" />
              <path d="M22 104v28M138 104v28" strokeWidth="4" opacity="0.7" />
              <path d="M28 146c4 16 18 22 40 20" />
              <circle cx="71" cy="166" r="3.5" fill="currentColor" />
            </svg>
          </div>
        </Bob>
        <Bob delay={-3} dur={5.5}>
          <div
            dir="ltr"
            className="w-36 rounded-lg border px-3 py-2 font-mono text-[10px] tracking-widest uppercase backdrop-blur-sm"
            style={{ borderColor: "color-mix(in srgb, var(--accent-blue) 35%, transparent)", background: "color-mix(in srgb, var(--accent-blue) 6%, transparent)", color: "var(--accent-blue)" }}
          >
            <div className="flex justify-between">
              <span className="opacity-60">FPS</span>
              <span className="font-bold">240</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="opacity-60">Ping</span>
              <span className="font-bold">12ms</span>
            </div>
            <div className="mt-2 h-1.5 overflow-hidden rounded-full" style={{ background: "color-mix(in srgb, var(--accent-blue) 15%, transparent)" }}>
              <div className="hero-meter h-full w-[92%] rounded-full" style={{ background: "var(--accent-blue)", boxShadow: "0 0 8px var(--accent-blue)" }} />
            </div>
          </div>
        </Bob>
        <Bob delay={-5} dur={6} className="w-14">
          <div className="-rotate-12" style={neon(ORANGE)}>
            <svg viewBox="0 0 100 150" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" className="w-full">
              <rect x="10" y="8" width="80" height="134" rx="40" fill="currentColor" fillOpacity="0.06" />
              <path d="M50 8v52M10 60h80" opacity="0.5" />
              <rect x="44" y="24" width="12" height="22" rx="6" fill="currentColor" fillOpacity="0.35" />
              <path d="M14 78c2 18 8 36 18 48" strokeWidth="4" opacity="0.8" />
            </svg>
          </div>
        </Bob>
      </div>
    </>
  );
}
