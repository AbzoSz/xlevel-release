"use client";

import { LogIn } from "lucide-react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { useRouter } from "@/i18n/navigation";
import { useAuth } from "@/components/auth/AuthProvider";
import type { AuthReason } from "@/components/auth/AuthDialog";

/** Shown to guests on account-only pages; signing in reloads the page with their data. */
export function SignInPrompt({ reason = "account" }: { reason?: AuthReason }) {
  const t = useTranslations();
  const { requireAuth } = useAuth();
  const router = useRouter();
  return (
    <div className="card-surface mt-8 grid max-w-md gap-5 rounded-2xl p-6 sm:p-7">
      <p className="text-base text-ink">{t(`auth.why.${reason}`)}</p>
      <Button variant="molten" size="xl" className="justify-self-start" onClick={() => requireAuth(() => router.refresh(), reason)}>
        <LogIn aria-hidden="true" />
        {t("auth.signIn")}
      </Button>
    </div>
  );
}
