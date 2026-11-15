import type { PartId } from "./model";
import { categoryHref } from "@/lib/product-utils";

/* The 3D build's part cards as plain data, so the server can read which products they show (the home page's
   catalogue subset) without running parts.ts, which reads the catalogue as it loads. */

/** Each card's role is heroBuild.parts.<id> in the messages. */
export type BuildLabel = {
  id: PartId;
  /** the real product this part is; without one, the card points to the department instead (its name is heroBuild.psuFallback) */
  product?: string;
  fallback?: { href: string };
  /** which side of its part the card opens on */
  side: "left" | "right";
  /** nudge from the part's centre to its visible face, in scene units */
  anchor: [number, number, number];
  /** vertical offset of the card from its part, in px, so neighbouring cards never overlap */
  dy: number;
};

export const BUILD_LABELS: BuildLabel[] = [
  { id: "cpu", product: "amd-ryzen-5-5600x", side: "right", anchor: [0.1, 0.05, 0.1], dy: 30 },
  { id: "ram", product: "kingston-fury-beast-rgb-32gb-2x16gb-ddr5-6000mhz-cl36", side: "right", anchor: [0.15, 0.2, 0.1], dy: -46 },
  { id: "gpu", product: "asus-dual-geforce-rtx-5050-8gb-gddr6-oc", side: "right", anchor: [0.45, 0, 0.3], dy: 0 },
  { id: "board", product: "asus-b850m-max-gaming-wifi", side: "left", anchor: [-0.45, 0.55, 0.05], dy: -48 },
  { id: "storage", product: "crucial-p510-1tb-nvme", side: "left", anchor: [-0.2, 0, 0.02], dy: 12 },
  { id: "fans", product: "xigmatek-aero-dgt-120", side: "left", anchor: [0, 0.55, 0], dy: 40 },
  { id: "psu", fallback: { href: categoryHref("power-supplies") }, side: "right", anchor: [0.4, 0, 0.35], dy: -6 },
];

