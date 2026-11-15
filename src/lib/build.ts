import type { Product } from "@/data/types";
import { specs as benchSpecs } from "@/data/benchmarks";
import { products, productsIn } from "./catalog";

/* ---------- slots ---------- */

export type SlotId = "cpu" | "cooler" | "motherboard" | "ram" | "gpu" | "storage" | "psu" | "case" | "fans" | "paste" | "monitor" | "peripherals";

/**
 * The builder's slots, in build order. `multi`: several different products (drives, peripherals); `qty`: one product
 * in a quantity (RAM kits, fan packs). Names and help text are build.slots.<id> in the messages.
 */
export type Slot = {
  id: SlotId;
  category: string;
  optional?: boolean;
  multi?: boolean;
  qty?: boolean;
  /** which of the department's products belong to this slot */
  filter?: (p: Product) => boolean;
  /** the spec the picker offers as a filter (a store spec label, or "vendor" for graphics cards) */
  keySpec?: string;
  /** a /compare category for this slot */
  compare?: "gpu" | "cpu" | "motherboard" | "ram" | "storage" | "monitor";
};

const specOf = (p: Product, label: string) => p.specs.find((s) => s.label === label)?.value;

export const SLOTS: Slot[] = [
  { id: "cpu", category: "processors", keySpec: "Socket", compare: "cpu" },
  { id: "cooler", category: "cooling", optional: true, filter: (p) => specOf(p, "Type") === "CPU Air Cooler" },
  { id: "motherboard", category: "motherboards", keySpec: "Socket", compare: "motherboard" },
  { id: "ram", category: "ram", qty: true, keySpec: "Type", compare: "ram" },
  { id: "gpu", category: "graphics-cards", keySpec: "vendor", compare: "gpu" },
  // drives inside the case only: flash drives and external SSDs aren't build parts
  { id: "storage", category: "storage", multi: true, keySpec: "Interface", compare: "storage", filter: (p) => !p.subcategories.includes("external-storage") },
  { id: "psu", category: "power-supplies" },
  { id: "case", category: "cases" },
  { id: "fans", category: "cooling", optional: true, qty: true, filter: (p) => /^\d+mm$/.test(specOf(p, "Size") ?? "") },
  { id: "paste", category: "cooling", optional: true, filter: (p) => /Thermal|Phase Change/.test(specOf(p, "Type") ?? "") },
  { id: "monitor", category: "monitors", optional: true, compare: "monitor" },
  { id: "peripherals", category: "peripherals", optional: true, multi: true },
];

export const slotById = Object.fromEntries(SLOTS.map((s) => [s.id, s])) as Record<SlotId, Slot>;
export const productsForSlot = (s: Slot) => productsIn(s.category).filter((p) => !s.filter || s.filter(p));
/** the slot a product fits, for "Use in a build" on product pages */
export const slotForProduct = (p: Product): SlotId | null => SLOTS.find((s) => s.category === p.category && (!s.filter || s.filter(p)))?.id ?? null;

export const MAX_QTY_IN_SLOT = 4;

/* ---------- the build ---------- */

export type Line = { slug: string; qty: number };
export type Build = Partial<Record<SlotId, Line[]>>;

export const lines = (b: Build) => SLOTS.flatMap((s) => (b[s.id] ?? []).map((l) => ({ slot: s.id, ...l, p: products[l.slug] }))).filter((l) => l.p);
export const totalOf = (b: Build) => lines(b).reduce((sum, l) => sum + l.p.price * l.qty, 0);
export const isEmpty = (b: Build) => lines(b).length === 0;

/** ?cpu=amd-ryzen-5-5600x&ram=kingston-…*2&storage=a,b : readable, shareable, one parameter per slot */
export function toQuery(b: Build) {
  const q = new URLSearchParams();
  for (const s of SLOTS) {
    const ls = b[s.id];
    if (ls?.length) q.set(s.id, ls.map((l) => (l.qty > 1 ? `${l.slug}*${l.qty}` : l.slug)).join(","));
  }
  return q.toString();
}

export function fromQuery(q: URLSearchParams): Build {
  const b: Build = {};
  for (const s of SLOTS) {
    const raw = q.get(s.id);
    if (!raw) continue;
    const ls = raw
      .split(",")
      .map((x) => {
        const [slug, n] = x.split("*");
        return { slug, qty: Math.min(MAX_QTY_IN_SLOT, Math.max(1, Number(n) || 1)) };
      })
      // only parts this slot can take, so a hand-edited link can't put a mouse in the CPU socket
      .filter((l) => products[l.slug] && productsForSlot(s).some((p) => p.slug === l.slug));
    const unique = ls.filter((l, i) => ls.findIndex((x) => x.slug === l.slug) === i);
    if (unique.length) b[s.id] = s.multi ? unique : unique.slice(0, 1);
  }
  return b;
}

/* ---------- facts used by the checks ---------- */

const normSocket = (s?: string | null) => (s ? s.replace(/\s+/g, "").toUpperCase() : null);
const bench = (slug: string, key: string) => benchSpecs[slug]?.[key];

export const facts = {
  cpuSocket: (p: Product) => normSocket((bench(p.slug, "socket")?.value as string | undefined) ?? p.build.socket ?? null),
  /** worst-case draw: Intel's max turbo power where published, otherwise the rated TDP */
  cpuWatts: (p: Product): number | null => {
    const v = bench(p.slug, "maxpower")?.value ?? bench(p.slug, "tdp")?.value ?? p.build.tdpW;
    return typeof v === "number" ? v : null;
  },
  gpuWatts: (p: Product): number | null => {
    const v = bench(p.slug, "power")?.value ?? p.build.wattage;
    return typeof v === "number" ? v : null;
  },
  gpuLength: (p: Product) => p.build.lengthMm ?? null,
  gpuConnectors: (p: Product) => p.build.powerConnectors ?? null,
  boardSocket: (p: Product) => normSocket(p.build.socket),
  boardMemory: (p: Product) => p.build.memoryType ?? null,
  boardMemorySlots: (p: Product) => p.build.memorySlots ?? null,
  boardFormFactor: (p: Product) => p.build.formFactor ?? null,
  boardM2: (p: Product) => p.build.m2Slots ?? null,
  coolerSockets: (p: Product) => p.build.sockets?.map((s) => normSocket(s)!) ?? null,
  coolerHeight: (p: Product) => p.build.heightMm ?? null,
  /** from the listing: "DDR5 DIMM (Desktop)", "DDR4 SODIMM (Laptop)" */
  ramType: (p: Product) => (specOf(p, "Type")?.match(/DDR\d/)?.[0] as "DDR4" | "DDR5" | undefined) ?? null,
  ramIsLaptop: (p: Product) => /SODIMM/.test(specOf(p, "Type") ?? ""),
  /** "32GB (2x16GB)" is two modules; a single capacity is one */
  ramModules: (p: Product) => Number(specOf(p, "Capacity")?.match(/\((\d+)x/)?.[1] ?? 1),
  driveIsM2: (p: Product) => /M\.2/.test(specOf(p, "Form Factor") ?? ""),
};

/* ---------- checks ---------- */

export type Status = "ok" | "fail" | "unknown" | "warn";

/**
 * One compatibility check. `key` is build.checks.<key>.<status> in the messages and `values` fill it in; `slots` are
 * the slots involved, so a picker can say why one of its products doesn't fit.
 */
export type Check = { id: string; status: Status; key: string; values?: Record<string, string | number>; slots: SlotId[] };

const one = (b: Build, s: SlotId) => {
  const l = b[s]?.[0];
  return l ? { p: products[l.slug], qty: l.qty } : null;
};

export function estimateWatts(b: Build) {
  const cpu = one(b, "cpu");
  const gpu = one(b, "gpu");
  const cpuW = cpu ? facts.cpuWatts(cpu.p) : 0;
  const gpuW = gpu ? facts.gpuWatts(gpu.p) : 0;
  const ram = one(b, "ram");
  const sticks = ram ? facts.ramModules(ram.p) * ram.qty : 0;
  const drives = (b.storage ?? []).reduce((n, l) => n + l.qty, 0);
  const fans = (b.fans ?? []).reduce((n, l) => n + l.qty * (Number(products[l.slug]?.specs.find((s) => s.label === "Quantity")?.value.match(/\d+/)?.[0]) || 1), 0);
  // the rest of the system: motherboard and chipset ~50 W, 5 W a memory stick, 6 W a drive, 3 W a fan, USB and losses ~30 W
  const rest = (b.motherboard ? 50 : 0) + sticks * 5 + drives * 6 + fans * 3 + 30;
  const known = cpuW !== null && gpuW !== null;
  const watts = (cpuW ?? 0) + (gpuW ?? 0) + rest;
  // headroom ~1.4x, rounded up to the next 50 W size a store would sell
  const recommended = Math.ceil((watts * 1.4) / 50) * 50;
  return { watts, recommended, known, cpuW, gpuW, rest };
}

export function checks(b: Build): Check[] {
  const out: Check[] = [];
  const cpu = one(b, "cpu");
  const mb = one(b, "motherboard");
  const ram = one(b, "ram");
  const gpu = one(b, "gpu");
  const cooler = one(b, "cooler");
  const psu = one(b, "psu");
  const kase = one(b, "case");

  if (cpu && mb) {
    const a = facts.cpuSocket(cpu.p);
    const m = facts.boardSocket(mb.p);
    out.push({ id: "socket", key: "socket", slots: ["cpu", "motherboard"], status: !a || !m ? "unknown" : a === m ? "ok" : "fail", values: { cpu: a ?? "?", board: m ?? "?" } });
  }
  if (ram) {
    if (facts.ramIsLaptop(ram.p)) out.push({ id: "ram-form", key: "ramForm", slots: ["ram"], status: "fail" });
    if (mb) {
      const r = facts.ramType(ram.p);
      const m = facts.boardMemory(mb.p);
      out.push({ id: "ram-type", key: "ramType", slots: ["ram", "motherboard"], status: !r || !m ? "unknown" : r === m ? "ok" : "fail", values: { ram: r ?? "?", board: m ?? "?" } });
      const sticks = facts.ramModules(ram.p) * ram.qty;
      const slots = facts.boardMemorySlots(mb.p);
      out.push({ id: "ram-slots", key: "ramSlots", slots: ["ram", "motherboard"], status: slots === null ? "unknown" : sticks <= slots ? "ok" : "fail", values: { sticks, slots: slots ?? "?" } });
    }
  }
  const m2 = (b.storage ?? []).filter((l) => products[l.slug] && facts.driveIsM2(products[l.slug])).reduce((n, l) => n + l.qty, 0);
  if (m2 && mb) {
    const slots = facts.boardM2(mb.p);
    out.push({ id: "m2", key: "m2", slots: ["storage", "motherboard"], status: slots === null ? "unknown" : m2 <= slots ? "ok" : "fail", values: { drives: m2, slots: slots ?? "?" } });
  }
  if (cooler && cpu) {
    const ss = facts.coolerSockets(cooler.p);
    const a = facts.cpuSocket(cpu.p);
    out.push({ id: "cooler-socket", key: "coolerSocket", slots: ["cooler", "cpu"], status: !ss || !a ? "unknown" : ss.includes(a) ? "ok" : "fail", values: { socket: a ?? "?" } });
  }
  // the case and power supply checks need parts the store doesn't list yet: they say so instead of passing
  if (mb && kase) out.push({ id: "case-form", key: "caseForm", slots: ["motherboard", "case"], status: "unknown" });
  if (gpu && kase) out.push({ id: "gpu-length", key: "gpuLength", slots: ["gpu", "case"], status: "unknown", values: { length: facts.gpuLength(gpu.p) ?? "?" } });
  if (cooler && kase) out.push({ id: "cooler-height", key: "coolerHeight", slots: ["cooler", "case"], status: "unknown", values: { height: facts.coolerHeight(cooler.p) ?? "?" } });
  if (cpu || gpu) {
    const w = estimateWatts(b);
    out.push({ id: "psu", key: psu ? "psuPicked" : "psuNone", slots: ["psu", "cpu", "gpu"], status: !w.known ? "unknown" : psu ? "unknown" : "warn", values: { watts: w.watts, recommended: w.recommended } });
  }
  if (gpu && psu) out.push({ id: "gpu-power", key: "gpuPower", slots: ["gpu", "psu"], status: "unknown", values: { connectors: facts.gpuConnectors(gpu.p) ?? "?" } });
  return out;
}

/** The overall verdict: any failure, else anything unverified, else all clear. A "warn" (the power supply size to pick) is advice, not a doubt. */
export function verdict(cs: Check[]): "fail" | "unknown" | "ok" | "empty" {
  if (!cs.length) return "empty";
  if (cs.some((c) => c.status === "fail")) return "fail";
  if (cs.some((c) => c.status === "unknown")) return "unknown";
  return "ok";
}

/** The build with `p` put into `slot` (added, for a slot that takes several parts). */
export function withPart(b: Build, slot: SlotId, p: Product): Build {
  const s = slotById[slot];
  return { ...b, [slot]: s.multi ? [...(b[slot] ?? []).filter((l) => l.slug !== p.slug), { slug: p.slug, qty: 1 }] : [{ slug: p.slug, qty: b[slot]?.[0]?.qty ?? 1 }] };
}

/** How `p` would sit in `slot` with everything else in the build as it is: what it breaks, and what can't be verified. */
export function fitOf(b: Build, slot: SlotId, p: Product) {
  const mine = checks(withPart(b, slot, p)).filter((c) => c.slots.includes(slot) && c.id !== "psu");
  return { fail: mine.filter((c) => c.status === "fail"), unknown: mine.filter((c) => c.status === "unknown") };
}
