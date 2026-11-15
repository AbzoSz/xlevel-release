/* Appearance settings shared by the server (lib/site-settings.ts) and the admin's client components. */

/**
 * How product names look on the store (/admin/appearance). "default" leaves each place's own styling alone; anything
 * else overrides it everywhere a product name is shown (`.product-name`). size and lines apply to product cards only.
 */
export const NAME_FORMAT_OPTIONS = {
  font: ["default", "display", "heading", "body"],
  case: ["default", "none", "capitalize", "uppercase", "lowercase"],
  weight: ["default", "500", "600", "700", "800"],
  size: ["default", "sm", "lg", "xl"],
  lines: ["default", "1", "3"],
} as const;

export type NameFormat = { [K in keyof typeof NAME_FORMAT_OPTIONS]: (typeof NAME_FORMAT_OPTIONS)[K][number] };
export const DEFAULT_NAME_FORMAT: NameFormat = { font: "default", case: "default", weight: "default", size: "default", lines: "default" };
/** Keeps only known values, so a stored or submitted format can never inject CSS. */
export function cleanNameFormat(raw: unknown): NameFormat {
  const src = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const out = { ...DEFAULT_NAME_FORMAT } as Record<string, string>;
  for (const [k, allowed] of Object.entries(NAME_FORMAT_OPTIONS)) {
    const v = src[k];
    if (typeof v === "string" && (allowed as readonly string[]).includes(v)) out[k] = v;
  }
  return out as NameFormat;
}
