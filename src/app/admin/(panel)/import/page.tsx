import { PageTitle } from "@/components/admin/bits";
import { CsvImport } from "@/components/admin/CsvImport";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.import") };
}

export default async function ImportPage() {
  await requireAdmin();
  const { t } = await getAdmin();
  return (
    <>
      <PageTitle>{t("nav.import")}</PageTitle>
      <CsvImport />
    </>
  );
}
