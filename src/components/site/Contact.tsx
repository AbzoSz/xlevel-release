import { ArrowUpRight, MapPin } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Hub } from "@/components/ui/hairline-lazy";
import { contact } from "@/data/contact";
import { Reveal, RevealItem } from "./Reveal";

/** `key` is the label in the contact namespace for WhatsApp and phone; social networks keep their own names. */
const channels = [
  { key: "whatsapp", value: contact.whatsapp.label, href: contact.whatsapp.href, external: true },
  { key: "call", value: contact.phone.label, href: contact.phone.href, external: false },
  { key: null, name: "Facebook", value: contact.facebook.label, href: contact.facebook.href, external: true },
  { key: null, name: "Instagram", value: contact.instagram.label, href: contact.instagram.href, external: true },
  { key: null, name: "TikTok", value: contact.tiktok.label, href: contact.tiktok.href, external: true },
] as const;

/** Visit card: every way to reach the store, beside a figure of the one hub they all lead to. */
export function Contact() {
  const t = useTranslations("contact");
  return (
    <section id="contact" aria-labelledby="contact-title" className="frame mx-auto max-w-[1552px] pt-(--section-gap)">
      <div className="grid grid-cols-1 items-center gap-x-6 gap-y-12 lg:grid-cols-12">
        <div className="hidden lg:col-span-6 lg:block">
          <div className="mx-auto w-full max-w-[640px]">
            <Hub label={t("figure")} intensity={0.55} className="w-full" />
          </div>
        </div>

        <Reveal className="surface-glass rounded-[24px] p-6 text-ink sm:p-8 lg:col-span-5 lg:col-start-8">
          <RevealItem as="h2" id="contact-title" className="text-lead leading-[1.1] font-extrabold tracking-[-0.01em] font-stretch-112%">
            {t("title")}
          </RevealItem>
          <RevealItem as="p" className="mt-3 text-body text-soft">
            {t("lead")}
          </RevealItem>
          <RevealItem as="ul" className="mt-6">
            {channels.map((c) => (
              <li key={c.href}>
                <a
                  href={c.href}
                  {...(c.external ? { target: "_blank", rel: "noopener" } : {})}
                  className="group -mx-2 flex min-h-12 items-center justify-between gap-4 rounded-(--radius) px-2 transition-colors duration-200 hover:bg-line/5"
                >
                  <span className="text-small font-semibold text-soft" lang={c.key ? undefined : "en"}>
                    {c.key ? t(c.key) : c.name}
                  </span>
                  <span className="flex items-center gap-2 text-body font-medium tabular-nums">
                    <bdi dir="ltr">{c.value}</bdi>
                    <ArrowUpRight className="size-4 text-gold transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
                  </span>
                </a>
              </li>
            ))}
          </RevealItem>
          <RevealItem className="mt-6">
            <Button
              variant="molten"
              size="xl"
              className="w-full"
              nativeButton={false}
              render={<a href={contact.maps} target="_blank" rel="noopener" />}
            >
              <MapPin aria-hidden="true" />
              {t("visit")}
            </Button>
            <p className="mt-3 text-small text-soft">{t("mapsNote")}</p>
          </RevealItem>
        </Reveal>
      </div>
    </section>
  );
}
