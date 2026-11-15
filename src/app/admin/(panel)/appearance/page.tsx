import { PageTitle } from "@/components/admin/bits";
import { BackdropCard } from "@/components/admin/BackdropCard";
import { getAdmin } from "@/lib/admin-i18n";
import { getCatalog } from "@/lib/catalog-server";
import { firstTransparent } from "@/lib/images-server";
import { BACKDROP_THEMES, getProductBackdrops } from "@/lib/site-settings";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.appearance") };
}

/** The pictures behind every product photo on the store: one for dark mode, one for light mode. */
export default async function AppearancePage() {
  await requireAdmin();
  const { t, locale } = await getAdmin();
  const [backdrops, catalog] = await Promise.all([getProductBackdrops(), getCatalog()]);
  // a real product for the preview, so the admin sees the cut-out on the new backdrop
  const withPhotos = catalog.filter((p) => p.images.length).slice(0, 40);
  const src = (await firstTransparent(withPhotos.map((p) => p.images[0]))) ?? withPhotos[0]?.images[0];
  const sample = withPhotos.find((p) => p.images[0] === src);
  const product = sample && src ? { src, name: locale === "ar" && sample.nameAr ? sample.nameAr : sample.name } : null;
  return (
    <>
      <PageTitle>{t("nav.appearance")}</PageTitle>
      <p className="mb-6 max-w-3xl text-sm text-pretty text-muted-foreground">{t("appearance.lead")}</p>
      <div className="grid gap-6 xl:grid-cols-2">
        {BACKDROP_THEMES.map((theme) => (
          <BackdropCard key={theme} theme={theme} url={backdrops[theme].url} custom={backdrops[theme].custom} product={product} />
        ))}
      </div>
    </>
  );
}
