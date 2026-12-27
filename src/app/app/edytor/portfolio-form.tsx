"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { keepForm } from "@/lib/keep-form";
import { createClient } from "@/lib/supabase/client";
import { addBtnCls, cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { savePortfolio, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

export type PortfolioItem = { id: string; kind: "image" | "link"; url: string; brandName: string };

const MAX_MB = 5;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

type Props = { userId: string; limit: number; initial: PortfolioItem[] };

export function PortfolioForm({ userId, limit, initial }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePortfolio, {});
  const [items, setItems] = useState<PortfolioItem[]>(initial);
  const report = useDraft();
  const guard = useLeaveGuard();

  useEffect(
    () =>
      report({ portfolio: items.map((i) => ({ id: i.id, image: i.kind === "image" ? i.url : null, title: i.brandName })) }),
    [items, report]
  );
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const full = items.length >= limit;

  const update = (id: string, patch: Partial<PortfolioItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setUploadError("");
    if (!IMAGE_TYPES.includes(file.type)) return setUploadError("Wybierz zdjęcie JPG, PNG, WebP, GIF lub AVIF.");
    if (file.size > MAX_MB * 1024 * 1024) return setUploadError(`Zdjęcie może mieć maks. ${MAX_MB} MB.`);

    setUploading(true);
    const id = crypto.randomUUID();
    const path = `${userId}/portfolio-${id}.${file.type.split("/")[1]}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("media").upload(path, file);
    setUploading(false);
    if (error) return setUploadError("Nie udało się wgrać zdjęcia. Spróbuj ponownie.");
    const url = supabase.storage.from("media").getPublicUrl(path).data.publicUrl;
    setItems((prev) => [...prev, { id, kind: "image", url, brandName: "" }]);
  }

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <p className="text-sm font-semibold text-dim">
        Dodane: {items.length} z {limit}
      </p>

      {items.map((item, i) => (
        <fieldset key={item.id} className={`${cardCls} part-in`}>
          <legend className="sr-only">Element {i + 1}</legend>
          <div className="flex items-center justify-between">
            <span className="font-(family-name:--font-display) text-xl font-bold">{item.kind === "image" ? "Zdjęcie" : "Link do rolki"}</span>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              aria-label={`Usuń element ${i + 1}`}
              className="-mr-3 h-11 px-3 text-sm font-semibold text-red-700 hover:underline"
            >
              Usuń
            </button>
          </div>
          {item.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.url} alt="" className="h-40 w-full rounded-xl object-cover" />
          ) : (
            <label className={labelCls}>
              Adres
              <input
                type="url"
                value={item.url}
                onChange={(e) => update(item.id, { url: e.target.value })}
                placeholder="https://www.instagram.com/reel/…"
                className={inputCls}
              />
            </label>
          )}
          <label className={labelCls}>
            Marka lub tytuł
            <input
              value={item.brandName}
              maxLength={60}
              onChange={(e) => update(item.id, { brandName: e.target.value })}
              placeholder="np. Piekarnia pod Lipą"
              className={inputCls}
            />
          </label>
        </fieldset>
      ))}

      {full ? (
        <p className="text-sm text-dim">Limit {limit} elementów wykorzystany. Usuń coś, żeby dodać nowe.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className={`${addBtnCls} cursor-pointer has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet`}>
            {uploading ? "Wgrywam…" : "Dodaj zdjęcie"}
            <input type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" onChange={onFile} disabled={uploading} />
          </label>
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [...prev, { id: crypto.randomUUID(), kind: "link", url: "", brandName: "" }])
            }
            className={addBtnCls}
          >
            Dodaj link
          </button>
        </div>
      )}
      {uploadError && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {uploadError}
        </p>
      )}
      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app/edytor?krok=3" onNavigate={guard} transitionTypes={["nav-back"]} className={secondaryBtnCls}>
          Wstecz
        </Link>
        <button type="submit" disabled={pending || uploading} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Zapisz"}
        </button>
      </div>
    </form>
  );
}
