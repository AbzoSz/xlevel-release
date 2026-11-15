import Link from "next/link";
import type { OrderStatus } from "@/db/schema";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { getAdmin } from "@/lib/admin-i18n";

export function PageTitle({ children, actions }: { children: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
      <h1 className="text-2xl font-semibold">{children}</h1>
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

const TONE: Record<string, "default" | "secondary" | "outline" | "destructive"> = {
  pending: "outline",
  new: "outline",
  confirmed: "secondary",
  contacted: "secondary",
  processing: "secondary",
  shipped: "default",
  delivered: "default",
  closed: "secondary",
  cancelled: "destructive",
};

export async function StatusPill({ status }: { status: OrderStatus | string }) {
  const { t } = await getAdmin();
  return <Badge variant={TONE[status] ?? "outline"}>{t.has(`status.${status}`) ? t(`status.${status}`) : status}</Badge>;
}

/** Previous / next links that keep the current filters. */
export async function Pager({ page, pages, total, params, base }: { page: number; pages: number; total: number; params: Record<string, string | undefined>; base: string }) {
  const { t } = await getAdmin();
  const href = (p: number) => {
    const q = new URLSearchParams(Object.entries(params).filter((e): e is [string, string] => !!e[1]));
    q.set("page", String(p));
    return `${base}?${q}`;
  };
  return (
    <nav aria-label={t("pager.label")} className="mt-4 flex items-center justify-between gap-3 text-sm text-muted-foreground">
      <span>{t("pager.summary", { total, page, pages })}</span>
      <span className="flex gap-2">
        {page > 1 ? (
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={href(page - 1)} />}>
            {t("pager.previous")}
          </Button>
        ) : null}
        {page < pages ? (
          <Button variant="outline" size="sm" nativeButton={false} render={<Link href={href(page + 1)} />}>
            {t("pager.next")}
          </Button>
        ) : null}
      </span>
    </nav>
  );
}

export const pageOf = (v: string | string[] | undefined) => Math.max(1, Number(Array.isArray(v) ? v[0] : v) || 1);
export const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) || undefined;
