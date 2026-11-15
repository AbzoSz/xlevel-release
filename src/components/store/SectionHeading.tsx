import { Link } from "@/i18n/navigation";
import { ArrowRight } from "lucide-react";
import { cn } from "cn";

/**
 * A section's heading as the store sets it: a short orange eyebrow after a hairline, the title in Orbitron capitals,
 * an optional lead, and an optional "view all" link (or any action) on the far side.
 */
export function SectionHeading({
  id,
  eyebrow,
  title,
  lead,
  action,
  center,
  level = "h2",
  className,
}: {
  id?: string;
  eyebrow: string;
  title: string;
  lead?: string;
  action?: { href: string; label: string } | React.ReactNode;
  center?: boolean;
  /** h1 on pages where this is the page title */
  level?: "h1" | "h2";
  className?: string;
}) {
  const H = level;
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-x-8 gap-y-5", center && "justify-center text-center", className)}>
      <div className={cn("min-w-0", center && "mx-auto max-w-2xl")}>
        <p className={cn("flex items-center gap-3 font-heading text-xs font-bold tracking-[0.3em] text-brand uppercase", center && "justify-center")}>
          <span aria-hidden="true" className="h-px w-6 bg-current opacity-70" />
          {eyebrow}
        </p>
        <H id={id} className="mt-3 font-display text-[clamp(1.6rem,4.2vw,2.6rem)] leading-[1.08] font-extrabold text-ink uppercase">
          {title}
        </H>
        {lead ? <p className="mt-3 text-base text-soft">{lead}</p> : null}
      </div>
      {action && typeof action === "object" && "href" in action ? (
        <Link href={action.href} className="group inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-ink transition-colors hover:text-brand">
          {action.label}
          <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5 rtl:rotate-180 rtl:group-hover:-translate-x-0.5" aria-hidden="true" />
        </Link>
      ) : (
        action
      )}
    </div>
  );
}
