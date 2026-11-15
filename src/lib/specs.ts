import type { BuildValues, Product, Spec } from "@/data/types";

/**
 * Products keep their specs in one flat object (the database's `specs` column, the admin's key/value rows and the
 * CSV's spec_<key> columns): display specs by their label ("GPU", "Form Factor") and, in camelCase, the values the
 * /build compatibility checks read. These are the camelCase ones.
 */
export const BUILD_KEYS = {
  socket: "text",
  memoryType: "text",
  memorySlots: "number",
  formFactor: "text",
  m2Slots: "number",
  lengthMm: "number",
  powerConnectors: "text",
  heightMm: "number",
  /** comma-separated */
  sockets: "list",
  tdpW: "number",
  /** a graphics card's board power, or a power supply's rating */
  wattage: "number",
} as const satisfies Record<keyof BuildValues, "text" | "number" | "list">;

export const isBuildKey = (k: string): k is keyof BuildValues => k in BUILD_KEYS;

/** The spec keys each department's compare table and builder checks use: prefills the admin's specs editor. */
export const SPEC_KEYS_BY_CATEGORY: Record<string, string[]> = {
  processors: ["Socket", "Cores", "Boost", "Cache", "socket", "tdpW"],
  motherboards: ["Chipset", "Socket", "Form Factor", "Memory", "socket", "memoryType", "memorySlots", "formFactor", "m2Slots"],
  "graphics-cards": ["GPU", "Memory", "Cooling", "lengthMm", "powerConnectors", "wattage"],
  ram: ["Capacity", "Type", "Speed", "Latency"],
  storage: ["Capacity", "Interface", "Form Factor"],
  "power-supplies": ["Wattage", "Efficiency", "Modular", "wattage"],
  cases: ["Form Factor", "Color"],
  cooling: ["Type", "Size", "sockets", "heightMm"],
  monitors: ["Size", "Resolution", "Refresh Rate", "Panel"],
};

export function splitSpecs(flat: Record<string, string>): { specs: Spec[]; build: BuildValues } {
  const specs: Spec[] = [];
  const build: Record<string, unknown> = {};
  for (const [key, raw] of Object.entries(flat)) {
    const value = String(raw ?? "").trim();
    if (!value) continue;
    if (!isBuildKey(key)) {
      specs.push({ label: key, value });
      continue;
    }
    const kind = BUILD_KEYS[key];
    if (kind === "number") {
      const n = Number(value);
      if (Number.isFinite(n)) build[key] = n;
    } else if (kind === "list") build[key] = value.split(",").map((s) => s.trim()).filter(Boolean);
    else build[key] = value;
  }
  return { specs, build: build as BuildValues };
}

export function joinSpecs(specs: Spec[], build: BuildValues = {}): Record<string, string> {
  const flat: Record<string, string> = {};
  for (const s of specs) flat[s.label] = s.value;
  for (const [k, v] of Object.entries(build)) if (v != null) flat[k] = Array.isArray(v) ? v.join(", ") : String(v);
  return flat;
}

export const stockLabel = (n: number): Product["stock"] => (n <= 0 ? "out-of-stock" : n <= 3 ? "low-stock" : "in-stock");
