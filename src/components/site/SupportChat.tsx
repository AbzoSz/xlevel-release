"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUp, MessageCircle, X } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { contact } from "@/data/contact";
import { productHref } from "@/lib/product-utils";
import { ProductImage } from "@/components/shop/ProductImage";

export type ChatProduct = { slug: string; name: string; image: string | null };

const TOPICS = ["track", "confirm", "shipping", "warranty", "returns", "payment"] as const;

type Message = { id: number; from: "you" | "us"; text: string; ask?: string };

const waLink = (text: string) => `${contact.whatsapp.href}?text=${encodeURIComponent(text)}`;

/**
 * The corner help desk: an orange bubble that opens a small support panel (popular products, the common questions
 * answered on the spot, and a box for anything else). Only the hand-off goes to WhatsApp, with the question already typed.
 */
export function SupportChat({ popular }: { popular: ChatProduct[] }) {
  const t = useTranslations("store.supportChat");
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState("");
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState(false);
  const nextId = useRef(0);
  const toggle = useRef<HTMLButtonElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const log = useRef<HTMLDivElement>(null);
  const timer = useRef<number>(undefined);
  const panelId = useId();
  const inputId = useId();

  // focus the box on open; Escape closes and hands focus back to the bubble
  useEffect(() => {
    if (!open) return;
    input.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // keep the newest message in view
  useEffect(() => {
    const el = log.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  }, [messages, typing]);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const ask = (question: string, answer: string) => {
    setMessages((m) => [...m, { id: nextId.current++, from: "you", text: question }]);
    setTyping(true);
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => {
      setTyping(false);
      setMessages((m) => [...m, { id: nextId.current++, from: "us", text: answer, ask: question }]);
    }, 550);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = draft.trim();
    if (!q) return;
    setDraft("");
    ask(q, t("fallback"));
  };

  return (
    <>
      <AnimatePresence>
        {open ? (
          <motion.div
            id={panelId}
            role="dialog"
            aria-label={t("title")}
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.97 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed end-4 bottom-[calc(88px+env(safe-area-inset-bottom))] z-50 flex h-[min(600px,calc(100dvh-8rem))] w-[min(380px,calc(100vw-2rem))] origin-bottom-right flex-col overflow-hidden rounded-3xl border border-surface-3 bg-ground shadow-[0_30px_80px_-20px_rgb(0_0_0/0.6)] md:end-8 md:bottom-28 rtl:origin-bottom-left"
          >
            <div className="flex items-center gap-3 border-b border-surface-3 bg-surface-1 px-5 py-4">
              <span aria-hidden="true" className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 font-display text-sm font-black text-[#0a0a0a]">
                XL
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-heading text-sm font-bold text-ink">{t("title")}</p>
                <p className="flex items-center gap-1.5 text-xs text-soft">
                  <span aria-hidden="true" className="size-1.5 rounded-full bg-success" />
                  {t("status")}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  toggle.current?.focus();
                }}
                aria-label={t("close")}
                className="grid size-9 place-items-center rounded-full text-soft transition-colors hover:bg-surface-2 hover:text-ink focus-visible:outline-2 focus-visible:outline-brand"
              >
                <X className="size-[18px]" aria-hidden="true" />
              </button>
            </div>

            <div ref={log} aria-live="polite" className="no-scrollbar flex-1 space-y-4 overflow-y-auto overscroll-contain px-5 py-5">
              <div>
                <h2 className="font-display text-2xl font-bold text-ink">{t("greeting")}</h2>
                <p className="mt-1 text-sm text-soft">{t("intro")}</p>
              </div>

              {popular.length ? (
                <div>
                  <p className="mb-2 text-[11px] font-bold tracking-[0.14em] text-brand uppercase">{t("popular")}</p>
                  <ul className="grid grid-cols-2 gap-3">
                    {popular.map((p) => (
                      <li key={p.slug}>
                        <Link
                          href={productHref(p.slug)}
                          onClick={() => setOpen(false)}
                          className="group block overflow-hidden rounded-2xl border border-surface-3 bg-surface-1 transition-colors hover:border-brand/50 focus-visible:outline-2 focus-visible:outline-brand"
                        >
                          <span className="force-dark relative block aspect-square bg-surface-2">
                            {p.image ? <ProductImage src={p.image} alt="" fill sizes="170px" className="absolute inset-0" imageClassName="object-cover" /> : null}
                          </span>
                          <span className="product-name line-clamp-2 px-3 py-2 text-xs font-semibold text-ink transition-colors group-hover:text-brand">{p.name}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}

              {messages.map((m) =>
                m.from === "you" ? (
                  <p key={m.id} dir="auto" className="ms-auto w-fit max-w-[85%] rounded-2xl rounded-ee-md bg-brand px-4 py-2.5 text-sm font-medium break-words text-[#0a0a0a]">
                    {m.text}
                  </p>
                ) : (
                  <div key={m.id} className="w-fit max-w-[90%] rounded-2xl rounded-es-md border border-surface-3 bg-surface-1 px-4 py-3 text-sm text-ink">
                    <p>{m.text}</p>
                    <a
                      href={waLink(m.ask ?? "")}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-[#1fa855] px-3.5 py-1.5 text-xs font-bold text-white transition-colors hover:bg-[#18914a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand"
                    >
                      <MessageCircle className="size-3.5 fill-white" aria-hidden="true" />
                      {t("continue")}
                    </a>
                  </div>
                )
              )}

              {typing ? (
                <div aria-hidden="true" className="flex w-fit gap-1 rounded-2xl rounded-es-md border border-surface-3 bg-surface-1 px-4 py-3.5">
                  {[0, 1, 2].map((i) => (
                    <span key={i} className="size-1.5 animate-bounce rounded-full bg-soft motion-reduce:animate-none" style={{ animationDelay: `${i * 0.15}s` }} />
                  ))}
                </div>
              ) : null}

              <ul aria-label={t("quick")} className="flex flex-wrap gap-2 pt-1">
                {TOPICS.map((k) => (
                  <li key={k}>
                    <button
                      type="button"
                      onClick={() => ask(t(`topics.${k}.q`), t(`topics.${k}.a`))}
                      className="min-h-9 rounded-full border border-surface-3 bg-surface-1 px-3.5 py-1.5 text-xs font-semibold text-ink transition-colors hover:border-brand hover:text-brand focus-visible:outline-2 focus-visible:outline-brand"
                    >
                      {t(`topics.${k}.q`)}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            <form onSubmit={submit} className="flex items-center gap-2 border-t border-surface-3 bg-surface-1 px-3 py-3">
              <label htmlFor={inputId} className="sr-only">
                {t("placeholder")}
              </label>
              <input
                ref={input}
                id={inputId}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder={t("placeholder")}
                autoComplete="off"
                dir="auto"
                maxLength={500}
                className="min-w-0 flex-1 rounded-full border border-surface-3 bg-ground px-4 py-2.5 text-base text-ink outline-none placeholder:text-soft focus:border-brand sm:text-sm"
              />
              <button
                type="submit"
                disabled={!draft.trim()}
                aria-label={t("send")}
                className="grid size-10 shrink-0 place-items-center rounded-full bg-brand text-[#0a0a0a] transition-opacity focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-40"
              >
                <ArrowUp className="size-[18px]" aria-hidden="true" />
              </button>
            </form>
          </motion.div>
        ) : null}
      </AnimatePresence>

      <button
        ref={toggle}
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={open ? t("close") : t("open")}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        className="fixed end-4 bottom-[calc(16px+env(safe-area-inset-bottom))] z-50 grid size-14 place-items-center rounded-full bg-gradient-to-br from-brand to-brand-2 text-[#0a0a0a] shadow-[0_18px_40px_-12px_var(--brand-glow)] transition-transform duration-300 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-brand active:scale-95 motion-reduce:hover:scale-100 md:end-8 md:bottom-8"
      >
        {open ? null : <span aria-hidden="true" className="absolute inset-0 animate-ping rounded-full bg-brand/40 motion-reduce:hidden" />}
        {open ? <X className="relative size-6" aria-hidden="true" /> : <MessageCircle className="relative size-6 fill-[#0a0a0a]" aria-hidden="true" />}
      </button>
    </>
  );
}
