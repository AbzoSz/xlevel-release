"use client";

import { getAccountCart, mergeCart, saveAccountCart } from "@/lib/store-actions";
import { MAX_QTY, cartStore, type CartLine } from "@/lib/stores";

/*
 * The cart in localStorage stays the one the site works with. When someone is signed in it mirrors their account
 * cart: the first time on this device after signing in, the guest cart merges into the account (quantities added);
 * after that the account cart is loaded on each visit and every change is saved back.
 */
const OWNER_KEY = "xlevel-cart-owner";
const owner = () => {
  try {
    return localStorage.getItem(OWNER_KEY);
  } catch {
    return null;
  }
};
const setOwner = (id: string | null) => {
  try {
    if (id) localStorage.setItem(OWNER_KEY, id);
    else localStorage.removeItem(OWNER_KEY);
  } catch {}
};

let inFlight: { userId: string; done: Promise<void> } | null = null;
let applying = false;

function apply(lines: CartLine[]) {
  applying = true;
  cartStore.set(lines);
  applying = false;
}

/** Brings the device's cart and the account cart together for this user. Safe to call more than once. */
export function syncCartFor(userId: string): Promise<void> {
  if (inFlight?.userId === userId) return inFlight.done;
  const done = (async () => {
    const lines = owner() === userId ? await getAccountCart() : await mergeCart(cartStore.get(), MAX_QTY);
    if (!lines) return;
    setOwner(userId);
    apply(lines);
  })().catch(() => {});
  inFlight = { userId, done };
  return done;
}

/** Saves cart changes to the account while this user is signed in. Returns the unsubscribe. */
export function watchCart(userId: string) {
  let timer: number | undefined;
  const unsubscribe = cartStore.subscribe(() => {
    if (applying || owner() !== userId) return;
    window.clearTimeout(timer);
    timer = window.setTimeout(() => void saveAccountCart(cartStore.get()).catch(() => {}), 500);
  });
  return () => {
    window.clearTimeout(timer);
    unsubscribe();
  };
}

/** On sign-out the device goes back to an empty guest cart; the account keeps its cart. */
export function forgetCart() {
  inFlight = null;
  setOwner(null);
  apply([]);
}
