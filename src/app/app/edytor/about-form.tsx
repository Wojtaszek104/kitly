"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { initialsOf } from "@/lib/format";
import { keepForm } from "@/lib/keep-form";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, MAX_CATEGORIES, REGIONS } from "@/lib/options";
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { saveAbout, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

type Props = {
  userId: string;
  initial: {
    displayName: string;
    bio: string;
    city: string;
    region: string;
    categories: string[];
    avatarUrl: string;
  };
};

const MAX_AVATAR_MB = 5;

export function AboutForm({ userId, initial }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveAbout, {});
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl);
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");
  const [categories, setCategories] = useState<string[]>(initial.categories);
  const report = useDraft();
  const guard = useLeaveGuard();

  useEffect(() => report({ categories, avatarUrl }), [categories, avatarUrl, report]);

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    if (!/^image\/(jpeg|png|webp|gif|avif)$/.test(file.type)) {
      return setUploadError("Wybierz zdjęcie JPG, PNG, WebP, GIF lub AVIF.");
    }
    if (file.size > MAX_AVATAR_MB * 1024 * 1024) return setUploadError(`Maks. ${MAX_AVATAR_MB} MB.`);

    setUploading(true);
    const ext = file.name.split(".").pop()?.toLowerCase() || "jpg";
    const path = `${userId}/avatar-${Date.now()}.${ext}`;
    const supabase = createClient();
    const { error } = await supabase.storage.from("media").upload(path, file, { upsert: false });
    setUploading(false);
    if (error) return setUploadError("Nie udało się wgrać zdjęcia. Spróbuj ponownie.");
    setAvatarUrl(supabase.storage.from("media").getPublicUrl(path).data.publicUrl);
  }

  function toggleCategory(c: string) {
    setCategories((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : prev.length >= MAX_CATEGORIES ? prev : [...prev, c]
    );
  }

  return (
    <form
      onSubmit={keepForm(formAction)}
      onInput={(e) => {
        const fd = new FormData(e.currentTarget);
        report({
          name: String(fd.get("displayName") ?? ""),
          bio: String(fd.get("bio") ?? ""),
          place: String(fd.get("city") ?? ""),
        });
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="avatarUrl" value={avatarUrl} />
      {categories.map((c) => (
        <input key={c} type="hidden" name="categories" value={c} />
      ))}

      <div className={cardCls}>
        <div className="flex items-center gap-4">
          {avatarUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={avatarUrl} alt="" className="h-20 w-20 rounded-full object-cover" />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-violet text-2xl font-bold text-white">
              {initialsOf(initial.displayName)}
            </div>
          )}
          <label className="flex h-11 cursor-pointer items-center rounded-xl border border-line px-4 text-sm font-semibold transition-colors hover:border-violet has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet">
            {uploading ? "Wgrywam…" : avatarUrl ? "Zmień zdjęcie" : "Dodaj zdjęcie"}
            <input type="file" accept="image/jpeg,image/png,image/webp,image/gif,image/avif" className="sr-only" onChange={onAvatarChange} disabled={uploading} />
          </label>
        </div>
        {uploadError && <p className="text-sm text-red-700">{uploadError}</p>}

        <label className={labelCls}>
          Imię lub nazwa twórcy
          <input name="displayName" required defaultValue={initial.displayName} className={inputCls} />
        </label>

        <label className={labelCls}>
          Bio
          <textarea
            name="bio"
            maxLength={300}
            rows={3}
            defaultValue={initial.bio}
            placeholder="O czym tworzysz i dla kogo? 1–2 zdania."
            className={`${inputCls} h-auto py-3`}
          />
        </label>

        <div className="grid grid-cols-2 gap-3">
          <label className={labelCls}>
            Miasto
            <input name="city" defaultValue={initial.city} placeholder="np. Rzeszów" className={inputCls} />
          </label>
          <label className={labelCls}>
            Województwo
            <select name="region" defaultValue={initial.region} className={inputCls}>
              <option value="">Wybierz</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      <fieldset className={cardCls}>
        <legend className="sr-only">Kategorie</legend>
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-semibold text-ink-soft">Kategorie</span>
          <span className="text-xs text-dim">
            {categories.length}/{MAX_CATEGORIES}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = categories.includes(c);
            return (
              <button
                key={c}
                type="button"
                aria-pressed={on}
                disabled={!on && categories.length >= MAX_CATEGORIES}
                onClick={() => toggleCategory(c)}
                className={
                  on
                    ? "h-11 rounded-full border border-violet bg-violet px-4 text-sm font-semibold text-white transition-colors duration-200"
                    : "h-11 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink-soft transition-colors duration-200 hover:border-violet disabled:opacity-45"
                }
              >
                {c}
              </button>
            );
          })}
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app" onNavigate={guard} className={secondaryBtnCls}>
          Anuluj
        </Link>
        <button type="submit" disabled={pending || uploading} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Dalej: platformy"}
        </button>
      </div>
    </form>
  );
}
