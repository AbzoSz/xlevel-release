"use client";

import { useEffect, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { DIR, type Locale } from "@/i18n/routing";
import { useCatalogText } from "@/i18n/catalog-text";
import { Menu, Phone, MessageCircle, ArrowUpRight, MapPin, Search, ShoppingBag, ShoppingCart, Scale, Info, Cpu, ShieldCheck, RotateCcw, BadgePercent, Truck } from "lucide-react";
import { SOCIALS } from "@/components/store/social-icons";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger, SheetDescription } from "@/components/ui/sheet";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { contact, quoteUrl } from "@/data/contact";
import type { HeaderData } from "@/lib/header-data";
import type { MenuGroup } from "@/lib/navigation";
import { useCart } from "@/lib/stores";
import { MegaMenu } from "@/components/store/MegaMenu";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { AccountLinks, AccountMenu } from "@/components/auth/AccountMenu";
import { ReduceEffects } from "./ReduceEffects";
import { ltr } from "./ltr";
import { ThemedImage } from "@/components/theme/ThemedImage";
import { NavbarLogo, ThemeToggle } from "@/components/theme/ThemeTransition";
import { cn } from "cn";

/** The orange strip along the very top: the store's promises, scrolling past. */
const ANNOUNCEMENTS = [
  { key: "warranty", Icon: ShieldCheck },
  { key: "returns", Icon: RotateCcw },
  { key: "pay", Icon: BadgePercent },
  { key: "tested", Icon: Cpu },
  { key: "whatsapp", Icon: MessageCircle },
  { key: "delivery", Icon: Truck },
] as const;

function Announcements() {
  const t = useTranslations("store.announce");
  const row = (hidden: boolean) =>
    ANNOUNCEMENTS.map(({ key, Icon }) => (
      <li key={`${hidden}-${key}`} aria-hidden={hidden || undefined} className="flex items-center gap-2 ps-8 whitespace-nowrap">
        <Icon className="size-3.5" aria-hidden="true" />
        {key === "whatsapp" ? t.rich("whatsapp", { phone: contact.whatsapp.label, ltr }) : t(key)}
        <span aria-hidden="true" className="ms-14 size-1 rounded-full bg-[#0a0a0a]/40" />
      </li>
    ));
  return (
    <div className="marquee-pause overflow-hidden bg-gradient-to-r from-brand to-brand-2 text-[11px] font-extrabold tracking-[0.06em] text-[#0a0a0a] uppercase sm:text-xs">
      <ul className="marquee h-8 items-center" style={{ "--marquee-dur": "45s" } as React.CSSProperties} aria-label={t("label")}>
        {row(false)}
        {row(true)}
      </ul>
    </div>
  );
}

/** `data` comes from the server layout (src/lib/header-data.ts), so the catalogue never ships with the header. */
export function SiteHeader({ data }: { data: HeaderData }) {
  const t = useTranslations("header");
  const ts = useTranslations("store");
  const tn = useTranslations("nav");
  const locale = useLocale();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return (
    <>
      <a href="#main" className="sr-only rounded-full bg-brand px-4 py-3 font-semibold text-[#0a0a0a] focus:not-sr-only focus:fixed focus:start-3 focus:top-3 focus:z-[60]">
        {t("skip")}
      </a>
      <Announcements />

      {/* utility bar: store links and socials (scrolls away; the bar below sticks) */}
      <div className="hidden border-b border-surface-3 bg-surface-1/60 md:block">
        <div className="mx-auto flex h-8 max-w-[1440px] items-center justify-between px-5 text-xs text-soft sm:px-6 lg:px-10">
          <ul className="flex items-center gap-5">
            <li>
              <a href={contact.maps} target="_blank" rel="noopener" className="flex items-center gap-1.5 hover:text-ink">
                <MapPin className="size-3.5" aria-hidden="true" />
                {ts("storeLocation")}
              </a>
            </li>
            <li>
              <a href={contact.whatsapp.href} target="_blank" rel="noopener" className="flex items-center gap-1.5 hover:text-ink">
                <MessageCircle className="size-3.5" aria-hidden="true" />
                {ts("whatsappUs")}
              </a>
            </li>
            <li>
              <Link href="/about" className="hover:text-ink">
                {ts("aboutUs")}
              </Link>
            </li>
          </ul>
          <div className="flex items-center gap-1">
            <span className="me-2">{ts("followUs")}</span>
            {SOCIALS.map(({ label, href, Icon }) => (
              <a key={label} href={href} target="_blank" rel="noopener" aria-label={label} className="grid size-7 place-items-center rounded-full hover:text-ink">
                <Icon className="size-3.5" aria-hidden="true" />
              </a>
            ))}
          </div>
        </div>
      </div>

      <header
        className={cn(
          "sticky top-0 z-50 border-b border-surface-3 backdrop-blur-xl transition-[background-color,box-shadow] duration-300",
          scrolled ? "bg-ground/90 shadow-[0_12px_30px_-20px_rgb(0_0_0/0.8)]" : "bg-ground/75"
        )}
      >
        <div className="relative mx-auto flex h-[68px] max-w-[1440px] items-center gap-3 px-4 sm:px-6 lg:h-[84px] lg:gap-5 lg:px-10">
          <MobileMenu menu={data.menu} productCount={data.productCount} />
          <Link
            href="/"
            className="logo-link flex shrink-0 items-center rounded-xl p-0.5"
            aria-label={tn("logoHome")}
          >
            <NavbarLogo />
          </Link>

          <form action={`/${locale}/search`} role="search" className="relative hidden min-w-0 flex-1 lg:block">
            <label htmlFor="site-search" className="sr-only">
              {t("searchLabel")}
            </label>
            <Search className="pointer-events-none absolute start-4 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder={ts("searchPlaceholder")}
              autoComplete="off"
              spellCheck={false}
              className="h-11 w-full rounded-full border border-surface-3 bg-surface-1 ps-11 pe-4 text-sm text-ink transition-colors placeholder:text-soft hover:border-gunmetal focus-visible:border-brand/60 focus-visible:outline-none"
            />
          </form>

          <div className="ms-auto flex items-center gap-2 lg:ms-0 lg:gap-2.5">
            <a href={contact.phone.href} className="group hidden items-center gap-2.5 pe-3 xl:flex">
              <span className="grid size-10 place-items-center rounded-full bg-brand/15 text-brand transition-colors group-hover:bg-brand/25">
                <Phone className="size-4" aria-hidden="true" />
              </span>
              <span className="leading-tight">
                <span className="block text-[11px] text-soft">{ts("callUs")}</span>
                <bdi dir="ltr" className="block text-[15px] font-bold text-ink tabular-nums">
                  {contact.phone.label}
                </bdi>
              </span>
            </a>
            <span aria-hidden="true" className="hidden h-8 w-px bg-surface-3 xl:block" />
            <LanguageSwitcher variant="segmented" className="max-lg:hidden" />
            <ThemeToggle variant="switch" className="max-lg:hidden" />
            <IconLink href="/search" label={t("searchLabel")} className="lg:hidden">
              <Search className="size-[18px]" aria-hidden="true" />
            </IconLink>
            <AccountMenu className="max-xl:hidden" />
            <CartLink />
            <a href={quoteUrl} target="_blank" rel="noopener" className="btn-primary hidden !px-5 md:inline-flex">
              {t("getQuote")}
            </a>
          </div>
        </div>

        {/* the department bar and its mega menus */}
        <MegaMenu label={t("departments")} />
      </header>
    </>
  );
}

function IconLink({ href, label, className, children }: { href: string; label: string; className?: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      aria-label={label}
      className={cn(
        "relative grid size-10 shrink-0 place-items-center rounded-full border border-surface-3 bg-surface-1 text-ink transition-colors duration-200 hover:border-brand/50 hover:text-brand focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand",
        className
      )}
    >
      {children}
    </Link>
  );
}

function CartLink() {
  const { count } = useCart();
  const t = useTranslations("header");
  return (
    <IconLink href="/cart" label={count ? t("cartCount", { count }) : t("cartEmpty")}>
      <ShoppingCart className="size-[18px]" aria-hidden="true" />
      {count ? (
        <span aria-hidden="true" className="absolute -end-1 -top-1 grid min-w-5 place-items-center rounded-full bg-gradient-to-r from-brand to-brand-2 px-1 text-[11px] leading-5 font-bold text-[#0a0a0a] tabular-nums">
          {count}
        </span>
      ) : null}
    </IconLink>
  );
}

function sheetRow({ href, label, Icon }: { href: string; label: string; Icon: typeof Info }) {
  return (
    <li key={href}>
      <SheetLink href={href} className="flex min-h-12 items-center justify-between rounded-(--radius) px-3 text-body font-medium text-ink hover:bg-surface-2">
        {label}
        <Icon className="size-4 text-gold" aria-hidden="true" />
      </SheetLink>
    </li>
  );
}

function SheetLink({ href, className, children }: { href: string; className?: string; children: React.ReactNode }) {
  return (
    <SheetClose nativeButton={false} render={<Link href={href} className={className} />}>
      {children}
    </SheetClose>
  );
}

/** Phones and tablets: the same three menus as accordion sections, then compare, cart, about and contact. */
function MobileMenu({ menu, productCount }: { menu: MenuGroup[]; productCount: number }) {
  const t = useTranslations("header");
  const tn = useTranslations("nav");
  const tc = useTranslations("common");
  const c = useCatalogText();
  const locale = useLocale() as Locale;
  // the sheet slides in from the side its button sits on: the end of the bar (right in English, left in Arabic)
  const side = DIR[locale] === "rtl" ? "left" : "right";
  return (
    <Sheet>
      <SheetTrigger
        render={
          <button
            type="button"
            aria-label={t("menu")}
            className="grid size-10 shrink-0 place-items-center rounded-full border border-surface-3 bg-surface-1 text-ink transition-colors hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-brand lg:hidden"
          >
            <Menu className="size-[18px]" aria-hidden="true" />
          </button>
        }
      />
      <SheetContent
        side={side}
        closeLabel={tc("close")}
        className="gap-0 border-none bg-surface-1 p-0 data-[side=left]:w-full data-[side=right]:w-full data-[side=left]:sm:max-w-md data-[side=right]:sm:max-w-md"
      >
        <div className="flex flex-col gap-1 px-6 pt-6 pb-3">
          <SheetTitle className="text-lead font-semibold">{t("sheetTitle")}</SheetTitle>
          <SheetDescription className="text-small text-soft">{t("sheetDescription", { count: productCount })}</SheetDescription>
        </div>
        <form action={`/${locale}/search`} role="search" className="relative mx-6 mb-2">
          <label htmlFor="sheet-search" className="sr-only">
            {t("searchLabel")}
          </label>
          <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-soft" aria-hidden="true" />
          <input
            id="sheet-search"
            name="q"
            type="search"
            placeholder={t("searchPlaceholder")}
            autoComplete="off"
            spellCheck={false}
            className="h-12 w-full rounded-(--radius) bg-surface-2 ps-9 pe-3 text-body text-ink placeholder:text-soft focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none"
          />
        </form>
        <nav aria-label={t("departments")} className="flex-1 overflow-y-auto overscroll-contain px-3">
          <Accordion>
            {menu.map((g) => (
              <AccordionItem key={g.id} value={g.id} className="border-b border-surface-3 last:border-b-0">
                <AccordionTrigger className="px-3 py-4 text-body font-semibold text-ink hover:no-underline focus-visible:ring-2 focus-visible:ring-gold">
                  {tn(g.id)}
                </AccordionTrigger>
                <AccordionContent className="pb-3">
                  <ul className="grid gap-0.5">
                    {g.all ? (
                      <li>
                        <SheetLink href={g.all.href} className="flex min-h-12 items-center justify-between rounded-(--radius) px-3 hover:bg-surface-2">
                          <span className="text-body font-medium text-gold">{t("allIn", { name: c.catName("pc-components", g.all.name) })}</span>
                          <span className="text-small text-soft tabular-nums">{g.all.count}</span>
                        </SheetLink>
                      </li>
                    ) : null}
                    {g.entries.map((e) => (
                      <li key={e.slug}>
                        <SheetLink href={e.href} className="flex min-h-14 items-center gap-3 rounded-(--radius) px-3 py-1.5 hover:bg-surface-2">
                          <span className="relative size-10 shrink-0 overflow-hidden rounded-(--radius) bg-void">
                            <ThemedImage src={e.image} srcLight={e.imageLight} alt="" fill sizes="40px" className={cn("object-cover", e.imageClassName)} />
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block text-body font-medium text-ink">{c.catName(e.slug, e.name)}</span>
                            <span className="block truncate text-small text-soft">{c.catTagline(e.slug, e.tagline)}</span>
                          </span>
                          <span className="text-small text-soft tabular-nums">{e.count || t("askUs")}</span>
                        </SheetLink>
                        {e.subs.length ? (
                          <ul className="mb-1 flex flex-wrap gap-1 ps-16">
                            {e.subs.map((sub) => (
                              <li key={sub.href}>
                                <SheetLink href={sub.href} className="inline-flex min-h-9 items-center rounded-(--radius) bg-surface-2 px-2.5 text-small text-ink hover:bg-surface-3">
                                  {c.subName(sub.slug, sub.name)}
                                </SheetLink>
                              </li>
                            ))}
                          </ul>
                        ) : null}
                      </li>
                    ))}
                  </ul>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
          <ul className="mt-2 grid gap-0.5 border-t border-surface-3 pt-2 pb-4">
            {[
              { href: "/build", label: t("buildPc"), Icon: Cpu },
              { href: "/compare", label: t("compareProducts"), Icon: Scale },
              { href: "/cart", label: t("yourCart"), Icon: ShoppingBag },
              { href: "/about", label: t("about"), Icon: Info },
            ].map(sheetRow)}
            <AccountLinks Row={sheetRow} />
          </ul>
        </nav>
        <div className="grid gap-2 bg-surface-2 p-6">
          <div className="flex items-center justify-between rounded-(--radius) px-1">
            <span className="text-body text-ink">
              <span className="light:hidden">{t("darkTheme")}</span>
              <span className="hidden light:inline">{t("lightTheme")}</span>
            </span>
            <ThemeToggle />
          </div>
          <div className="flex items-center justify-between rounded-(--radius) px-1">
            <span className="text-body text-ink">{t("language")}</span>
            <LanguageSwitcher withLabel />
          </div>
          <ReduceEffects className="px-1" withHint={false} />
          <a href={quoteUrl} target="_blank" rel="noopener" className="btn-primary min-h-12">
            <MessageCircle className="size-4" aria-hidden="true" />
            {t("quoteWhatsapp")}
          </a>
          <a href={contact.phone.href} className="flex items-center justify-between rounded-(--radius) px-1 py-2 text-body text-ink tabular-nums">
            <span>{t.rich("call", { phone: contact.phone.label, ltr })}</span>
            <ArrowUpRight className="size-4 text-gold" aria-hidden="true" />
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
