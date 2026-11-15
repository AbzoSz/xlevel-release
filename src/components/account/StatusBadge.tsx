import { useTranslations } from "next-intl";
import type { OrderStatus } from "@/db/schema";
import { cn } from "@/lib/utils";

const TONE: Record<OrderStatus, string> = {
  pending: "bg-surface-3 text-ink",
  confirmed: "bg-gold/15 text-gold",
  processing: "bg-gold/15 text-gold",
  shipped: "bg-molten/15 text-molten",
  delivered: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
  cancelled: "bg-ember/15 text-ember",
};

export function StatusBadge({ status }: { status: OrderStatus }) {
  const t = useTranslations("account.statuses");
  return <span className={cn("inline-flex h-7 items-center rounded-full px-2.5 text-small font-medium", TONE[status])}>{t(status)}</span>;
}
