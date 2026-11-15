import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle } from "@/components/admin/bits";
import type { BuildParts } from "@/db/schema";
import { allBuilds, describeParts, productIndex } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.builds") };
}

type Entry = { key: string; source: "saved" | "order" | "quote"; ref: React.ReactNode; customer: string; parts: BuildParts | null; total: number | null; at: Date };

export default async function AdminBuilds() {
  await requireAdmin();
  const { t, egp, when, locale } = await getAdmin();
  const { users, saved, fromOrders, fromQuotes } = allBuilds();
  const index = productIndex();
  const who = (id: string | null) => (id ? (users.get(id)?.email ?? t("common.deletedAccount")) : t("common.guest"));
  const entries: Entry[] = [
    ...saved.map((b) => ({ key: `s${b.id}`, source: "saved" as const, ref: b.name, customer: who(b.userId), parts: b.parts, total: b.totalEgp, at: b.createdAt })),
    ...fromOrders.map((o) => ({
      key: `o${o.id}`,
      source: "order" as const,
      ref: (
        <Link href={`/admin/orders/${o.id}`} className="hover:underline">
          {o.orderNumber}
        </Link>
      ),
      customer: `${o.customerName} (${who(o.userId)})`,
      parts: o.buildParts,
      total: o.totalEgp,
      at: o.createdAt,
    })),
    ...fromQuotes.map((q) => ({
      key: `q${q.id}`,
      source: "quote" as const,
      ref: (
        <Link href={`/admin/quotes#q${q.id}`} className="hover:underline">
          {t("quotes.quote", { id: q.id })}
        </Link>
      ),
      customer: q.name || q.email || who(q.userId),
      parts: q.buildParts,
      total: q.totalEgp,
      at: q.createdAt,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime());

  return (
    <>
      <PageTitle>{t("nav.builds")}</PageTitle>
      <p className="mb-4 text-sm text-muted-foreground">{t("builds.lead")}</p>
      <div className="overflow-x-auto rounded-lg border">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>{t("builds.source")}</TableHead>
              <TableHead>{t("builds.build")}</TableHead>
              <TableHead>{t("common.customer")}</TableHead>
              <TableHead>{t("builds.parts")}</TableHead>
              <TableHead className="text-end">{t("common.total")}</TableHead>
              <TableHead>{t("common.date")}</TableHead>
              <TableHead>
                <span className="sr-only">{t("common.open")}</span>
              </TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {entries.length ? (
              entries.map((e) => {
                const d = describeParts(e.parts, index, locale, t("common.deletedProduct"));
                return (
                  <TableRow key={e.key} className="align-top">
                    <TableCell>
                      <Badge variant={e.source === "order" ? "default" : e.source === "quote" ? "secondary" : "outline"}>{t(`builds.${e.source}`)}</Badge>
                    </TableCell>
                    <TableCell className="font-medium">{e.ref}</TableCell>
                    <TableCell>{e.customer}</TableCell>
                    <TableCell className="max-w-md">
                      <ul className="grid gap-0.5 text-xs">
                        {d.rows.map((r, i) => (
                          <li key={i}>
                            <span className="text-muted-foreground">{t.has(`slots.${r.slot}`) ? t(`slots.${r.slot}`) : r.slot}</span> {r.qty > 1 ? `${r.qty} × ` : ""}
                            <bdi>{r.name}</bdi>
                          </li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="text-end tabular-nums">{e.total != null ? egp(e.total) : "—"}</TableCell>
                    <TableCell className="whitespace-nowrap">{when(e.at)}</TableCell>
                    <TableCell>
                      <a href={d.href} target="_blank" rel="noopener" className="whitespace-nowrap underline underline-offset-4">
                        {t("common.openInBuild")}
                      </a>
                    </TableCell>
                  </TableRow>
                );
              })
            ) : (
              <TableRow>
                <TableCell colSpan={7} className="text-muted-foreground">
                  {t("builds.none")}
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </>
  );
}
