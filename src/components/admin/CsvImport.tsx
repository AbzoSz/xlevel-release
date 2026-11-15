"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Papa from "papaparse";
import { Download, FileUp, ImageUp } from "lucide-react";
import { toast } from "sonner";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { csvTemplateColumns, importCsv, importImageUrls, previewCsv, productSkus, uploadImage } from "@/app/admin/actions";
import { unzipSync } from "fflate";
import type { CsvRow, ImportResult, RowPlan, StockMode } from "@/lib/csv-import";
import { compressImage } from "@/lib/image-client";
import { ProductImage } from "@/components/shop/ProductImage";

function DropZone({ label, accept, multiple, onFiles, children }: { label: string; accept: string; multiple?: boolean; onFiles: (f: File[]) => void; children?: React.ReactNode }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  return (
    <div
      onDragOver={(e) => {
        e.preventDefault();
        setOver(true);
      }}
      onDragLeave={() => setOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setOver(false);
        onFiles([...e.dataTransfer.files]);
      }}
      className={cn("grid place-items-center gap-2 rounded-lg border-2 border-dashed p-6 text-center text-sm text-muted-foreground", over && "border-primary bg-muted")}
    >
      {children}
      <Button type="button" variant="outline" size="sm" onClick={() => input.current?.click()}>
        {label}
      </Button>
      <input
        ref={input}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        tabIndex={-1}
        aria-hidden="true"
        onChange={(e) => {
          onFiles([...(e.target.files ?? [])]);
          e.target.value = "";
        }}
      />
    </div>
  );
}

const download = (name: string, text: string) => {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob(["﻿" + text], { type: "text/csv;charset=utf-8" }));
  a.download = name;
  a.click();
  URL.revokeObjectURL(a.href);
};

const code = (chunks: React.ReactNode) => <code dir="ltr">{chunks}</code>;

export function CsvImport() {
  const router = useRouter();
  const t = useTranslations("import");
  const [rows, setRows] = useState<CsvRow[] | null>(null);
  const [fileName, setFileName] = useState("");
  const [mode, setMode] = useState<StockMode>("add");
  const [preview, setPreview] = useState<RowPlan[] | null>(null);
  const [confirmed, setConfirmed] = useState<Set<number>>(new Set());
  const [busy, setBusy] = useState(false);
  const [results, setResults] = useState<ImportResult[] | null>(null);
  /** files for the image_files column, by lower-case name (loose files or the contents of a .zip) */
  const [imageFiles, setImageFiles] = useState<Map<string, File>>(new Map());
  const [imgProgress, setImgProgress] = useState<{ done: number; total: number } | null>(null);
  const [imgNotes, setImgNotes] = useState<Map<number, { ok: number; errors: string[] }>>(new Map());

  async function addImageFiles(files: File[]) {
    const next = new Map(imageFiles);
    for (const f of files) {
      if (/\.zip$/i.test(f.name)) {
        try {
          const entries = unzipSync(new Uint8Array(await f.arrayBuffer()));
          for (const [name, data] of Object.entries(entries)) {
            const base = name.split("/").pop()!;
            if (!/\.(png|jpe?g|webp|avif)$/i.test(base) || base.startsWith(".")) continue;
            const type = /\.png$/i.test(base) ? "image/png" : /\.webp$/i.test(base) ? "image/webp" : /\.avif$/i.test(base) ? "image/avif" : "image/jpeg";
            next.set(base.toLowerCase(), new File([data.slice().buffer as ArrayBuffer], base, { type }));
          }
        } catch {
          toast.error(t("zipFailed", { file: f.name }));
        }
      } else if (f.type.startsWith("image/")) next.set(f.name.toLowerCase(), f);
    }
    setImageFiles(next);
  }

  /** After the rows are saved: download URLs (5 per request) and upload files, row by row, never stopping on a failure. */
  async function runImages(done: ImportResult[], plans: RowPlan[]) {
    const byLine = new Map(plans.map((p) => [p.line, p]));
    type Job = { line: number; productId: string } & ({ urls: string[] } | { file: string });
    const jobs: Job[] = [];
    const notes = new Map<number, { ok: number; errors: string[] }>();
    const note = (line: number) => notes.get(line) ?? notes.set(line, { ok: 0, errors: [] }).get(line)!;
    for (const r of done) {
      const img = byLine.get(r.line)?.images;
      if (!r.productId || !img) continue;
      if (img.skip) {
        note(r.line).errors.push(img.skip);
        continue;
      }
      img.invalid.forEach((u) => note(r.line).errors.push(t("onlyHttps", { url: u })));
      for (let i = 0; i < img.urls.length; i += 5) jobs.push({ line: r.line, productId: r.productId, urls: img.urls.slice(i, i + 5) });
      img.files.forEach((file) => jobs.push({ line: r.line, productId: r.productId!, file }));
    }
    if (!jobs.length) return setImgNotes(notes);
    setImgProgress({ done: 0, total: jobs.length });
    for (const [i, job] of jobs.entries()) {
      try {
        if ("urls" in job) {
          for (const u of await importImageUrls(job.productId, job.urls)) {
            if (u.ok) note(job.line).ok++;
            else note(job.line).errors.push(`${u.url}: ${u.error}`);
          }
        } else {
          const f = imageFiles.get(job.file.toLowerCase());
          if (!f) note(job.line).errors.push(t("notInFiles", { file: job.file }));
          else {
            const { file } = await compressImage(f);
            const form = new FormData();
            form.set("file", file);
            const r = await uploadImage(job.productId, form);
            if (r.ok) note(job.line).ok++;
            else note(job.line).errors.push(`${job.file}: ${r.error}`);
          }
        }
      } catch {
        note(job.line).errors.push("urls" in job ? t("requestFailed") : t("uploadFailed"));
      }
      setImgProgress({ done: i + 1, total: jobs.length });
    }
    setImgNotes(notes);
    setImgProgress(null);
  }

  async function template() {
    const cols = await csvTemplateColumns();
    const example: Record<string, string> = {
      category: "graphics-cards",
      subcategories: "nvidia-rtx",
      brand: "ASUS",
      variant: "8GB",
      name_en: "ASUS Dual GeForce RTX 5060",
      price_egp: "21000",
      stock: "5",
      is_active: "true",
      badges: "new",
      spec_GPU: "NVIDIA GeForce RTX 5060",
      spec_lengthMm: "230",
      image_urls: "https://example.com/rtx-5060-front.png|https://example.com/rtx-5060-back.png",
      image_files: "",
    };
    download("xlevel-products-template.csv", Papa.unparse({ fields: cols, data: [cols.map((c) => example[c] ?? "")] }));
  }

  async function plan(data: CsvRow[], m: StockMode) {
    setBusy(true);
    try {
      setPreview(await previewCsv(data, m));
    } catch {
      toast.error(t("checkFailed"));
    }
    setBusy(false);
  }

  function readCsv(files: File[]) {
    const f = files[0];
    if (!f) return;
    setResults(null);
    setPreview(null);
    setConfirmed(new Set());
    Papa.parse<CsvRow>(f, {
      header: true,
      skipEmptyLines: "greedy",
      transformHeader: (h) => h.trim(),
      complete: (res) => {
        if (res.errors.length) toast.error(t("csvError", { message: res.errors[0].message, row: (res.errors[0].row ?? 0) + 2 }));
        setFileName(f.name);
        setRows(res.data);
        void plan(res.data, mode);
      },
    });
  }

  async function run() {
    if (!rows) return;
    setBusy(true);
    try {
      const done = await importCsv(rows, mode, [...confirmed]);
      const plans = preview ?? [];
      setResults(done);
      setImgNotes(new Map());
      setPreview(null);
      setRows(null);
      setBusy(false);
      await runImages(done, plans);
      toast.success(t("finished"));
      router.refresh();
    } catch {
      toast.error(t("failed"));
    }
    setBusy(false);
  }

  const counts = preview?.reduce((c, r) => ({ ...c, [r.status]: (c[r.status] ?? 0) + 1 }), {} as Record<string, number>);
  const importable = preview?.filter((r) => r.status !== "error" && (!r.warning || confirmed.has(r.line))).length ?? 0;
  const summary = results?.reduce((c, r) => ({ ...c, [r.status]: (c[r.status] ?? 0) + 1 }), {} as Record<string, number>);

  return (
    <div className="grid max-w-6xl gap-8">
      <section className="grid gap-4 rounded-lg border p-4" aria-labelledby="step1">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 id="step1" className="font-semibold">
            {t("step1")}
          </h2>
          <Button type="button" variant="outline" size="sm" onClick={template}>
            <Download aria-hidden="true" /> {t("template")}
          </Button>
        </div>
        <p className="text-sm text-muted-foreground">{t.rich("lead", { code })}</p>
        <fieldset className="flex flex-wrap gap-x-6 gap-y-2 text-sm">
          <legend className="mb-1 font-medium">{t("stockColumn")}</legend>
          {(
            [
              ["add", t("modeAdd")],
              ["replace", t("modeReplace")],
            ] as const
          ).map(([m, label]) => (
            <label key={m} className="flex items-center gap-2">
              <input
                type="radio"
                name="stock-mode"
                value={m}
                checked={mode === m}
                onChange={() => {
                  setMode(m);
                  if (rows) void plan(rows, m);
                }}
              />
              {label}
            </label>
          ))}
        </fieldset>
        <DropZone label={t("chooseImages")} accept="image/*,.zip,application/zip" multiple onFiles={(f) => void addImageFiles(f)}>
          <ImageUp className="size-6" aria-hidden="true" />
          <p>{t.rich("imagesFor", { code })}</p>
          {imageFiles.size ? <p className="text-foreground">{t("imagesReady", { count: imageFiles.size })}</p> : null}
        </DropZone>
        <DropZone label={t("chooseCsv")} accept=".csv,text/csv" onFiles={readCsv}>
          <FileUp className="size-6" aria-hidden="true" />
          <p>{t("dropCsv")}</p>
        </DropZone>
        {busy ? (
          <p role="status" className="text-sm">
            {t("working")}
          </p>
        ) : null}

        {results ? (
          <div className="grid gap-2">
            <p role="status" className="rounded-lg bg-muted p-3 text-sm">
              {t("imported", { created: summary?.created ?? 0, updated: summary?.updated ?? 0, skipped: summary?.skipped ?? 0 })}
            </p>
            {imgProgress ? (
              <label className="grid gap-1 text-sm">
                <span>{t("imageBatches", { done: imgProgress.done, total: imgProgress.total })}</span>
                <progress value={imgProgress.done} max={imgProgress.total} className="h-2 w-full" />
              </label>
            ) : null}
            <div className="max-h-[28rem] overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("line")}</TableHead>
                    <TableHead>{t("product")}</TableHead>
                    <TableHead>{t("result")}</TableHead>
                    <TableHead>{t("stock")}</TableHead>
                    <TableHead>{t("images")}</TableHead>
                    <TableHead>{t("note")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {results.map((r) => (
                    <TableRow key={r.line}>
                      <TableCell className="tabular-nums">{r.line}</TableCell>
                      <TableCell>{r.productId ? <a href={`/admin/products/${r.productId}`} className="hover:underline">{r.name}</a> : r.name}</TableCell>
                      <TableCell>
                        <Badge variant={r.status === "skipped" ? "outline" : r.status === "created" ? "default" : "secondary"}>{t(`rowStatus.${r.status}`)}</Badge>
                      </TableCell>
                      <TableCell className="tabular-nums" dir="ltr">
                        {r.stock ? (r.stock.from == null ? r.stock.to : `${r.stock.from} → ${r.stock.to}`) : "—"}
                      </TableCell>
                      <TableCell className="max-w-72 text-xs">
                        {imgNotes.get(r.line)?.ok ? <span>{t("added", { count: imgNotes.get(r.line)!.ok })} </span> : null}
                        {imgNotes.get(r.line)?.errors.length ? <span className="text-destructive">{imgNotes.get(r.line)!.errors.join("; ")}</span> : null}
                      </TableCell>
                      <TableCell className="text-xs text-muted-foreground">{r.reason}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        ) : null}

        {preview ? (
          <>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              <span className="font-medium">{fileName}</span>
              <Badge>{t("new", { count: counts?.new ?? 0 })}</Badge>
              <Badge variant="secondary">{t("toUpdate", { count: counts?.update ?? 0 })}</Badge>
              <Badge variant="destructive">{t("errors", { count: counts?.error ?? 0 })}</Badge>
              {preview.some((r) => r.warning) ? <Badge variant="outline">{t("toCheck", { count: preview.filter((r) => r.warning).length })}</Badge> : null}
            </div>
            <div className="max-h-[36rem] overflow-auto rounded-lg border">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>{t("line")}</TableHead>
                    <TableHead>{t("product")}</TableHead>
                    <TableHead>{t("result")}</TableHead>
                    <TableHead>{t("changes")}</TableHead>
                    <TableHead>{t("stock")}</TableHead>
                    <TableHead>{t("images")}</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {preview.map((r) => (
                    <TableRow key={r.line} className="align-top">
                      <TableCell className="tabular-nums">{r.line}</TableCell>
                      <TableCell className="min-w-56">
                        <div className="flex items-center gap-2">
                          {r.match?.thumb ? <ProductImage src={r.match.thumb} alt="" width={36} height={36} className="size-9 shrink-0 rounded" /> : null}
                          <span>{r.name}</span>
                        </div>
                        {r.warning ? (
                          <label className="mt-2 flex items-start gap-2 rounded bg-amber-500/10 p-2 text-xs">
                            <input
                              type="checkbox"
                              className="mt-0.5"
                              checked={confirmed.has(r.line)}
                              onChange={(e) => {
                                const next = new Set(confirmed);
                                if (e.target.checked) next.add(r.line);
                                else next.delete(r.line);
                                setConfirmed(next);
                              }}
                            />
                            <span>
                              <strong>{t("check")}</strong> {r.warning} {t("tickToImport")}
                            </span>
                          </label>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        <Badge variant={r.status === "error" ? "destructive" : r.status === "new" ? "default" : "secondary"}>{t(`rowStatus.${r.status}`)}</Badge>
                        {r.reasons.length ? <p className="mt-1 max-w-64 text-xs text-destructive">{r.reasons.join("; ")}</p> : null}
                      </TableCell>
                      <TableCell className="text-xs">
                        {r.changes.length ? (
                          <ul className="grid gap-0.5">
                            {r.changes.map((ch) => (
                              <li key={ch.field}>
                                <span className="font-mono">{ch.field}</span>: <span className="text-muted-foreground line-through">{ch.from || t("emptyValue")}</span> {"→"} {ch.to || t("emptyValue")}
                              </li>
                            ))}
                          </ul>
                        ) : r.status === "update" ? (
                          <span className="text-muted-foreground">{t("noFieldChanges")}</span>
                        ) : null}
                      </TableCell>
                      <TableCell className="whitespace-nowrap tabular-nums" dir="ltr">
                        {r.stock ? (r.stock.from == null ? r.stock.to : `${r.stock.from} → ${r.stock.to}`) : "—"}
                      </TableCell>
                      <TableCell className="max-w-64 text-xs">{r.images ? <ImagePlan images={r.images} files={imageFiles} /> : null}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
            <Button type="button" onClick={run} disabled={busy || !importable} className="justify-self-start">
              {t("importRows", { count: importable })}
            </Button>
          </>
        ) : null}
      </section>

      <BulkImages />
    </div>
  );
}

function ImagePlan({ images, files }: { images: NonNullable<RowPlan["images"]>; files: Map<string, File> }) {
  const t = useTranslations("import");
  if (images.skip) return <span className="text-muted-foreground">{t("skipped", { reason: images.skip })}</span>;
  const missing = images.files.filter((f) => !files.has(f.toLowerCase()));
  return (
    <span className="grid gap-0.5">
      <span>
        {images.urls.length ? t("urls", { count: images.urls.length }) : ""}
        {images.urls.length && images.files.length ? ", " : ""}
        {images.files.length ? t("files", { count: images.files.length }) : ""}
      </span>
      {images.invalid.length ? <span className="text-destructive">{t("notHttps", { urls: images.invalid.join(", ") })}</span> : null}
      {missing.length ? <span className="text-destructive">{t("notUploaded", { files: missing.join(", ") })}</span> : null}
    </span>
  );
}

type Match = { file: File; sku: string; productId: string; order: number };

/** Files named <SKU>_<n>.<ext> (or just <SKU>.<ext>) go to that product, in n order. */
function BulkImages() {
  const router = useRouter();
  const t = useTranslations("import");
  const [matched, setMatched] = useState<Match[]>([]);
  const [unmatched, setUnmatched] = useState<File[]>([]);
  const [progress, setProgress] = useState<string | null>(null);

  async function pick(files: File[]) {
    const skus = new Map((await productSkus()).map((p) => [p.sku.toLowerCase(), p.id]));
    const m: Match[] = [];
    const u: File[] = [];
    for (const file of files.filter((f) => f.type.startsWith("image/"))) {
      const base = file.name.replace(/\.[^.]+$/, "");
      const [, sku, n] = base.match(/^(.*?)(?:_(\d+))?$/) ?? [];
      const id = skus.get(sku.toLowerCase()) ?? skus.get(base.toLowerCase());
      if (id) m.push({ file, sku, productId: id, order: Number(n ?? 0) });
      else u.push(file);
    }
    setMatched(m.sort((a, b) => a.sku.localeCompare(b.sku) || a.order - b.order));
    setUnmatched(u);
  }

  async function upload() {
    let ok = 0;
    const opaque: string[] = [];
    for (const [i, m] of matched.entries()) {
      setProgress(t("uploading", { n: i + 1, total: matched.length }));
      try {
        const { file, transparent } = await compressImage(m.file);
        const form = new FormData();
        form.set("file", file);
        if ((await uploadImage(m.productId, form)).ok) {
          ok++;
          if (!transparent) opaque.push(m.file.name);
        }
      } catch {
        toast.error(t("notProcessed", { file: m.file.name }));
      }
    }
    setProgress(null);
    setMatched([]);
    toast.success(t("uploaded", { count: ok }));
    if (opaque.length) toast.warning(t("opaque", { count: opaque.length, files: `${opaque.slice(0, 5).join(", ")}${opaque.length > 5 ? "…" : ""}` }), { duration: 8000 });
    router.refresh();
  }

  const bySku = Object.entries(Object.groupBy(matched, (m) => m.sku));

  return (
    <section className="grid gap-4 rounded-lg border p-4" aria-labelledby="step2">
      <h2 id="step2" className="font-semibold">
        {t("step2")}
      </h2>
      <p className="text-sm text-muted-foreground">{t.rich("bulkLead", { code })}</p>
      <DropZone label={t("chooseBulk")} accept="image/*" multiple onFiles={(f) => void pick(f)}>
        <ImageUp className="size-6" aria-hidden="true" />
        <p>{t("dropImages")}</p>
      </DropZone>
      {bySku.length ? (
        <div className="grid gap-2 text-sm">
          <p className="font-medium">{t("matched", { count: matched.length, products: bySku.length })}</p>
          <ul className="grid gap-1">
            {bySku.map(([sku, ms]) => (
              <li key={sku}>
                <span className="font-mono text-xs">{sku}</span>: {ms!.map((m) => m.file.name).join(", ")}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      {unmatched.length ? (
        <div role="alert" className="grid gap-1 rounded-lg bg-destructive/10 p-3 text-sm">
          <p className="font-medium text-destructive">{t("unmatched", { count: unmatched.length })}</p>
          <p className="text-xs">{unmatched.map((f) => f.name).join(", ")}</p>
        </div>
      ) : null}
      {progress ? <p role="status" className="text-sm">{progress}</p> : null}
      <Button type="button" className="justify-self-start" disabled={!matched.length || !!progress} onClick={upload}>
        {t("upload", { count: matched.length })}
      </Button>
    </section>
  );
}
