"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useTier } from "@/lib/quality";

const AeroShards = dynamic(() => import("@/components/reactbits/AeroShards"), { ssr: false });

/**
 * Molten glass shards streaming behind the whole page (WebGPU), dark mode only. It starts after the intro, fades in on
 * its first frame, and steps aside (leaving the forge light beneath) wherever WebGPU is missing.
 */
export function ShardsBackdrop() {
  const [run, setRun] = useState(false);
  const [failed, setFailed] = useState(false);
  const [narrow, setNarrow] = useState(false);
  const tier = useTier();

  useEffect(() => {
    if (!("gpu" in navigator) || !tier || tier === "low") return;
    const begin = () => {
      setNarrow(window.innerWidth < 768);
      setRun(true);
    };
    // medium: building the WebGPU pipelines waits for the visitor's first interaction, so it never lands in page load
    const cleanups: (() => void)[] = [];
    const start = () => {
      if (tier === "high") return begin();
      const events = ["pointerdown", "keydown", "wheel", "touchstart", "pointermove"] as const;
      const once = () => {
        events.forEach((e) => window.removeEventListener(e, once));
        begin();
      };
      events.forEach((e) => window.addEventListener(e, once, { passive: true }));
      cleanups.push(() => events.forEach((e) => window.removeEventListener(e, once)));
    };
    // wait for the logo intro only when the page actually plays one (the gate script sets data-intro on every page)
    const intro = document.documentElement.dataset.intro;
    if ((intro === "play" || intro === "reduced") && document.querySelector(".xl-intro")) {
      const onIntro = (e: Event) => (e as CustomEvent).detail === "done" && start();
      window.addEventListener("xlevel:intro", onIntro);
      return () => {
        window.removeEventListener("xlevel:intro", onIntro);
        cleanups.forEach((c) => c());
      };
    }
    const id = window.setTimeout(start, 400);
    return () => {
      window.clearTimeout(id);
      cleanups.forEach((c) => c());
    };
  }, [tier]);

  // mounted once and kept: in light mode CSS sets the layer to display: none (globals.css), which pauses the render
  // loop, so switching theme never tears the WebGPU pipelines down or builds them again
  // per tier (src/lib/quality.ts): the full field on high, under half on medium, none on low (the forge light remains)
  if (!run || failed || !tier || tier === "low") return null;
  const medium = tier === "medium";

  return (
    <div aria-hidden="true" className="shards">
      <AeroShards
        shardColor="#5a2a0e"
        accentColor="#f48509"
        backgroundColor="transparent"
        placement="full"
        material="glass"
        markers="plus"
        count={medium ? (narrow ? 220 : 480) : narrow ? 520 : 1100}
        depthOfField={0.75}
        vignette={0.45}
        glow={0.45}
        grain={0.06}
        speed={0.7}
        mouseInteraction
        pulseOnClick={false}
        holdToGather={false}
        dpr={medium ? 1 : narrow ? 1.25 : 1.5}
        onError={() => setFailed(true)}
      />
    </div>
  );
}
