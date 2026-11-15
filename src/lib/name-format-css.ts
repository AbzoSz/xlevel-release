import type { NameFormat } from "./site-settings-shared";

const FONTS = { display: "var(--font-display)", heading: "var(--font-heading)", body: "var(--font-sans)" } as const;
const SIZES = { sm: "15px", lg: "19px", xl: "21px" } as const;

/**
 * The CSS for the admin's product name format (lib/site-settings.ts). `scope` is the selector the names sit in and
 * `name` the names' own: `body .product-name` on the store, the preview's own class in the admin. Every value comes from a fixed list, never from free text.
 * Plain (unlayered) rules, so they win over the Tailwind utilities on each name without !important.
 */
export function nameFormatCss(f: NameFormat, scope = "body", name = ".product-name"): string {
  const all: string[] = [];
  if (f.font !== "default") all.push(`font-family:${FONTS[f.font]}`);
  if (f.case !== "default") all.push(`text-transform:${f.case};letter-spacing:${f.case === "uppercase" ? "0.02em" : "normal"}`);
  if (f.weight !== "default") all.push(`font-weight:${f.weight}`);
  const tile: string[] = [];
  if (f.size !== "default") tile.push(`font-size:${SIZES[f.size]}`);
  if (f.lines !== "default") tile.push(`-webkit-line-clamp:${f.lines};line-clamp:${f.lines};min-height:${Number(f.lines) * 1.25}em`);
  return [all.length && `${scope} ${name}{${all.join(";")}}`, tile.length && `${scope} ${name}[data-name="tile"]{${tile.join(";")}}`].filter(Boolean).join("");
}
