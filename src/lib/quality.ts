"use client";

import { useSyncExternalStore } from "react";

/**
 * How much visual effect this device gets: every heavy effect (3D PC, smoke, shards, intro particles, theme wipe)
 * reads the tier and scales itself. Decided once per page load in the browser:
 *  - low: no WebGL or a software renderer (SwiftShader, llvmpipe), ≤2 cores or ≤2 GB, Save-Data, reduced motion,
 *    or the visitor's "Reduce effects" switch
 *  - medium: ≤4 cores or ≤4 GB, or a phone-width screen
 *  - high: everything else
 * then a short frame-rate sample after load drops one tier if frames stay slow (remembered for the session).
 */
export type Tier = "high" | "medium" | "low";

const PREF = "xlevel-reduce-effects";
const SLOW = "xlevel-slow-frames";

type State = { tier: Tier | null; base: Tier | null; reduce: boolean; reason: string };
let state: State = { tier: null, base: null, reduce: false, reason: "" };
const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());

function webglInfo() {
  try {
    const c = document.createElement("canvas");
    const gl = (c.getContext("webgl2") || c.getContext("webgl")) as WebGLRenderingContext | null;
    if (!gl) return { ok: false, software: false };
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const renderer = ext ? String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : "";
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return { ok: true, software: /swiftshader|llvmpipe|softpipe|software|basic render/i.test(renderer) };
  } catch {
    return { ok: false, software: false };
  }
}

/** `gl`: also open a WebGL context to rule out software rendering (slow on exactly the machines it catches, so it runs at idle). */
function detect(gl = true): { tier: Tier; reason: string } {
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return { tier: "low", reason: "reduced motion" };
  if (nav.connection?.saveData) return { tier: "low", reason: "save-data" };
  if (gl) {
    const info = webglInfo();
    if (!info.ok) return { tier: "low", reason: "no WebGL" };
    if (info.software) return { tier: "low", reason: "software renderer" };
  }
  const cores = nav.hardwareConcurrency ?? 4;
  const mem = nav.deviceMemory ?? 8;
  if (cores <= 2 || mem <= 2) return { tier: "low", reason: `${cores} cores, ${mem} GB` };
  if (cores <= 4 || mem <= 4) return { tier: "medium", reason: `${cores} cores, ${mem} GB` };
  if (window.matchMedia("(max-width: 767px)").matches) return { tier: "medium", reason: "phone-width screen" };
  return { tier: "high", reason: `${cores} cores, ${mem} GB` };
}

const down = (t: Tier): Tier => (t === "high" ? "medium" : "low");

/** Works out the effective tier and tells every subscriber. */
function apply(notify = true) {
  const base = state.base ?? "high";
  let tier = base;
  try {
    if (sessionStorage.getItem(SLOW) === "1") tier = down(base);
  } catch {}
  if (state.reduce) tier = "low";
  state = { ...state, tier };
  document.documentElement.dataset.tier = tier;
  if (notify) emit();
}

const readPref = () => {
  try {
    return localStorage.getItem(PREF) === "1";
  } catch {
    return false;
  }
};

let scheduled = false;
/**
 * Detection never runs inside a React render: the first read schedules it for when the browser is idle after
 * hydration, and the tier stays null until then (every heavy effect already waits for it).
 */
function schedule() {
  if (scheduled || typeof window === "undefined") return;
  scheduled = true;
  state = { ...state, reduce: readPref() };
  const run = () => {
    const d = detect();
    state = { ...state, base: d.tier, reason: d.reason };
    apply();
    sampleFrames();
  };
  if (window.requestIdleCallback) window.requestIdleCallback(run, { timeout: 1500 });
  else window.setTimeout(run, 200);
}

/** After load, ~1.5s of frames while the page settles: a median frame over 34ms (under ~30 fps) drops one tier. */
function sampleFrames() {
  if (state.base === "low") return;
  try {
    if (sessionStorage.getItem(SLOW)) return;
  } catch {}
  const run = () => {
    const times: number[] = [];
    let last = 0;
    const tick = (t: number) => {
      if (last) times.push(t - last);
      last = t;
      if (times.length < 90 && !document.hidden) requestAnimationFrame(tick);
      else finish();
    };
    const finish = () => {
      if (times.length < 30) return;
      const sorted = [...times].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      try {
        sessionStorage.setItem(SLOW, median > 34 ? "1" : "0");
      } catch {}
      if (median > 34) apply();
    };
    requestAnimationFrame(tick);
  };
  // after the intro and the first heavy work, so the sample measures the page, not its startup
  const later = () => window.setTimeout(run, 2500);
  if (document.readyState === "complete") later();
  else window.addEventListener("load", later, { once: true });
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

const getTier = () => {
  schedule();
  return state.tier;
};
const getReduce = () => {
  schedule();
  return state.reduce;
};

/** The current tier, or null on the server and during the first render (effects that need it wait for it). */
export function useTier(): Tier | null {
  return useSyncExternalStore(subscribe, getTier, () => null);
}

/** The "Reduce effects" switch: forces the low tier and is remembered on this device. */
export function useReduceEffects() {
  const reduce = useSyncExternalStore(subscribe, getReduce, () => false);
  return {
    reduce,
    set(next: boolean) {
      try {
        if (next) localStorage.setItem(PREF, "1");
        else localStorage.removeItem(PREF);
      } catch {}
      state = { ...state, reduce: next };
      apply();
    },
  };
}

/** The tier right now, for code that reads it once outside React (the intro). Before the full detection has run it
 * answers from the cheap signals only (cores, memory, reduced motion, the switch), never opening a WebGL context. */
export function currentTier(): Tier {
  if (state.tier) return state.tier;
  if (readPref()) return "low";
  return detect(false).tier;
}

/** For logs and the perf report: what the detection saw. */
export const qualityReason = () => state.reason;
