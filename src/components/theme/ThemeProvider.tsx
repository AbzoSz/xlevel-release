"use client";

import { useEffect } from "react";
import { ThemeProvider as NextThemes, useTheme } from "next-themes";

export const THEMES = ["dark", "light"] as const;
export type Theme = (typeof THEMES)[number];

/** Browser chrome colour per theme (the address bar on phones). */
const CHROME: Record<Theme, string> = { dark: "#07080b", light: "#f7f8fa" };

function ThemeColorMeta() {
  const { resolvedTheme } = useTheme();
  useEffect(() => {
    if (resolvedTheme !== "dark" && resolvedTheme !== "light") return;
    document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute("content", CHROME[resolvedTheme]));
  }, [resolvedTheme]);
  return null;
}

/**
 * next-themes with the class strategy: <html class="dark|light">, dark by default, the choice kept in localStorage.
 * Its inline script sets the class before first paint, so a reload never flashes the other theme.
 * No disableTransitionOnChange: ThemeTransition runs the switch itself, and that option would cut its crossfade short.
 */
export function ThemeProvider({ children }: { children: React.ReactNode }) {
  return (
    <NextThemes attribute="class" defaultTheme="dark" themes={[...THEMES]} enableSystem={false} storageKey="xlevel-theme">
      <ThemeColorMeta />
      {children}
    </NextThemes>
  );
}
