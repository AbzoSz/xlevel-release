"use client";

import { useSyncExternalStore } from "react";
import { products } from "./catalog";

/**
 * A tiny persisted store: state lives in localStorage, every tab and component stays in sync,
 * and the server (and first client render) see the empty value, so hydration never mismatches.
 */
function persisted<T>(key: string, empty: T, valid: (v: unknown) => v is T) {
  let state = empty;
  let loaded = false;
  const listeners = new Set<() => void>();

  const load = () => {
    if (loaded || typeof window === "undefined") return;
    loaded = true;
    try {
      const raw = JSON.parse(localStorage.getItem(key) ?? "null");
      if (valid(raw)) state = raw;
    } catch {}
  };
  const emit = () => listeners.forEach((l) => l());

  return {
    get: () => (load(), state),
    set(next: T) {
      state = next;
      try {
        localStorage.setItem(key, JSON.stringify(next));
      } catch {}
      emit();
    },
    subscribe(l: () => void) {
      listeners.add(l);
      const onStorage = (e: StorageEvent) => {
        if (e.key !== key) return;
        loaded = false;
        load();
        emit();
      };
      window.addEventListener("storage", onStorage);
      return () => {
        listeners.delete(l);
        window.removeEventListener("storage", onStorage);
      };
    },
    empty,
  };
}

/* ---------- cart ---------- */

export type CartLine = { slug: string; qty: number };

const cart = persisted<CartLine[]>("xlevel-cart", [], (v): v is CartLine[] =>
  Array.isArray(v) && v.every((l) => typeof l?.slug === "string" && Number.isInteger(l?.qty) && l.qty > 0)
);

export const MAX_QTY = 10;

/**
 * The most of one product the cart may hold: what's in stock, and never more than MAX_QTY. `stock` comes from the
 * caller when it has the product (tiles, the product page); otherwise the browser's catalogue is asked, and when that
 * doesn't know the product either, only MAX_QTY applies (the server checks stock again at checkout).
 */
export function maxFor(slug: string, stock?: number) {
  const s = stock ?? products[slug]?.available;
  return Math.max(0, Math.min(MAX_QTY, s ?? MAX_QTY));
}

/** For the account cart sync (components/auth/cart-sync.ts): read, replace and watch the cart outside React. */
export const cartStore = { get: () => cart.get(), set: (lines: CartLine[]) => cart.set(lines), subscribe: (l: () => void) => cart.subscribe(l) };

/** The builder's parts, kept when "Add build to cart" is used so the order can carry the build (cleared on order). */
export type CartBuild = Record<string, CartLine[]>;
export const cartBuild = persisted<CartBuild | null>("xlevel-cart-build", null, (v): v is CartBuild | null => v === null || (typeof v === "object" && !Array.isArray(v)));

export function useCart() {
  const lines = useSyncExternalStore(cart.subscribe, cart.get, () => cart.empty);
  return {
    lines,
    count: lines.reduce((n, l) => n + l.qty, 0),
    /** How many of this product are in the cart. */
    qtyOf: (slug: string) => lines.find((l) => l.slug === slug)?.qty ?? 0,
    /** Adds up to `qty`, never past the stock (maxFor). Returns how many were actually added. */
    add(slug: string, qty = 1, stock?: number) {
      const cur = cart.get();
      const have = cur.find((l) => l.slug === slug)?.qty ?? 0;
      const next = Math.min(maxFor(slug, stock), have + qty);
      if (next <= have) return 0;
      cart.set(have ? cur.map((l) => (l.slug === slug ? { ...l, qty: next } : l)) : [...cur, { slug, qty: next }]);
      return next - have;
    },
    setQty(slug: string, qty: number, stock?: number) {
      const n = Math.min(maxFor(slug, stock), qty);
      cart.set(n < 1 ? cart.get().filter((l) => l.slug !== slug) : cart.get().map((l) => (l.slug === slug ? { ...l, qty: n } : l)));
    },
    remove(slug: string) {
      cart.set(cart.get().filter((l) => l.slug !== slug));
    },
    clear() {
      cart.set([]);
    },
    /** puts back a previous set of lines (the undo after a removal) */
    restore(prev: CartLine[]) {
      cart.set(prev);
    },
  };
}

/* ---------- compare tray ---------- */

export const MAX_COMPARE = 4;

export type CompareState = { cat: string | null; ids: string[] };

const compare = persisted<CompareState>("xlevel-compare", { cat: null, ids: [] }, (v): v is CompareState =>
  typeof v === "object" && v !== null && Array.isArray((v as CompareState).ids)
);

export type CompareResult = "added" | "removed" | "full" | "other-category";

export function useCompare() {
  const state = useSyncExternalStore(compare.subscribe, compare.get, () => compare.empty);
  return {
    ...state,
    has: (slug: string) => state.ids.includes(slug),
    /** Same-category only, four at most. */
    toggle(slug: string, cat: string): CompareResult {
      const cur = compare.get();
      if (cur.ids.includes(slug)) {
        const ids = cur.ids.filter((s) => s !== slug);
        compare.set({ cat: ids.length ? cur.cat : null, ids });
        return "removed";
      }
      if (cur.cat && cur.cat !== cat && cur.ids.length) return "other-category";
      if (cur.ids.length >= MAX_COMPARE) return "full";
      compare.set({ cat, ids: [...cur.ids, slug] });
      return "added";
    },
    replace(cat: string, ids: string[]) {
      compare.set({ cat: ids.length ? cat : null, ids: ids.slice(0, MAX_COMPARE) });
    },
    clear() {
      compare.set({ cat: null, ids: [] });
    },
  };
}
