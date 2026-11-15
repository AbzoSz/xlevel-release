import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageTitle, StatusPill } from "@/components/admin/bits";
import { StatusSelect } from "@/components/admin/StatusSelect";
import { QUOTE_STATUSES } from "@/db/schema";
import { describeParts, productIndex, quotes } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";
import { setQuoteStatus } from "@/app/admin/actions";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.quotes") };
}

export default async function AdminQuotes() {
  await requireAdmin();
  const { t, egp, when, locale } = await getAdmin();
  const { users, rows } = quotes();
  const index = productIndex();
  return (
    <>
      <PageTitle>{t("nav.quotes")}</PageTitle>
      <p className="mb-4 text-sm text-muted-foreground">{t("quotes.lead")}</p>
      {rows.length ? (
        <div className="grid max-w-4xl gap-4">
          {rows.map((q) => {
            const d = describeParts(q.buildParts, index, locale, t("common.deletedProduct"));
            return (
              <Card key={q.id} id={`q${q.id}`}>
                <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-3">
                  <CardTitle className="flex items-center gap-2">
                    {t("quotes.quote", { id: q.id })} <StatusPill status={q.status} />
                  </CardTitle>
                  <StatusSelect id={q.id} value={q.status} options={QUOTE_STATUSES} action={setQuoteStatus} label={t("quotes.statusLabel", { id: q.id })} />
                </CardHeader>
                <CardContent className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="grid gap-1">
                    <p className="text-muted-foreground">{when(q.createdAt)}</p>
                    <p>{q.name || t("common.guest")}</p>
                    {q.email || (q.userId && users.get(q.userId)) ? <p>{q.email || users.get(q.userId!)}</p> : null}
                    {q.phone ? <bdi className="block">{q.phone}</bdi> : null}
                    {q.message ? <p className="text-muted-foreground">{q.message}</p> : null}
                  </div>
                  <div className="grid content-start gap-1">
                    <ul className="grid gap-0.5 text-xs">
                      {d.rows.map((r, i) => (
                        <li key={i}>
                          <span className="text-muted-foreground">{t.has(`slots.${r.slot}`) ? t(`slots.${r.slot}`) : r.slot}</span> {r.qty > 1 ? `${r.qty} × ` : ""}
                          <bdi>{r.name}</bdi>
                        </li>
                      ))}
                    </ul>
                    {q.totalEgp != null ? <p className="font-medium tabular-nums">{egp(q.totalEgp)}</p> : null}
                    <a href={d.href} target="_blank" rel="noopener" className="underline underline-offset-4">
                      {t("common.openInBuild")}
                    </a>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{t("quotes.none")}</p>
      )}
    </>
  );
}
