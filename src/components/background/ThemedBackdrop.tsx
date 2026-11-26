"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useTier } from "@/lib/quality";

const SmokeBackground = dynamic(() => import("./SmokeBackground").then((m) => m.SmokeBackground), { ssr: false });

/**
 * The light-mode smoke, mounted once for the life of the page. In light mode it mounts straight away (its CSS gradient
 * twin in globals.css paints the same pearl and blue until the canvas starts). In dark mode, on the high tier it mounts
 * at idle after the intro, paused and hidden, so the first switch to light only has to draw a frame; on other tiers it
 * mounts at the first switch to light instead of costing every dark page a WebGL context. Dark keeps the Forge
 * backdrops the home page draws.
 */
export function ThemedBackdrop() {
  const [mount, setMount] = useState(false);
  // the low tier draws no WebGL at all: a still of the same smoke shows instead (html[data-tier="low"] in globals.css)
  const tier = useTier();

  useEffect(() => {
    if (!tier) return;
    const html = document.documentElement;
    if (html.classList.contains("light")) return setMount(true);
    const now = () => setMount(true);
    // switched to light before the warm-up ran: mount at once
    const watch = new MutationObserver(() => html.classList.contains("light") && now());
    watch.observe(html, { attributes: true, attributeFilter: ["class"] });
    let idle = 0;
    const warm = () => {
      if (tier !== "high") return;
      idle = window.requestIdleCallback ? window.requestIdleCallback(now, { timeout: 4000 }) : window.setTimeout(now, 1500);
    };
    const onIntro = (e: Event) => (e as CustomEvent).detail === "done" && warm();
    // wait for the logo intro only when the page actually plays one (the gate script sets data-intro on every page)
    if ((html.dataset.intro === "play" || html.dataset.intro === "reduced") && document.querySelector(".xl-intro")) window.addEventListener("xlevel:intro", onIntro);
    else warm();
    return () => {
      watch.disconnect();
      window.removeEventListener("xlevel:intro", onIntro);
      if (window.cancelIdleCallback) window.cancelIdleCallback(idle);
      else window.clearTimeout(idle);
    };
  }, [tier]);

  if (!mount || !tier || tier === "low") return null;
  return <SmokeBackground key={tier} quality={tier} />;
}
