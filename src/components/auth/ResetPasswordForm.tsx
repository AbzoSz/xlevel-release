"use client";

import { useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { Field, FieldDescription, FieldLabel } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { authClient } from "@/lib/auth-client";
import { useAuth } from "./AuthProvider";

export function ResetPasswordForm() {
  const t = useTranslations("auth");
  const q = useSearchParams();
  const token = q.get("token");
  const { openAuth } = useAuth();
  const [state, setState] = useState<"idle" | "busy" | "done" | "invalid" | "failed">(token && !q.get("error") ? "idle" : "invalid");

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!token) return;
    setState("busy");
    const newPassword = String(new FormData(e.currentTarget).get("password") ?? "");
    const { error } = await authClient.resetPassword({ newPassword, token });
    setState(error ? (error.code === "INVALID_TOKEN" ? "invalid" : "failed") : "done");
  }

  if (state === "done" || state === "invalid")
    return (
      <div className="mt-6 grid max-w-sm gap-4">
        <p role="status" className="text-body text-ink">
          {state === "done" ? t("resetDone") : t("resetInvalid")}
        </p>
        <Button variant="molten" size="xl" className="justify-self-start" onClick={() => openAuth(state === "done" ? "signIn" : "forgot")}>
          {state === "done" ? t("signIn") : t("forgotTitle")}
        </Button>
      </div>
    );

  return (
    <form onSubmit={submit} className="mt-6 grid max-w-sm gap-4 pb-16">
      <Field>
        <FieldLabel htmlFor="reset-password">{t("newPassword")}</FieldLabel>
        <Input id="reset-password" name="password" type="password" autoComplete="new-password" required minLength={8} aria-describedby="reset-hint" />
        <FieldDescription id="reset-hint">{t("passwordHint")}</FieldDescription>
      </Field>
      {state === "failed" ? (
        <p role="alert" className="text-small text-ember">
          {t("failed")}
        </p>
      ) : null}
      <Button type="submit" variant="molten" size="xl" disabled={state === "busy"}>
        {state === "busy" ? t("working") : t("submitReset")}
      </Button>
    </form>
  );
}
