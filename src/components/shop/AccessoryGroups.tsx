"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ArrowRight, BatteryCharging, Cable, Wifi, Usb, Backpack, Laptop, Smartphone, Gamepad2, Wrench, SprayCan, LampDesk, Boxes } from "lucide-react";
import { Link } from "@/i18n/navigation";
import type { Product } from "@/data/types";
import { Listing } from "./Listing";

const icons = {
  "chargers-batteries-power": BatteryCharging,
  "cables-adapters": Cable,
  "networking-wifi": Wifi,
  "usb-docks": Usb,
  "laptop-bags-sleeves": Backpack,
  "stands-cooling-pads": Laptop,
  "mobile-accessories": Smartphone,
  "console-controllers": Gamepad2,
  "laptop-spare-parts": Wrench,
  "cleaning-tools": SprayCan,
  "lighting-desk": LampDesk,
};

export function AccessoryGroups({ items, name, groups }: {
  items: Product[];
  name: string;
  groups: { slug: string; name: string; count: number }[];
}) {
  const t = useTranslations("store.category");
  const [view, setView] = useState<"groups" | "all" | "other">("groups");
  const remaining = items.filter((p) => !groups.some((g) => p.subcategories.includes(g.slug)));
  const cardClass = "card-surface group flex min-h-36 items-center gap-4 rounded-2xl border border-surface-3 p-5 text-start transition-colors hover:border-brand hover:bg-brand/5 focus-visible:outline-2 focus-visible:outline-brand sm:p-6";

  if (view !== "groups") {
    return <section className="py-8">
      <button type="button" className="btn-ghost" onClick={() => setView("groups")}>
        <ArrowRight className="size-4 ltr:rotate-180" aria-hidden="true" />{t("backToGroups")}
      </button>
      <Listing key={view} items={view === "all" ? items : remaining} name={view === "all" ? name : t("otherAccessories")} />
    </section>;
  }

  return <section aria-labelledby="accessory-groups-title" className="py-8 sm:py-10">
    <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
      <div>
        <h2 id="accessory-groups-title" className="font-heading text-2xl font-bold text-ink">{t("browseGroups")}</h2>
        <p className="mt-2 text-soft">{t("chooseGroup")}</p>
      </div>
      <button type="button" className="btn-ghost" onClick={() => setView("all")}>{t("viewAllProducts", { count: items.length })}</button>
    </div>
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {groups.map((group) => {
        const Icon = icons[group.slug as keyof typeof icons] ?? Boxes;
        return <Link key={group.slug} href={`/category/accessories/${group.slug}`} className={cardClass}>
          <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Icon className="size-7" aria-hidden="true" /></span>
          <span className="min-w-0 flex-1"><span className="block font-heading text-lg font-bold text-ink">{group.name}</span><span className="mt-2 block text-sm text-soft">{t("productsChip", { count: group.count })}</span></span>
          <ArrowRight className="size-5 shrink-0 text-brand rtl:rotate-180" aria-hidden="true" />
        </Link>;
      })}
      {remaining.length > 0 && <button type="button" className={cardClass} onClick={() => setView("other")}>
        <span className="grid size-14 shrink-0 place-items-center rounded-2xl bg-brand/10 text-brand"><Boxes className="size-7" aria-hidden="true" /></span>
        <span className="flex-1"><span className="block font-heading text-lg font-bold text-ink">{t("otherAccessories")}</span><span className="mt-2 block text-sm text-soft">{t("productsChip", { count: remaining.length })}</span></span>
        <ArrowRight className="size-5 shrink-0 text-brand rtl:rotate-180" aria-hidden="true" />
      </button>}
    </div>
  </section>;
}
