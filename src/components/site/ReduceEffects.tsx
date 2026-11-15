"use client";

import { useId, useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { useReduceEffects } from "@/lib/quality";
import { cn } from "cn";

const subscribeNoop = () => () => {};

/**
 * "Reduce effects": forces the low tier (no 3D model, smoke or particles, a crossfade for the theme switch) and is
 * remembered on this device. A real switch (role="switch"), so its state is announced.
 */
export function ReduceEffects({ className, withHint = true }: { className?: string; withHint?: boolean }) {
  const t = useTranslations("footer");
  const { reduce, set } = useReduceEffects();
  const mounted = useSyncExternalStore(subscribeNoop, () => true, () => false);
  const hint = useId();
  return (
    <div className={cn("flex items-start justify-between gap-4", className)}>
      <span className="min-w-0">
        <span className="block text-body text-ink">{t("reduceEffects")}</span>
        {withHint ? (
          <span id={hint} className="mt-0.5 block text-small text-soft">
            {t("reduceEffectsHint")}
          </span>
        ) : null}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={mounted ? reduce : false}
        aria-label={t("reduceEffects")}
        aria-describedby={withHint ? hint : undefined}
        onClick={() => set(!reduce)}
        className={cn(
          "relative mt-0.5 inline-flex h-7 w-12 shrink-0 items-center rounded-full p-0.5 transition-colors duration-200 focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ground focus-visible:outline-none",
          mounted && reduce ? "bg-molten" : "bg-surface-3"
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "block size-6 rounded-full bg-ink shadow transition-transform duration-200 motion-reduce:transition-none",
            mounted && reduce ? "translate-x-5 rtl:-translate-x-5" : "translate-x-0"
          )}
        />
      </button>
    </div>
  );
}
