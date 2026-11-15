import type { Metadata } from "next";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { CreditCard, MessageCircle, RotateCcw, ShieldCheck, Truck } from "lucide-react";
import { pageMetadata } from "@/i18n/metadata";
import { contact } from "@/data/contact";
import { SectionHeading } from "@/components/store/SectionHeading";

export async function generateMetadata({ params }: PageProps<"/[locale]/policies">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "store.policies" });
  const title = t("metaTitle");
  const description = t("metaDescription");
  return { title, description, ...pageMetadata(locale, "/policies", { title, description }) };
}

const SECTIONS = [
  { id: "shipping", Icon: Truck },
  { id: "returns", Icon: RotateCcw },
  { id: "warranty", Icon: ShieldCheck },
  { id: "payment", Icon: CreditCard },
] as const;

export default function PoliciesPage() {
  const t = useTranslations("store.policies");
  return (
    <main id="main" className="mx-auto w-full max-w-4xl flex-1 px-5 pt-12 sm:px-6 sm:pt-16">
      <SectionHeading level="h1" eyebrow={t("eyebrow")} title={t("title")} lead={t("lead")} />
      <div className="mt-10 grid gap-4">
        {SECTIONS.map(({ id, Icon }) => (
          <section key={id} id={id} aria-labelledby={`${id}-title`} className="card-surface scroll-mt-[calc(var(--nav-h)+24px)] rounded-2xl p-6 sm:p-7">
            <div className="flex items-start gap-4">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl border border-brand/20 bg-brand/10 text-brand">
                <Icon className="size-5" aria-hidden="true" />
              </span>
              <div>
                <h2 id={`${id}-title`} className="font-heading text-xl font-bold text-ink">
                  {t(`${id}.title`)}
                </h2>
                <p className="mt-2 leading-relaxed text-soft">{t(`${id}.body`)}</p>
              </div>
            </div>
          </section>
        ))}
      </div>
      <a href={contact.whatsapp.href} target="_blank" rel="noopener" className="btn-primary mt-8">
        <MessageCircle className="size-4" aria-hidden="true" />
        {t("whatsapp")}
      </a>
    </main>
  );
}
