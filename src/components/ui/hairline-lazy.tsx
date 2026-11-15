"use client";

import dynamic from "next/dynamic";

/*
 * The Hairline figures, each in its own chunk. A page references them in empty states and side panels it often
 * doesn't render (an empty category, an empty cart); imported directly, the library would ship with the page anyway.
 * They still render on the server, so the figure's box and markup are there on first paint.
 */
export const Loupe = dynamic(() => import("./hairline").then((m) => m.Loupe));
export const Cabinet = dynamic(() => import("./hairline").then((m) => m.Cabinet));
export const Basket = dynamic(() => import("./hairline").then((m) => m.Basket));
export const Padlock = dynamic(() => import("./hairline").then((m) => m.Padlock));
export const Hub = dynamic(() => import("./hairline").then((m) => m.Hub));
export const Plot = dynamic(() => import("./hairline").then((m) => m.Plot));
export const Exploded = dynamic(() => import("./hairline").then((m) => m.Exploded));
