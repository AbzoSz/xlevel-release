"use client";

import Image from "next/image";
import { useTranslations } from "next-intl";
import { Link, usePathname } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { motion } from "motion/react";
import { ArrowRight } from "lucide-react";
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from "@/components/ui/navigation-menu";
import type { MenuEntry, MenuGroup } from "@/lib/navigation";
import { menuLinks } from "@/lib/menu-links";
import { ThemedImage } from "@/components/theme/ThemedImage";
import { cn } from "cn";

/** Each panel slides in a few pixels as it fades; MotionConfig drops the travel under reduced motion. */
function Panel({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: -8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

const thumb = "relative shrink-0 overflow-hidden rounded-(--radius) bg-void";

function ComponentsPanel({ group }: { group: MenuGroup }) {
  const all = group.all!;
  const t = useTranslations("nav");
  const c = useCatalogText();
  return (
    <Panel className="grid w-[min(920px,calc(100vw-48px))] grid-cols-[260px_1fr] gap-2 p-2">
      <NavigationMenuLink
        render={<Link href={all.href} />}
        className="group/all force-dark relative flex flex-col justify-end overflow-hidden rounded-(--radius) bg-surface-2 p-5 hover:bg-surface-3 focus-visible:bg-surface-3"
      >
        <Image src={all.image} alt="" fill sizes="260px" className="object-cover opacity-55 transition-transform duration-500 ease-forge group-hover/all:scale-[1.04] motion-reduce:transition-none" />
        <span aria-hidden="true" className="absolute inset-0 bg-linear-to-t from-black/95 via-black/60 to-black/10" /> {/* taste-skill-ignore: legibility scrim */}
        <span className="relative mt-28 block text-lead leading-tight font-semibold text-ink font-stretch-112%">{c.catName("pc-components", all.name)}</span>
        <span className="relative mt-1 block text-small text-soft">{c.catTagline("pc-components", all.tagline)}</span>
        <span className="relative mt-4 inline-flex items-center gap-1.5 text-small font-semibold text-gold">
          {t("shopAllCount", { count: all.count })}
          <ArrowRight className="size-4 transition-transform duration-200 group-hover/all:translate-x-0.5" aria-hidden="true" />
        </span>
      </NavigationMenuLink>

      <ul className="grid grid-cols-2 gap-1">
        {group.entries.map((e) => (
          <li key={e.slug} className="flex flex-col rounded-(--radius) p-1 transition-colors duration-200 hover:bg-surface-2/60">
            <NavigationMenuLink render={<Link href={e.href} />} className="flex items-start gap-3 rounded-(--radius) p-2 hover:bg-surface-2 focus-visible:bg-surface-2">
              <span className={cn(thumb, "size-14")}>
                <ThemedImage src={e.image} srcLight={e.imageLight} alt="" fill sizes="56px" className="object-cover" />
              </span>
              <span className="min-w-0">
                <span className="flex items-baseline gap-2">
                  <span className="text-body leading-tight font-semibold text-ink">{c.catName(e.slug, e.name)}</span>
                  <span className="text-small text-soft tabular-nums">{e.count}</span>
                </span>
                <span className="mt-0.5 block text-small leading-snug text-soft">{c.catTagline(e.slug, e.tagline)}</span>
              </span>
            </NavigationMenuLink>
            {e.subs.length ? (
              <ul className="-mt-1 flex flex-wrap gap-x-0.5 ps-[72px] pb-1">
                {e.subs.map((s) => (
                  <li key={s.href}>
                    <NavigationMenuLink
                      render={<Link href={s.href} />}
                      className="inline-flex min-h-7 items-center rounded-(--radius) px-1.5 py-0 text-[13px] text-soft hover:bg-surface-2 hover:text-gold focus-visible:bg-surface-2 focus-visible:text-gold"
                    >
                      {c.subName(s.slug, s.name)}
                    </NavigationMenuLink>
                  </li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function CardsPanel({ group }: { group: MenuGroup }) {
  return (
    <Panel className="w-[min(720px,calc(100vw-48px))] p-2">
      <ul className="grid grid-cols-3 gap-2">
        {group.entries.map((e) => (
          <li key={e.slug}>
            <EntryCard e={e} />
          </li>
        ))}
      </ul>
    </Panel>
  );
}

function EntryCard({ e }: { e: MenuEntry }) {
  const t = useTranslations("nav");
  const c = useCatalogText();
  return (
    <NavigationMenuLink render={<Link href={e.href} />} className="group/card flex h-full flex-col gap-0 rounded-(--radius) p-2 hover:bg-surface-2 focus-visible:bg-surface-2">
      <span className={cn(thumb, "aspect-4/3 w-full")}>
        <ThemedImage src={e.image} srcLight={e.imageLight} alt="" fill sizes="220px" className={cn("object-contain p-2 transition-transform duration-500 ease-forge group-hover/card:scale-[1.04] motion-reduce:transition-none", e.imageClassName)} />
      </span>
      <span className="mt-3 block text-body leading-tight font-semibold text-ink">{c.catName(e.slug, e.name)}</span>
      <span className="mt-1 block text-small leading-snug text-soft">{c.catTagline(e.slug, e.tagline)}</span>
      <span className="mt-2 block text-small text-gold tabular-nums">{e.count ? t("productsCount", { count: e.count }) : t("builtToOrder")}</span>
    </NavigationMenuLink>
  );
}

/** Desktop: four items. Hover opens after a short intent delay; the safe area keeps diagonal moves into the panel open. */
export function MainNav({ menu }: { menu: MenuGroup[] }) {
  const pathname = usePathname();
  const t = useTranslations("nav");
  return (
    <NavigationMenu delay={110} closeDelay={180} align="start" className="max-w-none">
      <NavigationMenuList className="gap-1">
        {menu.map((g) => {
          const active = g.entries.some((e) => pathname.startsWith(e.href)) || (g.all && pathname.startsWith(g.all.href));
          return (
            <NavigationMenuItem key={g.id} value={g.id}>
              <NavigationMenuTrigger className={cn(navItem, active && "text-ink after:scale-x-100")}>{t(g.id)}</NavigationMenuTrigger>
              <NavigationMenuContent>{g.id === "components" ? <ComponentsPanel group={g} /> : <CardsPanel group={g} />}</NavigationMenuContent>
            </NavigationMenuItem>
          );
        })}
        {menuLinks.map((l) => (
          <NavigationMenuItem key={l.href}>
            <NavigationMenuLink
              // no prefetch: these routes carry the charts and the builder, which would otherwise download on every page
              render={<Link href={l.href} prefetch={false} />}
              active={pathname.startsWith(l.href)}
              className={cn(navigationMenuTriggerStyle(), navItem, "data-active:bg-transparent data-active:text-ink data-active:after:scale-x-100")}
            >
              {t(l.key)}
            </NavigationMenuLink>
          </NavigationMenuItem>
        ))}
      </NavigationMenuList>
    </NavigationMenu>
  );
}

/* a molten underline grows under the open or current item */
const navItem =
  "relative h-11 rounded-(--radius) bg-transparent px-3.5 text-[15px] font-medium text-soft hover:bg-surface-2/70 hover:text-ink focus-visible:ring-2 focus-visible:ring-gold focus-visible:ring-offset-2 focus-visible:ring-offset-ground data-popup-open:bg-surface-2/70 data-popup-open:text-ink after:absolute after:inset-x-3.5 after:bottom-1 after:h-0.5 after:origin-left after:scale-x-0 rtl:after:origin-right after:rounded-full after:bg-molten after:transition-transform after:duration-200 data-popup-open:after:scale-x-100 motion-reduce:after:transition-none";
