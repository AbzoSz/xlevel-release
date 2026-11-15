"use client";

import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Field, FieldDescription, FieldGroup, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";

export type AuthMode = "signIn" | "signUp" | "forgot";
export type AuthReason = "checkout" | "saveBuild" | "syncCart" | "account";

type Props = {
  open: boolean;
  mode: AuthMode;
  reason?: AuthReason;
  onModeChange: (m: AuthMode) => void;
  onOpenChange: (open: boolean) => void;
  onSignedIn: (userId: string) => void;
};

/** Sign in, create an account (email confirmation) and ask for a password reset: the shadcn login block, in a dialog. */
export function AuthDialog({ open, mode, reason, onModeChange, onOpenChange, onSignedIn }: Props) {
  const t = useTranslations("auth");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unverified, setUnverified] = useState<string | null>(null);

  const switchTo = (m: AuthMode) => {
    setError(null);
    setNotice(null);
    setUnverified(null);
    onModeChange(m);
  };

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const email = String(f.get("email") ?? "").trim();
    const password = String(f.get("password") ?? "");
    setBusy(true);
    setError(null);
    setNotice(null);
    setUnverified(null);
    try {
      if (mode === "signIn") {
        const { data, error } = await authClient.signIn.email({ email, password });
        if (error) {
          if (error.code === "EMAIL_NOT_VERIFIED") setUnverified(email);
          else setError(error.status === 401 ? t("invalid") : t("failed"));
        } else if (data) onSignedIn(data.user.id);
      } else if (mode === "signUp") {
        const name = String(f.get("name") ?? "").trim();
        const { data, error } = await authClient.signUp.email({ name, email, password, callbackURL: `/${locale}` });
        if (error) setError(error.code === "USER_ALREADY_EXISTS" || error.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL" ? t("exists") : error.code === "PASSWORD_TOO_SHORT" ? t("weak") : t("failed"));
        // signed in straight away when email confirmation is off; otherwise they confirm first
        else if (data?.token) onSignedIn(data.user.id);
        else setNotice(t("checkEmailBody", { email }));
      } else {
        await authClient.requestPasswordReset({ email, redirectTo: `/${locale}/reset-password` });
        setNotice(t("resetSent", { email }));
      }
    } catch {
      setError(t("failed"));
    } finally {
      setBusy(false);
    }
  }

  async function resend() {
    if (!unverified) return;
    setBusy(true);
    await authClient.sendVerificationEmail({ email: unverified, callbackURL: `/${locale}` }).catch(() => null);
    setBusy(false);
    setUnverified(null);
    setNotice(t("resent"));
  }

  const title = mode === "signIn" ? t("signInTitle") : mode === "signUp" ? (notice ? t("checkEmailTitle") : t("signUpTitle")) : t("forgotTitle");
  const body = reason && mode === "signIn" ? t(`why.${reason}`) : mode === "signIn" ? t("signInBody") : mode === "signUp" ? t("signUpBody") : t("forgotBody");
  const link = "font-medium text-ink underline underline-offset-4 hover:text-gold focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none rounded-sm";

  return (
    <Dialog open={open} onOpenChange={(o) => onOpenChange(o)}>
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{body}</DialogDescription>
        </DialogHeader>

        {notice ? (
          <div className="grid gap-4">
            <p role="status" className="rounded-md bg-surface-2 p-3 text-small text-ink">
              {notice}
            </p>
            <Button variant="steel" onClick={() => switchTo("signIn")}>
              {t("backToSignIn")}
            </Button>
          </div>
        ) : (
          <form onSubmit={submit} noValidate={false}>
            <FieldGroup className="gap-4">
              {mode === "signUp" ? (
                <Field>
                  <FieldLabel htmlFor="auth-name">{t("name")}</FieldLabel>
                  <Input id="auth-name" name="name" autoComplete="name" required minLength={2} maxLength={120} />
                </Field>
              ) : null}
              <Field>
                <FieldLabel htmlFor="auth-email">{t("email")}</FieldLabel>
                <Input id="auth-email" name="email" type="email" autoComplete="email" spellCheck={false} required />
              </Field>
              {mode !== "forgot" ? (
                <Field>
                  <div className="flex items-center">
                    <FieldLabel htmlFor="auth-password">{t("password")}</FieldLabel>
                    {mode === "signIn" ? (
                      <button type="button" onClick={() => switchTo("forgot")} className={`ms-auto text-small ${link}`}>
                        {t("forgot")}
                      </button>
                    ) : null}
                  </div>
                  <Input
                    id="auth-password"
                    name="password"
                    type="password"
                    autoComplete={mode === "signUp" ? "new-password" : "current-password"}
                    required
                    minLength={8}
                    aria-describedby={mode === "signUp" ? "auth-password-hint" : undefined}
                  />
                  {mode === "signUp" ? <FieldDescription id="auth-password-hint">{t("passwordHint")}</FieldDescription> : null}
                </Field>
              ) : null}

              {error ? (
                <p role="alert" className="text-small text-ember">
                  {error}
                </p>
              ) : null}
              {unverified ? (
                <div role="alert" className="grid gap-2 text-small text-ember">
                  {t("notVerified")}
                  <Button type="button" variant="steel" size="sm" onClick={resend} disabled={busy}>
                    {t("resend")}
                  </Button>
                </div>
              ) : null}

              <Button type="submit" variant="molten" size="lg" disabled={busy}>
                {busy ? t("working") : mode === "signIn" ? t("submitSignIn") : mode === "signUp" ? t("submitSignUp") : t("submitForgot")}
              </Button>

              <p className="text-center text-small text-soft">
                {mode === "signIn" ? (
                  <>
                    {t("noAccount")}{" "}
                    <button type="button" onClick={() => switchTo("signUp")} className={link}>
                      {t("signUp")}
                    </button>
                  </>
                ) : mode === "signUp" ? (
                  <>
                    {t("haveAccount")}{" "}
                    <button type="button" onClick={() => switchTo("signIn")} className={link}>
                      {t("signIn")}
                    </button>
                  </>
                ) : (
                  <button type="button" onClick={() => switchTo("signIn")} className={link}>
                    {t("backToSignIn")}
                  </button>
                )}
              </p>
            </FieldGroup>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
