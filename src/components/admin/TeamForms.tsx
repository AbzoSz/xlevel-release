"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { addAdmin, removeAdmin, setAdminPassword, type TeamResult } from "@/app/admin/actions";

/** Email first; name and password only matter when the email has no account yet. */
export function AddAdminForm() {
  const router = useRouter();
  const t = useTranslations("team");
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);
  return (
    <form
      className="grid gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        const form = e.currentTarget;
        const f = new FormData(form);
        start(async () => {
          const r = await addAdmin({ email: String(f.get("email") ?? ""), name: String(f.get("name") ?? ""), password: String(f.get("password") ?? "") }).catch(
            (): TeamResult => ({ ok: false, error: t("failed") }),
          );
          if (!r.ok) return setError(r.error);
          setError(null);
          form.reset();
          toast.success(r.message, { duration: 8000 });
          router.refresh();
        });
      }}
    >
      <div className="grid gap-1.5">
        <Label htmlFor="team-email">{t("email")}</Label>
        <Input id="team-email" name="email" type="email" required autoComplete="off" spellCheck={false} dir="ltr" />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="team-name">{t("name")}</Label>
        <Input id="team-name" name="name" autoComplete="off" maxLength={100} />
      </div>
      <div className="grid gap-1.5">
        <Label htmlFor="team-password">{t("password")}</Label>
        <Input id="team-password" name="password" type="password" autoComplete="new-password" minLength={8} maxLength={128} dir="ltr" aria-describedby="team-password-hint" />
        <p id="team-password-hint" className="text-xs text-muted-foreground">
          {t("passwordHint")}
        </p>
      </div>
      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={pending} className="justify-self-start">
        {pending ? t("adding") : t("add")}
      </Button>
    </form>
  );
}

/** Set a new password (in a dialog) and remove; nobody can remove themselves. */
export function AdminActions({ id, name, self }: { id: string; name: string; self: boolean }) {
  const router = useRouter();
  const t = useTranslations("team");
  const [open, setOpen] = useState(false);
  const [pending, start] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const done = (message: string) => {
    toast.success(message);
    router.refresh();
  };

  return (
    <div className="flex flex-wrap justify-end gap-2">
      <Button
        type="button"
        variant="outline"
        size="sm"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
      >
        {t("setPassword")}
      </Button>
      {self ? null : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-destructive"
          aria-label={t("removeLabel", { name })}
          disabled={pending}
          onClick={() => {
            if (!confirm(t("confirmRemove", { name }))) return;
            start(async () => {
              const r = await removeAdmin(id).catch((): TeamResult => ({ ok: false, error: t("failed") }));
              if (r.ok) done(r.message);
              else toast.error(r.error);
            });
          }}
        >
          {t("remove")}
        </Button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent closeLabel={t("cancel")}>
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const password = String(new FormData(e.currentTarget).get("password") ?? "");
              start(async () => {
                const r = await setAdminPassword(id, password).catch((): TeamResult => ({ ok: false, error: t("failed") }));
                if (!r.ok) return setError(r.error);
                done(r.message);
                setOpen(false);
              });
            }}
          >
            <DialogHeader>
              <DialogTitle>{t("setPasswordTitle", { name })}</DialogTitle>
              <DialogDescription>{t("setPasswordLead")}</DialogDescription>
            </DialogHeader>
            <div className="grid gap-1.5">
              <Label htmlFor={`pw-${id}`}>{t("newPassword")}</Label>
              <Input id={`pw-${id}`} name="password" type="password" required minLength={8} maxLength={128} autoComplete="new-password" dir="ltr" autoFocus />
              {error ? (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              ) : null}
            </div>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => setOpen(false)}>
                {t("cancel")}
              </Button>
              <Button type="submit" disabled={pending}>
                {t("savePassword")}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
