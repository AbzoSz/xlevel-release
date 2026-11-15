/*
 * The X Level logo, traced in the pixel space of public/brand/xlevel-logo.png (1341×1173).
 * Measured from the artwork (brightness scans), not guessed: see design-refs/OUR-DESIGN.md.
 */

export const VIEW = { w: 1341, h: 1173 } as const;

/** Where the trimmed alpha artwork (xlevel-logo-alpha.png, 1032×918) sits inside the full canvas. */
export const ART = { x: 152, y: 126, w: 1032, h: 918 } as const;

/** Blade centrelines, in drawing order. A runs top-left → bottom-right, B is the gold sabre top-right → bottom-left. */
export const BLADE_A = "M386 142 L958 772";
export const BLADE_B = "M950 142 Q700 420 386 772";
export const BLADE_A_START = { x: 386, y: 142 };

/** Where the blades cross: the flare. */
export const CROSS = { x: 668, y: 452 };

/** The dark outer ring and the dashed glowing inner ring. */
export const RING = { cx: 668, cy: 463, r: 362 };
export const DASH_RING = { cx: 668, cy: 463, r: 247, segments: 28, fill: 0.42 };

/** Clip polygons on the artwork for each blade (canvas px). */
export const BLADE_A_POLY: [number, number][] = [[296, 132], [484, 132], [1052, 792], [862, 792]];
export const BLADE_B_POLY: [number, number][] = [[856, 132], [1048, 132], [486, 792], [294, 792]];

/** Everything above the wordmark. */
export const EMBLEM_BOTTOM = 805;

/** The wordmark LEVƎ⅃, letter by letter (x ranges in canvas px), and its vertical band. */
export const WORD_TOP = 812;
export const LETTERS: [number, number][] = [[152, 326], [332, 519], [520, 823], [824, 1011], [1014, 1184]];

/** Canvas px → percentage of the artwork box, for clip-path. */
export const artPct = (x: number, y: number) =>
  [((x - ART.x) / ART.w) * 100, ((y - ART.y) / ART.h) * 100] as const;

export const polyClip = (pts: [number, number][]) =>
  `polygon(${pts
    .map(([x, y]) => artPct(x, y))
    .map(([px, py]) => `${px.toFixed(2)}% ${py.toFixed(2)}%`)
    .join(", ")})`;

/** inset() clip for a rectangle in canvas px. */
export const rectClip = (x0: number, y0: number, x1: number, y1: number) => {
  const [l, t] = artPct(x0, y0);
  const [r, b] = artPct(x1, y1);
  return `inset(${Math.max(0, t).toFixed(2)}% ${Math.max(0, 100 - r).toFixed(2)}% ${Math.max(0, 100 - b).toFixed(2)}% ${Math.max(0, l).toFixed(2)}%)`;
};

/** Arc segments for the dashed ring, starting at 12 o'clock and running clockwise. */
export function dashSegments() {
  const { cx, cy, r, segments, fill } = DASH_RING;
  const step = (Math.PI * 2) / segments;
  return Array.from({ length: segments }, (_, i) => {
    const a0 = -Math.PI / 2 + i * step;
    const a1 = a0 + step * fill;
    const p = (a: number) => `${(cx + r * Math.cos(a)).toFixed(1)} ${(cy + r * Math.sin(a)).toFixed(1)}`;
    return `M${p(a0)} A${r} ${r} 0 0 1 ${p(a1)}`;
  });
}
