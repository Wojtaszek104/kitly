"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { savePortfolio, type FormState } from "./actions";

export type PortfolioItem = { id: string; kind: "image" | "link"; url: string; brandName: string };

const MAX_MB = 5;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

type Props = { userId: string; limit: number; initial: PortfolioItem[] };

export function PortfolioForm({ userId, limit, initial }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePortfolio, {});
  const [items, setItems] = useState<PortfolioItem[]>(initial);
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
    <form action={formAction} className="flex flex-col gap-4">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <div className="flex items-baseline justify-between gap-4">
        <p className="text-sm text-[#5E5E6B]">
          Najlepsze rolki i zdjęcia. Nie masz jeszcze współprac? Pokaż zwykłe treści albo pomiń ten krok.
        </p>
        <span className="shrink-0 text-sm font-semibold text-[#5E5E6B]">
          {items.length}/{limit}
        </span>
      </div>

      {items.map((item, i) => (
        <fieldset key={item.id} className={cardCls}>
          <legend className="sr-only">Element {i + 1}</legend>
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold">{item.kind === "image" ? "Zdjęcie" : "Link do rolki"}</span>
            <button
              type="button"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              aria-label={`Usuń element ${i + 1}`}
              className="-mr-3 h-11 px-3 text-sm font-semibold text-red-700"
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
        <p className="text-sm text-[#5E5E6B]">Limit {limit} elementów wykorzystany. Usuń coś, żeby dodać nowe.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <label className="flex h-12 cursor-pointer items-center justify-center rounded-2xl border border-dashed border-[#8E8E9C] font-semibold text-[#33333D] focus-within:border-[#4F46E5]">
            {uploading ? "Wgrywam…" : "+ Zdjęcie"}
            <input type="file" accept={IMAGE_TYPES.join(",")} className="sr-only" onChange={onFile} disabled={uploading} />
          </label>
          <button
            type="button"
            onClick={() =>
              setItems((prev) => [...prev, { id: crypto.randomUUID(), kind: "link", url: "", brandName: "" }])
            }
            className="h-12 rounded-2xl border border-dashed border-[#8E8E9C] font-semibold text-[#33333D]"
          >
            + Link do rolki
          </button>
        </div>
      )}
      {uploadError && (
        <p role="alert" className="text-sm text-red-700">
          {uploadError}
        </p>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app/edytor?krok=3" className={secondaryBtnCls}>
          Wstecz
        </Link>
        <button type="submit" disabled={pending || uploading} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Zapisz"}
        </button>
      </div>
    </form>
  );
}
