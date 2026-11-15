"use client";

import { useEffect, useState } from "react";
import { ArrowUp } from "lucide-react";
import { useTranslations } from "next-intl";
import { usePathname } from "@/i18n/navigation";
import { cn } from "cn";
import { SupportChat, type ChatProduct } from "./SupportChat";

/**
 * The floating corner buttons: the support chat (an orange bubble, always there) at the end, and back-to-top at the
 * start once the page has scrolled a screen.
 */
export function WhatsAppButton({ popular }: { popular: ChatProduct[] }) {
  const t = useTranslations("whatsapp");
  const ts = useTranslations("store");
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > window.innerHeight * 0.8);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // the builder's own bar sits at the bottom of the screen
  if (pathname === "/build") return null;

  return (
    <aside aria-label={t("region")}>
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
        aria-label={ts("backToTop")}
        tabIndex={scrolled ? undefined : -1}
        aria-hidden={scrolled ? undefined : true}
        className={cn(
          "fixed start-4 bottom-[calc(20px+env(safe-area-inset-bottom))] z-40 grid size-12 place-items-center rounded-full border border-surface-3 bg-ground/85 text-ink shadow-lg backdrop-blur-md transition-[opacity,transform,border-color] duration-300 hover:border-brand/60 focus-visible:outline-2 focus-visible:outline-brand md:start-8 md:bottom-8",
          scrolled ? "opacity-100" : "pointer-events-none translate-y-3 opacity-0"
        )}
      >
        <ArrowUp className="size-5" aria-hidden="true" />
      </button>
      <SupportChat popular={popular} />
    </aside>
  );
}
