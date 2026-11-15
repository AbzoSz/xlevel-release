"use client";

import { useCallback, useEffect, useState } from "react";
import { products } from "@/lib/catalog";
import { type Build, type SlotId, MAX_QTY_IN_SLOT, fromQuery, productsForSlot, slotById, toQuery } from "@/lib/build";

const KEY = "xlevel-build";

function readSaved(): Build {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? fromQuery(new URLSearchParams(raw)) : {};
  } catch {
    return {};
  }
}

/**
 * The build lives in the URL (one readable parameter per slot, so a link is the whole build) and in localStorage
 * (so it survives closing the tab). A link wins over what's saved; a product page's "Use in a build" arrives as
 * ?add=<slot>:<slug> and is added to whatever is already there.
 */
export function useBuild() {
  const [build, setBuild] = useState<Build>({});
  const [ready, setReady] = useState(false);

  const persist = useCallback((next: Build) => {
    const q = toQuery(next);
    try {
      localStorage.setItem(KEY, q);
    } catch {}
    const url = `${window.location.pathname}${q ? `?${q}` : ""}`;
    if (url !== `${window.location.pathname}${window.location.search}`) window.history.replaceState(null, "", url);
  }, []);

  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const add = q.get("add");
    q.delete("add");
    let next = q.size ? fromQuery(q) : readSaved();
    if (add) {
      const [slot, slug] = add.split(":") as [SlotId, string];
      const s = slotById[slot];
      if (s && products[slug] && productsForSlot(s).some((p) => p.slug === slug)) {
        next = { ...next, [slot]: s.multi ? [...(next[slot] ?? []).filter((l) => l.slug !== slug), { slug, qty: 1 }] : [{ slug, qty: 1 }] };
      }
    }
    /* eslint-disable react-hooks/set-state-in-effect -- one read of the URL and storage after a static render */
    setBuild(next);
    setReady(true);
    /* eslint-enable react-hooks/set-state-in-effect */
    persist(next);
  }, [persist]);

  const update = useCallback(
    (fn: (b: Build) => Build) =>
      setBuild((cur) => {
        const next = fn(cur);
        persist(next);
        return next;
      }),
    [persist]
  );

  return {
    build,
    ready,
    replace: (next: Build) => update(() => next),
    choose: (slot: SlotId, slug: string) =>
      update((b) => {
        const s = slotById[slot];
        if (s.multi) return (b[slot] ?? []).some((l) => l.slug === slug) ? b : { ...b, [slot]: [...(b[slot] ?? []), { slug, qty: 1 }] };
        return { ...b, [slot]: [{ slug, qty: 1 }] };
      }),
    remove: (slot: SlotId, slug: string) =>
      update((b) => {
        const left = (b[slot] ?? []).filter((l) => l.slug !== slug);
        const next = { ...b };
        if (left.length) next[slot] = left;
        else delete next[slot];
        return next;
      }),
    setQty: (slot: SlotId, slug: string, qty: number) =>
      update((b) => ({ ...b, [slot]: (b[slot] ?? []).map((l) => (l.slug === slug ? { ...l, qty: Math.min(MAX_QTY_IN_SLOT, Math.max(1, qty)) } : l)) })),
    clear: () => update(() => ({})),
  };
}

export type BuildApi = ReturnType<typeof useBuild>;
