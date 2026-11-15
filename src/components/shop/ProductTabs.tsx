"use client";

import { useId, useState } from "react";
import { cn } from "cn";

/** Description / Specifications: underlined tabs over one panel (arrow keys move between them). */
export function ProductTabs({ tabs }: { tabs: { id: string; label: string; content: React.ReactNode }[] }) {
  const [active, setActive] = useState(tabs[0]?.id);
  const base = useId();
  const onKey = (e: React.KeyboardEvent, i: number) => {
    const dir = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
    if (!dir) return;
    const rtl = getComputedStyle(e.currentTarget).direction === "rtl";
    const next = tabs[(i + dir * (rtl ? -1 : 1) + tabs.length) % tabs.length];
    setActive(next.id);
    document.getElementById(`${base}-${next.id}`)?.focus();
  };
  return (
    <div>
      <div role="tablist" className="flex gap-8 border-b border-surface-3">
        {tabs.map((tab, i) => {
          const on = tab.id === active;
          return (
            <button
              key={tab.id}
              id={`${base}-${tab.id}`}
              type="button"
              role="tab"
              aria-selected={on}
              aria-controls={`${base}-${tab.id}-panel`}
              tabIndex={on ? 0 : -1}
              onClick={() => setActive(tab.id)}
              onKeyDown={(e) => onKey(e, i)}
              className={cn(
                "relative -mb-px min-h-12 font-heading text-[15px] font-bold tracking-[0.08em] uppercase transition-colors after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-brand after:transition-transform focus-visible:outline-2 focus-visible:outline-brand",
                on ? "text-brand after:scale-x-100" : "text-soft after:scale-x-0 hover:text-ink"
              )}
            >
              {tab.label}
            </button>
          );
        })}
      </div>
      {tabs.map((tab) => (
        <div key={tab.id} id={`${base}-${tab.id}-panel`} role="tabpanel" aria-labelledby={`${base}-${tab.id}`} hidden={tab.id !== active} className="pt-6">
          {tab.content}
        </div>
      ))}
    </div>
  );
}
