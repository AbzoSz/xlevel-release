import { notFound } from "next/navigation";
import { PrintButton } from "@/components/admin/PrintButton";
import { describeParts, orderDetail, productIndex } from "@/lib/admin-data";
import { getAdmin } from "@/lib/admin-i18n";
import { requireAdmin } from "@/lib/session";

/** Admin pages check the session on the server before rendering, so navigating here may block. */
export const instant = false;

export async function generateMetadata() {
  const { t } = await getAdmin();
  return { title: t("orders.packingSlip") };
}

/** Print-friendly: no prices beyond the cash to collect, big order number, a tick box per line. */
export default async function PackingSlip({ params }: PageProps<"/admin/orders/[id]/packing">) {
  await requireAdmin();
  const { t, egp, when, locale } = await getAdmin();
  const d = orderDetail(Number((await params).id));
  if (!d) notFound();
  const { order: o, items } = d;
  const build = o.buildParts ? describeParts(o.buildParts, productIndex(), locale, t("common.deletedProduct")) : null;
  return (
    <article className="mx-auto max-w-2xl bg-white p-8 text-black print:max-w-none print:p-0">
      <div className="mb-6 flex items-start justify-between gap-4 print:hidden">
        <p className="text-sm text-neutral-600">{t("packing.preview")}</p>
        <PrintButton />
      </div>
      <header className="flex items-start justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="text-sm">X Level</p>
          <h1 className="text-3xl font-bold tabular-nums">{o.orderNumber}</h1>
          <p className="text-sm">{when(o.createdAt)}</p>
        </div>
        <div className="text-end text-sm">
          <p className="font-semibold">{t("packing.cashToCollect")}</p>
          <p className="text-2xl font-bold tabular-nums">{egp(o.totalEgp)}</p>
        </div>
      </header>
      <section className="border-b border-black py-4 text-sm">
        <p className="font-semibold">{t("packing.deliverTo")}</p>
        <p className="text-lg">{o.customerName}</p>
        <p>
          <bdi>{o.phone}</bdi>
        </p>
        <p>
          {o.address}, {o.city}
        </p>
        {o.notes ? <p className="mt-1">{t("orders.notes", { notes: o.notes })}</p> : null}
      </section>
      <table className="mt-4 w-full text-sm">
        <thead>
          <tr className="border-b border-black text-start">
            <th className="w-8 py-2">
              <span className="sr-only">{t("packing.packed")}</span>
            </th>
            <th className="py-2">{t("packing.item")}</th>
            <th className="py-2">{t("common.sku")}</th>
            <th className="py-2 text-end">{t("common.qty")}</th>
          </tr>
        </thead>
        <tbody>
          {items.map((i) => (
            <tr key={i.id} className="border-b border-neutral-300">
              <td className="py-2">
                <span className="inline-block size-4 border border-black" aria-hidden="true" />
              </td>
              <td className="py-2">
                <bdi>{i.nameSnapshot}</bdi>
              </td>
              <td className="py-2 font-mono text-xs">{i.sku}</td>
              <td className="py-2 text-end text-base font-semibold tabular-nums">{i.quantity}</td>
            </tr>
          ))}
        </tbody>
      </table>
      {build ? (
        <section className="mt-4 text-sm">
          <p className="font-semibold">{t("packing.assemble")}</p>
          <ul>
            {build.rows.map((r, i) => (
              <li key={i}>
                {t.has(`slots.${r.slot}`) ? t(`slots.${r.slot}`) : r.slot}: {r.qty > 1 ? `${r.qty} × ` : ""}
                <bdi>{r.name}</bdi>
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </article>
  );
}
