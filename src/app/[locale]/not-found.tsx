import { House, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { categoryHref } from "@/lib/catalog";
import { loadCatalog } from "@/lib/catalog-server";

export default async function NotFound() {
  await loadCatalog();
  return <NotFoundView />;
}

function NotFoundView() {
  const t = useTranslations("store.notFound");
  return (
    <main id="main" className="relative isolate flex flex-1 items-center overflow-hidden">
      <div aria-hidden="true" className="bg-grid absolute inset-0 -z-10" />
      <div aria-hidden="true" className="absolute top-1/4 left-1/2 -z-10 size-[520px] -translate-x-1/2 rounded-full bg-brand/10 blur-[120px]" />
      <div className="mx-auto max-w-2xl px-5 py-24 text-center sm:py-32">
        <p className="text-gradient font-display text-[clamp(5rem,14vw,8.5rem)] leading-none font-black" aria-hidden="true">
          404
        </p>
        <h1 className="mt-6 font-display text-[clamp(1.4rem,3.5vw,2rem)] font-extrabold text-ink uppercase">{t("title")}</h1>
        <p className="mt-4 text-soft">{t("body")}</p>
        <div className="mt-9 flex flex-col justify-center gap-3 sm:flex-row">
          <Link href="/" className="btn-primary">
            <House className="size-4" aria-hidden="true" />
            {t("home")}
          </Link>
          <Link href={categoryHref("pc-components")} className="btn-ghost">
            <Search className="size-4" aria-hidden="true" />
            {t("browse")}
          </Link>
        </div>
      </div>
    </main>
  );
}
