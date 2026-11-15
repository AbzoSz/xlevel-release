import { SidebarInset, SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AdminSidebar } from "@/components/admin/AdminSidebar";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

export const instant = false;

/** The role check for every admin page, before anything is sent: a non-admin gets admin/not-found.tsx and a 404. */
export default async function AdminPanelLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const { t, locale } = await getAdmin();
  return (
    <SidebarProvider>
      <AdminSidebar email={admin.email} side={locale === "ar" ? "right" : "left"} />
      <SidebarInset>
        <header className="flex h-14 items-center gap-2 border-b px-4 print:hidden">
          <SidebarTrigger aria-label={t("shell.toggleSidebar")} />
          <span className="text-sm text-muted-foreground">{t("shell.panel")}</span>
        </header>
        <div className="flex-1 p-4 md:p-6">{children}</div>
      </SidebarInset>
    </SidebarProvider>
  );
}
