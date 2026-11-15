import { categoryList } from "./categories";
import { categoryHasProducts, productCount, productHref, categoryHref } from "@/lib/catalog";

export { contact, quoteUrl } from "./contact";

/*
 * All visible text for the sections below lives in /messages (en.json, ar.json), keyed by the ids here.
 */

/**
 * Hotspots for the no-WebGL fallback, as percentages of the hero still (hero-build-poster.png, 1932×1594),
 * placed on the parts as they appear in the 3D model. `id` is the part's label key (heroBuild.parts).
 */
export type Part = {
  id: "gpu" | "cpu" | "ram" | "board" | "psu" | "fans";
  x: number;
  y: number;
  product?: string;
  href: string;
};

export const heroParts: Part[] = [
  { id: "gpu", x: 48, y: 60, product: "asus-dual-geforce-rtx-5050-8gb-gddr6-oc", href: productHref("asus-dual-geforce-rtx-5050-8gb-gddr6-oc") },
  { id: "cpu", x: 55.5, y: 34.5, product: "amd-ryzen-5-5600x", href: productHref("amd-ryzen-5-5600x") },
  { id: "ram", x: 68.5, y: 35, product: "kingston-fury-beast-rgb-32gb-2x16gb-ddr5-6000mhz-cl36", href: productHref("kingston-fury-beast-rgb-32gb-2x16gb-ddr5-6000mhz-cl36") },
  { id: "board", x: 45.5, y: 47, product: "asus-b850m-max-gaming-wifi", href: productHref("asus-b850m-max-gaming-wifi") },
  { id: "psu", x: 52, y: 85, href: categoryHref("power-supplies") },
  { id: "fans", x: 29.5, y: 45, product: "xigmatek-aero-dgt-120", href: productHref("xigmatek-aero-dgt-120") },
];

/** `key` is the label in hero.stats */
export const heroStats = () => [
  { key: "products", value: productCount, suffix: "" },
  { key: "categories", value: categoryList.filter((c) => categoryHasProducts(c.slug)).length, suffix: "" },
  { key: "genuine", value: 100, suffix: "%" },
];

/** keys in hero.trust */
export const trustPoints = ["warranty", "delivery", "support"] as const;

export const brands = ["ASUS", "MSI", "GIGABYTE", "NVIDIA", "AMD", "INTEL", "CORSAIR", "LOGITECH", "RAZER", "KINGSTON"];

/**
 * "Inside the build": the four part tabs from the current site, plus the motherboard from the hero build.
 * The role and tagline are the category's own (categories.<slug>); spec labels and values translate like a product's.
 */
export type BuildPart = {
  category: string;
  product: string;
  specs: [string, string][];
};

export const buildParts: BuildPart[] = [
  { category: "graphics-cards", product: "asus-dual-geforce-rtx-5050-8gb-gddr6-oc", specs: [["GPU", "NVIDIA GeForce RTX 5050"], ["Memory", "8GB GDDR6"], ["Cooling", "Dual Fan"]] },
  { category: "processors", product: "amd-ryzen-5-5600x", specs: [["Cores", "6 cores, 12 threads"], ["Boost", "Up to 4.6 GHz"], ["Cache", "32 MB L3"]] },
  { category: "ram", product: "kingston-fury-beast-rgb-32gb-2x16gb-ddr5-6000mhz-cl36", specs: [["Capacity", "32GB (2x16GB)"], ["Type", "DDR5 6000MHz"], ["Latency", "CL36"]] },
  { category: "storage", product: "crucial-p510-1tb-nvme", specs: [["Capacity", "1TB"], ["Interface", "NVMe"]] },
  { category: "motherboards", product: "asus-b850m-max-gaming-wifi", specs: [["Chipset", "AMD B850"], ["Form Factor", "Micro-ATX"], ["Network", "WiFi"]] },
];

/** The benchmark band's figures; labels are gamingPcs.rows.<key> and gamingPcs.specs.<key>. */
export const benchmark = {
  hero: { value: 240 },
  rows: [
    { key: "1440", value: 165 },
    { key: "4k", value: 90 },
  ],
  specs: [
    { key: "cores", value: "16C" },
    { key: "temp", value: "62°" },
    { key: "psu", value: "850W" },
  ],
} as const;

/** keys in why.items */
export const promises = ["warranty", "delivery", "build", "pricing", "support", "trust"] as const;

/** Text per tab is shopTabs.tabs.<id>. */
export const shopTabs: { id: "featured" | "best" | "latest" | "components"; viewAll?: string; items: string[] }[] = [
  {
    id: "featured",
    items: ["apnx-argb-pwm-hub", "lenovo-thinkpad-x1-carbon", "jbl-partybox-310", "lenovo-legion-gaming-monitor", "gigabyte-gaming-monitor-v1", "asus-curved-gaming-monitor", "meetion-bk100-headset-stand-with-rgb-bars", "laptop-backpack"],
  },
  {
    id: "best",
    viewAll: categoryHref("pc-components"),
    items: ["laptop-backpack", "lenovo-legion-gaming-monitor", "lenovo-thinkpad-x1-carbon", "msi-monitor-standard", "2b-cr003-usb-2-0-all-in-one-card-reader", "meetion-hp030-headset", "msi-monitor-white", "xigmatek-aero-dgt-120"],
  },
  {
    id: "latest",
    viewAll: categoryHref("peripherals"),
    items: ["meetion-m100-silent-optical-wired-mouse", "onikuma-dm01-12800-dpi-tri-mode-wireless-gaming-mouse", "attack-shark-x11se-white-tri-mode-gaming-mouse", "onikuma-x25-wired-rgb-gaming-headset", "meetion-mc20-wired-conference-gaming-microphone", "meetion-btm005-rechargeable-dual-mode-silver-mouse", "meetion-air-gw24-tri-mode-wireless-gaming-mouse", "redragon-h301-siren2-7-1-gaming-headset"],
  },
  {
    id: "components",
    viewAll: categoryHref("pc-components"),
    items: ["asus-dual-geforce-rtx-5050-8gb-gddr6-oc", "asus-geforce-rtx-5060-prime-8gb-gddr7-oc", "asus-radeon-rx-9060-xt-prime-16gb-oc", "msi-mag-corefrozr-aa13", "thermal-grizzly-phasesheet-ptm-50x40", "cooler-master-thermal-pad-pro-2-0mm", "arctic-mx-6-4g", "deepcool-ex750-3g"],
  },
];

/** The twelve departments the store has always shown on its home page. */
export const homeDepartments = categoryList.filter((c) => !["power-supplies", "cases", "cooling"].includes(c.slug));

/** `key` is the heading in footer.columns */
export const footerColumns = [
  {
    key: "shop",
    links: ["gaming-pcs", "laptops", "pc-components", "graphics-cards", "processors", "motherboards"],
  },
  {
    key: "more",
    links: ["ram", "storage", "monitors", "peripherals", "accessories", "mobile-phones", "business-pcs"],
  },
];
