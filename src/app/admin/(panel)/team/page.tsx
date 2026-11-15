import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageTitle } from "@/components/admin/bits";
import { AddAdminForm, AdminActions } from "@/components/admin/TeamForms";
import { admins } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("nav.team") };
}

/** Everyone with the admin role, and the form to add more. Every admin can see and use every admin page. */
export default async function TeamPage() {
  const me = await requireAdmin();
  const { t, when } = await getAdmin();
  const list = admins();
  return (
    <>
      <PageTitle>{t("nav.team")}</PageTitle>
      <p className="mb-6 max-w-3xl text-sm text-muted-foreground">{t("team.lead")}</p>
      <div className="grid gap-6 xl:grid-cols-[2fr_1fr]">
        <Card>
          <CardHeader>
            <CardTitle>{t("team.listTitle")}</CardTitle>
          </CardHeader>
          <CardContent className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>{t("team.name")}</TableHead>
                  <TableHead>{t("team.email")}</TableHead>
                  <TableHead>{t("team.since")}</TableHead>
                  <TableHead>
                    <span className="sr-only">{t("team.actions")}</span>
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {list.map((a) => (
                  <TableRow key={a.id}>
                    <TableCell className="font-medium">
                      {a.name}
                      {a.id === me.id ? (
                        <Badge variant="secondary" className="ms-2">
                          {t("team.you")}
                        </Badge>
                      ) : null}
                    </TableCell>
                    <TableCell>
                      <bdi>{a.email}</bdi>
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-muted-foreground">{when(a.createdAt)}</TableCell>
                    <TableCell>
                      <AdminActions id={a.id} name={a.name} self={a.id === me.id} />
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
        <Card className="self-start">
          <CardHeader>
            <CardTitle>{t("team.addTitle")}</CardTitle>
            <CardDescription>{t("team.addLead")}</CardDescription>
          </CardHeader>
          <CardContent>
            <AddAdminForm />
          </CardContent>
        </Card>
      </div>
    </>
  );
}
