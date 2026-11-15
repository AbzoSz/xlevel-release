/*
 * A product's identity without serial numbers: brand + name + variant, normalised. Exact matches only, so
 * "rtx 4070" and "rtx 4070 super" stay different products. Shared by the admin form, the CSV import and the seed.
 */

const norm = (s: string | null | undefined) =>
  (s ?? "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, " ")
    .trim();

/** "ASUS" + "ASUS Dual GeForce RTX 5050 8GB" + "OC": the brand isn't repeated when the name already starts with it. */
export function matchKey(brand: string | null | undefined, name: string, variant?: string | null) {
  const b = norm(brand);
  const n = norm(name);
  const head = !b || n === b || n.startsWith(`${b} `) ? n : `${b} ${n}`;
  return [head, norm(variant)].filter(Boolean).join(" ");
}

/** FNV-1a, base 36: short, stable and the same in the browser and on the server. */
function shortHash(s: string) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36).padStart(6, "0").slice(0, 6).toUpperCase();
}

/** A readable SKU for products added without one: ASUS-DUAL-GEFORCE-RTX-5050-8GB-3K9QZD. */
export function skuFromKey(key: string) {
  const readable = key.toUpperCase().replace(/[^A-Z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 48).replace(/-+$/, "");
  return `${readable || "PRODUCT"}-${shortHash(key)}`;
}

/** Words that make a different model even though the rest of the name is the same. */
const MODEL_WORDS = new Set(["super", "ti", "oc", "x3d", "xt", "xtx", "pro", "max", "plus", "mini", "lite", "ultra", "k", "kf", "f", "x"]);

function distance(a: string, b: string) {
  if (Math.abs(a.length - b.length) > 3) return 99;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    for (let j = 1; j <= b.length; j++) cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    prev = cur;
  }
  return prev[b.length];
}

/**
 * Two different keys that a person might mean as the same product: they differ only by model words (super, ti, oc,
 * x3d…) or by a small typo. Used for a "similar name, check" warning; never to merge.
 */
export function similarKeys(a: string, b: string) {
  if (a === b) return false;
  const wa = a.split(" ").filter((w) => !MODEL_WORDS.has(w)).join(" ");
  const wb = b.split(" ").filter((w) => !MODEL_WORDS.has(w)).join(" ");
  if (wa && wa === wb) return true;
  return Math.min(a.length, b.length) >= 10 && distance(a, b) <= 2;
}
