"use client";

import { useMemo, useState, useTransition } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { ArrowDown, ArrowUp, Plus, RotateCcw, Search, Trash2, Wand2 } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { saveHomeList } from "@/app/admin/actions";

export type PickProduct = {
  id: string;
  name: string;
  /** lower-case name, Arabic name, brand, SKU and slug, for the search box */
  search: string;
  brand: string;
  sku: string;
  image: string | null;
  /** formatted price */
  price: string;
  /** percent off the was-price, 0 when there's none */
  discount: number;
};

type ListState = { id: string; max: number; custom: boolean; shown: string[] };

/** One tab per home page list: automatic, or the admin's own products in their order. */
export function HomePicksEditor({ products, lists }: { products: PickProduct[]; lists: ListState[] }) {
  const t = useTranslations("home");
  return (
    <Tabs defaultValue={lists[0].id}>
      <TabsList className="mb-4 h-auto flex-wrap">
        {lists.map((l) => (
          <TabsTrigger key={l.id} value={l.id}>
            {t(`lists.${l.id}.name`)}
            {l.custom ? <span aria-hidden="true" className="ms-1 size-1.5 rounded-full bg-primary" /> : null}
          </TabsTrigger>
        ))}
      </TabsList>
      {lists.map((l) => (
        <TabsContent key={l.id} value={l.id}>
          {/* keyed by what the server holds, so a save or reset starts the editor again from it */}
          <ListEditor key={`${l.custom}:${l.shown.join(",")}`} list={l} products={products} />
        </TabsContent>
      ))}
    </Tabs>
  );
}

function ListEditor({ list, products }: { list: ListState; products: PickProduct[] }) {
  const t = useTranslations("home");
  const router = useRouter();
  const byId = useMemo(() => new Map(products.map((p) => [p.id, p])), [products]);
  const [custom, setCustom] = useState(list.custom);
  const [ids, setIds] = useState<string[]>(list.shown);
  const [query, setQuery] = useState("");
  const [busy, start] = useTransition();
  const name = t(`lists.${list.id}.name`);

  const dirty = custom !== list.custom || (custom && ids.join(",") !== list.shown.join(","));
  const full = ids.length >= list.max;
  const chosen = ids.flatMap((id) => (byId.has(id) ? [byId.get(id)!] : []));

  const results = useMemo(() => {
    const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return [];
    return products.filter((p) => !ids.includes(p.id) && words.every((w) => p.search.includes(w))).slice(0, 8);
  }, [query, products, ids]);

  const move = (i: number, by: number) =>
    setIds((cur) => {
      const next = [...cur];
      const [item] = next.splice(i, 1);
      next.splice(i + by, 0, item);
      return next;
    });

  function save() {
    start(async () => {
      const r = await saveHomeList(list.id, custom ? ids : null);
      if (r.ok) toast.success(custom ? t("saved", { list: name }) : t("savedAuto", { list: name }));
      else toast.error(r.error ?? t("failed"));
      router.refresh();
    });
  }

  return (
    <Card>
      <CardHeader className="gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0 space-y-1">
            <CardTitle className="flex items-center gap-2">
              {name}
              <Badge variant={list.custom ? "default" : "secondary"}>{list.custom ? t("custom") : t("automatic")}</Badge>
            </CardTitle>
            <CardDescription className="max-w-2xl text-pretty">{t(`lists.${list.id}.lead`, { max: list.max })}</CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Switch id={`custom-${list.id}`} checked={custom} onCheckedChange={(v) => setCustom(v)} disabled={busy} />
            <Label htmlFor={`custom-${list.id}`}>{t("chooseMyself")}</Label>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6">
        {!custom ? (
          <p className="flex items-start gap-2 rounded-lg border border-dashed p-3 text-sm text-muted-foreground">
            <Wand2 className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
            {t(`lists.${list.id}.auto`)}
          </p>
        ) : null}

        <section aria-label={t("onStore", { list: name })}>
          <div className="mb-2 flex items-center justify-between gap-2">
            <h2 className="text-sm font-medium">{custom ? t("yourPicks") : t("showingNow")}</h2>
            <span className="text-xs text-muted-foreground tabular-nums">{t("count", { count: chosen.length, max: list.max })}</span>
          </div>
          {chosen.length ? (
            <ol className="divide-y rounded-lg border">
              {chosen.map((p, i) => (
                <li key={p.id} className="flex items-center gap-3 p-2">
                  <span className="w-5 text-center text-xs text-muted-foreground tabular-nums">{i + 1}</span>
                  <Thumb product={p} />
                  <ProductText product={p} showDeal={list.id === "deals"} t={t} />
                  {custom ? (
                    <div className="flex shrink-0 items-center gap-1">
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={t("moveUp", { name: p.name })} disabled={i === 0 || busy} onClick={() => move(i, -1)}>
                        <ArrowUp aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={t("moveDown", { name: p.name })} disabled={i === chosen.length - 1 || busy} onClick={() => move(i, 1)}>
                        <ArrowDown aria-hidden="true" />
                      </Button>
                      <Button type="button" variant="ghost" size="icon-sm" aria-label={t("remove", { name: p.name })} disabled={busy} onClick={() => setIds((cur) => cur.filter((x) => x !== p.id))}>
                        <Trash2 aria-hidden="true" />
                      </Button>
                    </div>
                  ) : null}
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-lg border border-dashed p-6 text-center text-sm text-muted-foreground">{custom ? t("emptyPicks") : t("emptyAuto")}</p>
          )}
        </section>

        {custom ? (
          <section aria-label={t("addTitle")} className="space-y-2">
            <Label htmlFor={`search-${list.id}`}>{t("addTitle")}</Label>
            <div className="relative">
              <Search className="pointer-events-none absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
              <Input
                id={`search-${list.id}`}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t("searchPlaceholder")}
                autoComplete="off"
                spellCheck={false}
                className="ps-8"
              />
            </div>
            {full ? <p className="text-xs text-muted-foreground">{t("full", { max: list.max })}</p> : null}
            {query.trim() ? (
              results.length ? (
                <ul className="divide-y rounded-lg border" aria-live="polite">
                  {results.map((p) => (
                    <li key={p.id} className="flex items-center gap-3 p-2">
                      <Thumb product={p} />
                      <ProductText product={p} showDeal={list.id === "deals"} t={t} />
                      <Button type="button" variant="outline" size="sm" disabled={full || busy} onClick={() => setIds((cur) => [...cur, p.id])}>
                        <Plus aria-hidden="true" />
                        {t("add")}
                      </Button>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-muted-foreground" aria-live="polite">
                  {t("noResults", { query: query.trim() })}
                </p>
              )
            ) : null}
          </section>
        ) : null}

        <div className="flex flex-wrap items-center gap-2 border-t pt-4">
          <Button type="button" onClick={save} disabled={!dirty || busy}>
            {busy ? t("saving") : t("save")}
          </Button>
          <Button
            type="button"
            variant="ghost"
            disabled={!dirty || busy}
            onClick={() => {
              setCustom(list.custom);
              setIds(list.shown);
              setQuery("");
            }}
          >
            <RotateCcw aria-hidden="true" />
            {t("discard")}
          </Button>
          {dirty ? <span className="text-xs text-muted-foreground">{t("unsaved")}</span> : null}
        </div>
      </CardContent>
    </Card>
  );
}

function Thumb({ product }: { product: PickProduct }) {
  return (
    <span className="product-frame relative size-12 shrink-0 overflow-hidden rounded-md border">
      {product.image ? <Image src={product.image} alt="" fill sizes="48px" className="object-contain" /> : null}
    </span>
  );
}

function ProductText({ product, showDeal, t }: { product: PickProduct; showDeal: boolean; t: ReturnType<typeof useTranslations> }) {
  return (
    <span className="min-w-0 flex-1">
      <span className="block truncate text-sm font-medium">{product.name}</span>
      <span className="flex flex-wrap items-center gap-x-2 text-xs text-muted-foreground">
        <span>{product.brand}</span>
        <span className="tabular-nums">{product.price}</span>
        {product.discount > 0 ? (
          <span className="font-medium text-emerald-600 dark:text-emerald-400">-{product.discount}%</span>
        ) : showDeal ? (
          <span className="text-amber-600 dark:text-amber-400">{t("noSalePrice")}</span>
        ) : null}
      </span>
    </span>
  );
}
