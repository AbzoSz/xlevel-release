import type { Metadata } from "next";
import { Suspense } from "react";
import { useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { PageShell } from "@/components/shop/PageShell";
import { ResetPasswordForm } from "@/components/auth/ResetPasswordForm";

export async function generateMetadata({ params }: PageProps<"/[locale]/reset-password">): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "auth" });
  return { title: t("resetTitle"), robots: { index: false } };
}

/** Where the password-reset email lands (?token=…, or ?error=INVALID_TOKEN when the link has expired). */
export default function ResetPasswordPage() {
  const t = useTranslations("auth");
  return (
    <PageShell>
      <h1 className="display mt-6 text-head text-ink">{t("resetTitle")}</h1>
      <Suspense>
        <ResetPasswordForm />
      </Suspense>
    </PageShell>
  );
}
