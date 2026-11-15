/**
 * Departments where a side-by-side comparison means something, with the short key used in /compare URLs.
 * Their names (label, plural, one) are compare.cats.<key> in the messages.
 */
export const compareCategories = [
  { key: "gpu", slug: "graphics-cards" },
  { key: "cpu", slug: "processors" },
  { key: "motherboard", slug: "motherboards" },
  { key: "ram", slug: "ram" },
  { key: "storage", slug: "storage" },
  { key: "monitor", slug: "monitors" },
] as const;

export type CompareKey = (typeof compareCategories)[number]["key"];

export const compareBySlug = (slug: string) => compareCategories.find((c) => c.slug === slug);
export const compareByKey = (key: string | null | undefined) => compareCategories.find((c) => c.key === key);

export const compareHref = (key: string, ids: string[]) => `/compare?cat=${key}${ids.length ? `&ids=${ids.join(",")}` : ""}`;

/** Status lines from the compare buttons, shown (and announced) by the tray. */
export function announce(message: string) {
  window.dispatchEvent(new CustomEvent("xlevel:compare", { detail: message }));
}
