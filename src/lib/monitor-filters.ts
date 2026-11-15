import type { Product } from "@/data/types";

export const monitorKeys = ["resolution", "panel", "size", "shape"] as const;
export type MonitorKey = typeof monitorKeys[number];
export type MonitorSelection = Record<MonitorKey, string[]>;
export const emptyMonitorSelection = (): MonitorSelection => ({ resolution: [], panel: [], size: [], shape: [] });

/** Read structured specifications; do not infer missing characteristics from a model number. */
export function monitorValues(p: Product): Record<MonitorKey, string> {
  const spec = (key: string) => p.specs.find((s) => s.label.toLowerCase() === key.toLowerCase())?.value ?? "";
  const resolution = spec("Resolution").toUpperCase().replace(/\s/g, "");
  const panel = spec("Panel").toUpperCase();
  const diagonal = Number.parseFloat(spec("Size"));
  let size = Number.isFinite(diagonal) ? String(diagonal) : "";
  for (const [lower, upper] of [[21, 22], [23.8, 24], [24.5, 25], [26.5, 27], [31.5, 32], [33.5, 34]]) {
    if (diagonal >= lower && diagonal <= upper) size = String(upper);
  }
  return {
    resolution: /3840[x×]2160|\b4K\b|UHD/.test(resolution) ? "4k" : /3440[x×]1440|UWQHD|UW-QHD/.test(resolution) ? "uwqhd" : /2560[x×]1440|W?QHD|2K/.test(resolution) ? "2k" : /1920[x×]1080|FHD|FULLHD/.test(resolution) ? "fhd" : "",
    panel: panel.includes("OLED") ? "oled" : panel.includes("IPS") ? "ips" : /\bVA\b/.test(panel) ? "va" : /\bTN\b/.test(panel) ? "tn" : "",
    size,
    shape: /curved|\d+R\b/i.test(spec("Curvature")) ? "curved" : /flat/i.test(spec("Curvature")) ? "flat" : "",
  };
}

/** OR within one filter, AND between different filters. */
export function matchesMonitor(p: Product, selection: MonitorSelection, except?: MonitorKey): boolean {
  const values = monitorValues(p);
  return monitorKeys.every((key) => key === except || !selection[key].length || selection[key].includes(values[key]));
}

export function monitorOptions(items: Product[], key: MonitorKey): string[] {
  const present = items.map((p) => monitorValues(p)[key]).filter(Boolean);
  const defaults = key === "resolution" ? ["fhd", "2k", "4k"] : key === "panel" ? ["ips", "oled", "va"] : key === "size" ? ["24", "25", "27", "32", "34"] : ["curved"];
  const options = [...new Set([...defaults, ...present])];
  return key === "size" ? options.sort((a, b) => Number(a) - Number(b)) : options;
}
