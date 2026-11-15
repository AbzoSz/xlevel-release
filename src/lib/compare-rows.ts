import { performance, sources, specs, type PerfCell, type SpecCell } from "@/data/benchmarks";
import type { Product } from "@/data/types";
import type { CompareKey } from "./compare";

export type Better = "higher" | "lower";

/** A translator for one message namespace (useTranslations("compare.summary") and the like). */
export type Tr = (key: string, values?: Record<string, string | number>) => string;

/**
 * `key` finds the figure in the data; the visible name is compare.rows.<labelKey ?? key> for manufacturer rows, or the
 * store's own spec label (`label`, translated like any spec) for the other departments.
 */
export type Row = {
  key: string;
  labelKey?: string;
  label?: string;
  better?: Better;
  /** shader counts can't be compared across NVIDIA and AMD: only pick a winner within one vendor */
  sameVendorOnly?: boolean;
};

export type Cell = { display: string; value: number | null; source: string | null; note?: string } | null;

const GPU_ROWS: Row[] = [
  { key: "shaders", better: "higher", sameVendorOnly: true },
  { key: "boost", better: "higher", sameVendorOnly: true },
  { key: "vram", better: "higher" },
  { key: "memtype" },
  { key: "bus", better: "higher" },
  { key: "power", better: "lower" },
  { key: "psu", better: "lower" },
  { key: "pcie" },
];

const CPU_ROWS: Row[] = [
  { key: "cores", better: "higher" },
  { key: "threads", better: "higher" },
  { key: "base", better: "higher" },
  { key: "boost", labelKey: "maxboost", better: "higher" },
  { key: "cache", better: "higher" },
  { key: "tdp", better: "lower" },
  { key: "maxpower", better: "lower" },
  { key: "socket" },
  { key: "igpu" },
  { key: "memory" },
  { key: "pcie" },
];

/** Direction for the store's own spec labels, used for departments without manufacturer data. */
const STORE_BETTER: Record<string, Better> = {
  Capacity: "higher",
  Speed: "higher",
  Latency: "lower",
  "Read Speed": "higher",
  "Write Speed": "higher",
  "Refresh Rate": "higher",
};

const parseNum = (s: string) => {
  const m = s.replace(/,/g, "").match(/\d+(\.\d+)?/);
  if (!m) return null;
  let n = Number(m[0]);
  if (/\bTB\b/i.test(s)) n *= 1000; // capacities: compare 1TB with 512GB
  return n;
};

const fromSpec = (c: SpecCell | undefined): Cell =>
  c ? { display: c.display, value: typeof c.value === "number" ? c.value : null, source: c.source, note: c.note } : null;

export type Table = { rows: Row[]; cells: Record<string, Cell[]>; manufacturer: boolean };

/** `egp` formats prices in the visitor's language. */
export function specTable(key: CompareKey, items: Product[], egp: (n: number) => string): Table {
  const priceRow: Row = { key: "price", better: "lower" };
  const price = items.map<Cell>((p) => ({ display: egp(p.price), value: p.price, source: null }));

  if (key === "gpu" || key === "cpu") {
    const rows = key === "gpu" ? GPU_ROWS : CPU_ROWS;
    const cells: Record<string, Cell[]> = { price };
    for (const r of rows) cells[r.key] = items.map((p) => fromSpec(specs[p.slug]?.[r.key]));
    const used = rows.filter((r) => cells[r.key].some(Boolean));
    return { rows: [priceRow, ...used], cells, manufacturer: true };
  }

  // other departments: the store's own spec sheets, aligned by label
  const labels: string[] = [];
  items.forEach((p) => p.specs.forEach((s) => !labels.includes(s.label) && labels.push(s.label)));
  const cells: Record<string, Cell[]> = { price };
  const rows: Row[] = [priceRow];
  for (const label of labels) {
    const k = `store:${label}`;
    rows.push({ key: k, label, better: STORE_BETTER[label] });
    cells[k] = items.map((p) => {
      const s = p.specs.find((x) => x.label === label);
      return s ? { display: s.value, value: STORE_BETTER[label] ? parseNum(s.value) : null, source: null } : null;
    });
  }
  return { rows, cells, manufacturer: false };
}

const vendorOf = (p: Product) => (/radeon|ryzen|amd/i.test(p.name) ? "amd" : /intel|core/i.test(p.name) ? "intel" : "nvidia");

/** Index of the winning cell in a row (or null when there's no fair winner), and each cell's gap to it. */
export function rank(row: Row, cells: Cell[], items: Product[]) {
  const vals = cells.map((c) => c?.value ?? null);
  const present = vals.filter((v): v is number => v !== null);
  if (!row.better || present.length < 2) return { best: [] as number[], diff: vals.map(() => null as number | null) };
  if (row.sameVendorOnly && new Set(items.map(vendorOf)).size > 1) return { best: [], diff: vals.map(() => null) };
  const top = row.better === "higher" ? Math.max(...present) : Math.min(...present);
  if (present.every((v) => v === top)) return { best: [], diff: vals.map(() => null) };
  const best = vals.flatMap((v, i) => (v === top ? [i] : []));
  // how far each one is from the winner, as a % of the winner
  const diff = vals.map((v) => (v === null || v === top ? null : Math.round(((v - top) / top) * 100)));
  return { best, diff };
}

/* ---------- performance ---------- */

/** Label and hint are compare.metrics.<key>. */
export type Metric = { key: string; unit: "%" | "fps" };

export const GPU_INDEX: Metric = { key: "index", unit: "%" };
/** group names are compare.groups.<group> */
export const GPU_RES: { group: "raster" | "rt"; metrics: Metric[] }[] = [
  { group: "raster", metrics: [{ key: "raster-1080", unit: "fps" }, { key: "raster-1440", unit: "fps" }, { key: "raster-4k", unit: "fps" }] },
  { group: "rt", metrics: [{ key: "rt-1080", unit: "fps" }, { key: "rt-1440", unit: "fps" }, { key: "rt-4k", unit: "fps" }] },
];
export const CPU_METRICS: Metric[] = [
  { key: "gaming", unit: "%" },
  { key: "single", unit: "%" },
  { key: "multi", unit: "%" },
];

export const perfOf = (slug: string, key: string): PerfCell | undefined => performance[slug]?.[key];

export function sourcesFor(items: Product[], table: Table) {
  const ids = new Set<string>();
  for (const r of table.rows) table.cells[r.key]?.forEach((c) => c?.source && ids.add(c.source));
  items.forEach((p) => Object.values(performance[p.slug] ?? {}).forEach((c) => ids.add(c.source)));
  return [...ids].map((id) => ({ id, ...sources[id] })).filter((s) => s.url);
}

/* ---------- plain-language summary ---------- */

/** "ASUS Dual GeForce RTX 5050 8GB GDDR6 OC" → "Dual GeForce RTX 5050": enough to tell products apart in charts and sentences. */
export const shortName = (p: Product) =>
  p.name
    .replace(/^(ASUS|Gigabyte|PNY|MSI|AMD|Intel)\s+/i, "")
    .replace(/\s+(\d+GB\s+)?(GDDR\d\s+)?OC\b.*$/i, "")
    .replace(/\s+\d+GB\s+GDDR\d.*$/i, "")
    .replace(/\s+(Windforce|XLR8).*$/i, "")
    .trim();

/** a product's short name, isolated so a Latin name inside an Arabic sentence keeps its own order */
const short = (p: Product) => `\u2068${shortName(p)}\u2069`;

/** Technical values inside a translated sentence stay left to right ("16 GB", not "GB 16" in Arabic): Unicode isolates. */
const iso = (s: string) => `⁦${s}⁩`;

function leader(items: Product[], key: string) {
  const scored = items.map((p) => ({ p, v: perfOf(p.slug, key)?.value })).filter((x): x is { p: Product; v: number } => x.v !== undefined);
  if (scored.length < 2) return null;
  scored.sort((a, b) => b.v - a.v);
  const [a, b] = scored;
  return { winner: a.p, runner: b.p, lead: Math.round(((a.v - b.v) / b.v) * 100), a: a.v, b: b.v };
}

/** Short, factual sentences built only from the numbers on the page; `t` is useTranslations("compare.summary"). */
export function summarise(key: CompareKey, items: Product[], table: Table, t: Tr): string[] {
  const out: string[] = [];
  if (key === "gpu") {
    for (const k of ["raster-1080", "raster-1440", "raster-4k", "rt-1440"]) {
      const l = leader(items, k);
      if (!l) continue;
      const v = { what: t(`what.${k}`), winner: short(l.winner), runner: short(l.runner), a: l.a, b: l.b, lead: l.lead };
      out.push(l.lead > 0 ? t("gpuLead", v) : t("gpuLevel", v));
    }
  }
  if (key === "cpu") {
    for (const k of ["gaming", "single", "multi"]) {
      const l = leader(items, k);
      if (!l) continue;
      const v = { what: t(`what.${k}`), winner: short(l.winner), runner: short(l.runner), a: l.a, b: l.b, lead: l.lead };
      out.push(l.lead > 0 ? t("cpuLead", v) : t("cpuTie", v));
    }
  }
  // spec-sheet facts that matter when buying
  const fact = (rowKey: string, phrase: (p: Product, c: NonNullable<Cell>) => string) => {
    const row = table.rows.find((r) => r.key === rowKey);
    if (!row) return;
    const { best } = rank(row, table.cells[rowKey], items);
    if (best.length === 1) out.push(phrase(items[best[0]], table.cells[rowKey][best[0]]!));
  };
  if (key === "gpu") {
    fact("vram", (p, c) => t("vram", { name: short(p), v: iso(c.display) }));
    fact("power", (p, c) => t("power", { name: short(p), v: iso(c.display) }));
  }
  if (key === "cpu") {
    fact("cores", (p, c) => t("cores", { name: short(p), v: iso(c.display) }));
    fact("tdp", (p, c) => t("tdp", { name: short(p), v: iso(c.display) }));
    const sockets = new Set(items.map((p) => specs[p.slug]?.socket?.display).filter(Boolean));
    if (sockets.size > 1) out.push(t("sockets", { list: iso([...sockets].join(", ")) }));
  }
  fact("price", (p, c) => t("cheapest", { name: short(p), v: iso(c.display) }));
  const missing = items.filter((p) => (key === "gpu" || key === "cpu") && !performance[p.slug]);
  if (missing.length) out.push(t("noBench", { names: missing.map(short).join(t("or")), count: missing.length }));
  return out;
}
