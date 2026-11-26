"use client";

import { useTransition } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { Boxes, ExternalLink, House, FileUp, Hammer, Languages, LayoutDashboard, LogOut, MessageSquareQuote, Package, Palette, ShoppingCart, Users } from "lucide-react";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { authClient } from "@/lib/auth-client";
import { setAdminLocale } from "@/app/admin/actions";

const NAV = [
  { href: "/admin", key: "dashboard", Icon: LayoutDashboard },
  { href: "/admin/products", key: "products", Icon: Package },
  { href: "/admin/inventory", key: "inventory", Icon: Boxes },
  { href: "/admin/import", key: "import", Icon: FileUp },
  { href: "/admin/orders", key: "orders", Icon: ShoppingCart },
  { href: "/admin/builds", key: "builds", Icon: Hammer },
  { href: "/admin/quotes", key: "quotes", Icon: MessageSquareQuote },
  { href: "/admin/home", key: "home", Icon: House },
  { href: "/admin/appearance", key: "appearance", Icon: Palette },
  { href: "/admin/team", key: "team", Icon: Users },
] as const;

export function AdminSidebar({ email, side }: { email: string; side: "left" | "right" }) {
  const path = usePathname();
  const router = useRouter();
  const locale = useLocale();
  const t = useTranslations();
  const [switching, start] = useTransition();
  const other = locale === "ar" ? "en" : "ar";
  return (
    <Sidebar side={side} className="print:hidden">
      <SidebarHeader className="px-4 py-3">
        <span className="font-semibold">X Level</span>
        <span className="truncate text-xs text-muted-foreground" dir="ltr">
          {email}
        </span>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {NAV.map(({ href, key, Icon }) => (
                <SidebarMenuItem key={href}>
                  <SidebarMenuButton isActive={href === "/admin" ? path === href : path.startsWith(href)} render={<Link href={href} />}>
                    <Icon aria-hidden="true" />
                    <span>{t(`nav.${key}`)}</span>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              disabled={switching}
              title={t("shell.switchLanguageLabel")}
              onClick={() =>
                start(async () => {
                  await setAdminLocale(other);
                  router.refresh();
                })
              }
            >
              <Languages aria-hidden="true" />
              <span lang={other}>{t("shell.switchLanguage")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton render={<a href={`/${locale}`} target="_blank" rel="noopener" />}>
              <ExternalLink aria-hidden="true" />
              <span>{t("shell.viewStore")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={() => authClient.signOut().then(() => (window.location.href = `/${locale}`))}>
              <LogOut aria-hidden="true" />
              <span>{t("shell.signOut")}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
