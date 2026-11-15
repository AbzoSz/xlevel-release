"use client";

import { Hammer, LogIn, LogOut, Package, UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { cn } from "@/lib/utils";
import { useAuth } from "./AuthProvider";

const trigger =
  "relative grid size-11 place-items-center rounded-(--radius) text-ink transition-colors duration-200 hover:bg-line/5 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none";

/** The navbar's account button: sign in as a guest; my orders, my builds and sign out when signed in. */
export function AccountMenu({ className }: { className?: string }) {
  const t = useTranslations();
  const { user, openAuth, signOut } = useAuth();

  if (!user)
    return (
      <button type="button" onClick={() => openAuth("signIn")} aria-label={t("auth.signIn")} className={cn(trigger, className)}>
        <UserRound className="size-5" aria-hidden="true" />
      </button>
    );

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={t("account.menu")} className={cn(trigger, className)}>
        <UserRound className="size-5" aria-hidden="true" />
        <span aria-hidden="true" className="absolute end-2 top-2 size-2 rounded-full bg-gold" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate">{t("account.signedInAs", { email: user.email })}</DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/account/orders" />}>
          <Package aria-hidden="true" />
          {t("account.myOrders")}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/account/builds" />}>
          <Hammer aria-hidden="true" />
          {t("account.myBuilds")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => void signOut()}>
          <LogOut aria-hidden="true" />
          {t("auth.signOut")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

/** The same choices as plain rows, for the phone menu. */
export function AccountLinks({ Row }: { Row: (p: { href: string; label: string; Icon: typeof LogIn }) => React.ReactNode }) {
  const t = useTranslations();
  const { user, openAuth, signOut } = useAuth();
  const row = "flex min-h-12 w-full items-center justify-between rounded-(--radius) px-3 text-body font-medium text-ink hover:bg-surface-2 focus-visible:ring-2 focus-visible:ring-gold focus-visible:outline-none";
  if (!user)
    return (
      <li>
        <button type="button" className={row} onClick={() => openAuth("signIn")}>
          {t("auth.signIn")}
          <LogIn className="size-4 text-gold" aria-hidden="true" />
        </button>
      </li>
    );
  return (
    <>
      {Row({ href: "/account/orders", label: t("account.myOrders"), Icon: Package })}
      {Row({ href: "/account/builds", label: t("account.myBuilds"), Icon: Hammer })}
      <li>
        <button type="button" className={row} onClick={() => void signOut()}>
          {t("auth.signOut")}
          <LogOut className="size-4 text-gold" aria-hidden="true" />
        </button>
      </li>
    </>
  );
}
