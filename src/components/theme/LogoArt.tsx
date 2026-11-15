import Image from "next/image";
import { cn } from "cn";

/** Box aspect shared by both logo files, so the two versions sit in exactly the same frame. */
export const LOGO_ASPECT = "aspect-[1341/1173]";

export const LOGO_SRC = {
  dark: "/brand/xlevel-logo-alpha.png",
  light: "/brand/xlevel-logo-light.png",
} as const;

/**
 * One version of the brand mark. Both files have a real alpha channel, so neither needs a backing plate.
 * `eager` loads without a preload hint: both versions are in the markup and only one is shown, so preloading both wastes one.
 */
export function LogoArt({ variant, sizes, eager, className }: { variant: "dark" | "light"; sizes: string; eager?: boolean; className?: string }) {
  return <Image src={LOGO_SRC[variant]} alt="" fill sizes={sizes} loading={eager ? "eager" : undefined} draggable={false} className={cn("object-contain", className)} />;
}
