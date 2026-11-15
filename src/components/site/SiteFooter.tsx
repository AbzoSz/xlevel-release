import { useTranslations } from "next-intl";
import { LOGO_ASPECT, LogoArt } from "@/components/theme/LogoArt";
import { Link } from "@/i18n/navigation";
import { useCatalogText } from "@/i18n/catalog-text";
import { ExternalLink, Mail, MapPin, MessageCircle, Phone } from "lucide-react";
import { ReduceEffects } from "./ReduceEffects";
import { contact, footerColumns } from "@/data/site";
import { categories, categoryHref } from "@/lib/catalog";
import { SOCIALS } from "@/components/store/social-icons";
import { cn } from "cn";

const MAP_EMBED = "https://www.google.com/maps?q=XLEVEL%2C%201%20Syria%20St%2C%20El%20Deeb%20Mall%2C%20Alexandria&output=embed";

const HELP_LINKS = [
  { key: "shipping", href: "/policies#shipping" },
  { key: "returns", href: "/policies#returns" },
  { key: "warranty", href: "/policies#warranty" },
  { key: "payment", href: "/policies#payment" },
  { key: "deals", href: "/offers" },
  { key: "about", href: "/about" },
  { key: "compare", href: "/compare" },
  { key: "build", href: "/build" },
] as const;

/** The payment methods as small white cards, drawn in type rather than with the brands' logo files. */
function PaymentMarks({ label }: { label: string }) {
  const card = "grid h-9 place-items-center rounded-md bg-white px-3 shadow-sm";
  return (
    <ul aria-label={label} className="flex flex-wrap items-center justify-center gap-2.5">
      <li className={card}>
        <span className="font-sans text-lg font-black tracking-tight text-[#1a1f71] italic">VISA</span>
      </li>
      <li className={card}>
        <span className="sr-only">Mastercard</span>
        <svg viewBox="0 0 40 24" className="h-6 w-10" aria-hidden="true">
          <circle cx="15" cy="12" r="10" fill="#eb001b" />
          <circle cx="25" cy="12" r="10" fill="#f79e1b" fillOpacity="0.9" />
        </svg>
      </li>
      <li className={cn(card, "bg-[#ffd400]")}>
        <span className="text-sm font-extrabold text-[#0b4ea2] italic">fawry</span>
      </li>
      <li className={card}>
        <span className="flex items-center gap-1 text-[13px] font-bold text-[#e60000]">
          <span aria-hidden="true" className="grid size-4 place-items-center rounded-full bg-[#e60000] text-[9px] text-white">
            ●
          </span>
          vodafone cash
        </span>
      </li>
      <li className={card}>
        <span className="text-sm font-black tracking-tight text-[#5b2a86] italic">INSTAPAY</span>
      </li>
    </ul>
  );
}

export function SiteFooter() {
  const t = useTranslations("store.footer");
  const c = useCatalogText();
  const name = (slug: string) => c.catName(slug, categories[slug]?.name ?? slug);
  const heading = "font-heading text-sm font-bold tracking-[0.08em] text-ink uppercase";
  const link = "inline-block py-1 text-[15px] text-soft transition-colors hover:text-brand";
  return (
    <footer className="relative mt-20 border-t border-surface-3 bg-surface-1">
      <div aria-hidden="true" className="bg-grid absolute inset-0 opacity-50" />
      <div className="relative mx-auto max-w-[1440px] px-5 pt-14 pb-8 sm:px-6 lg:px-10">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 md:grid-cols-12">
          <div className="col-span-2 md:col-span-3">
            <Link href="/" className={cn("relative block h-[92px]", LOGO_ASPECT)} aria-label="X Level">
              <LogoArt variant="dark" sizes="112px" className="light:hidden" />
              <LogoArt variant="light" sizes="112px" className="hidden light:block" />
            </Link>
            <p className="mt-5 max-w-[34ch] text-[15px] leading-relaxed text-soft">{t("lead")}</p>
            <ul className="mt-6 flex gap-2.5">
              {SOCIALS.map(({ label, href, Icon }) => (
                <li key={label}>
                  <a
                    href={href}
                    target="_blank"
                    rel="noopener"
                    aria-label={label}
                    className="grid size-10 place-items-center rounded-full border border-surface-3 bg-surface-2 text-soft transition-colors hover:border-brand/60 hover:text-brand"
                  >
                    <Icon className="size-4" />
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {footerColumns.map((col) => (
            <nav key={col.key} aria-label={t(col.key)} className="md:col-span-2">
              <h2 className={heading}>{t(col.key)}</h2>
              <ul className="mt-5 grid gap-1.5">
                {col.links.map((slug) => (
                  <li key={slug}>
                    <Link href={categoryHref(slug)} className={link}>
                      {name(slug)}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}

          <nav aria-label={t("help")} className="md:col-span-2">
            <h2 className={heading}>{t("help")}</h2>
            <ul className="mt-5 grid gap-1.5">
              {HELP_LINKS.map((l) => (
                <li key={l.key}>
                  <Link href={l.href} className={link}>
                    {t(`links.${l.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          <div className="col-span-2 md:col-span-3">
            <h2 className={heading}>{t("contact")}</h2>
            <ul className="mt-5 grid gap-2.5 text-[15px]">
              <li>
                <a href={contact.phone.href} className="flex items-center gap-2.5 text-soft hover:text-brand">
                  <Phone className="size-4 text-brand" aria-hidden="true" />
                  <bdi dir="ltr" className="tabular-nums">
                    {contact.phone.label}
                  </bdi>
                </a>
              </li>
              <li>
                <a href={contact.whatsapp.href} target="_blank" rel="noopener" className="flex items-center gap-2.5 text-soft hover:text-brand">
                  <MessageCircle className="size-4 text-brand" aria-hidden="true" />
                  <bdi dir="ltr" className="tabular-nums">
                    {contact.whatsapp.label}
                  </bdi>
                </a>
              </li>
              <li>
                <a href={contact.email.href} className="flex items-center gap-2.5 break-all text-soft hover:text-brand">
                  <Mail className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  {contact.email.label}
                </a>
              </li>
              <li>
                <a href={contact.maps} target="_blank" rel="noopener" className="flex items-center gap-2.5 text-soft hover:text-brand">
                  <MapPin className="size-4 shrink-0 text-brand" aria-hidden="true" />
                  {t("address")}
                </a>
              </li>
            </ul>
            <div className="relative mt-5 h-40 overflow-hidden rounded-2xl border border-surface-3 bg-surface-2">
              <iframe title={t("mapTitle")} src={MAP_EMBED} loading="lazy" referrerPolicy="no-referrer-when-downgrade" className="size-full border-0" />
              <a
                href={contact.maps}
                target="_blank"
                rel="noopener"
                className="absolute start-2 top-2 inline-flex items-center gap-1.5 rounded-md bg-white px-2.5 py-1.5 text-sm font-medium text-[#1a73e8] shadow"
              >
                {t("openMaps")}
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-center gap-6 border-t border-surface-3 pt-7 lg:flex-row lg:justify-between">
          <p className="text-sm text-soft">{t("rights")}</p>
          <PaymentMarks label={t("payments")} />
          <ReduceEffects withHint={false} className="items-center gap-3 [&_.text-body]:text-sm [&_.text-body]:text-soft" />
        </div>
      </div>
    </footer>
  );
}
