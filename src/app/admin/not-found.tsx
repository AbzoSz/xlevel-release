import { getAdmin } from "@/lib/admin-i18n";

/** Unknown admin pages, and every admin page for anyone who isn't an admin. */
export default async function AdminNotFound() {
  const { t } = await getAdmin();
  return (
    <main className="grid min-h-dvh place-items-center p-6 text-center">
      <div>
        <h1 className="text-2xl font-semibold">404</h1>
        <p className="mt-2 text-sm text-muted-foreground">{t("common.notFound")}</p>
      </div>
    </main>
  );
}
