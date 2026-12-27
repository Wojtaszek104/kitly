"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { CATEGORIES, MAX_CATEGORIES, REGIONS } from "@/lib/options";
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { saveAbout, type FormState } from "./actions";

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

  async function onAvatarChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError("");
    if (!file.type.startsWith("image/")) return setUploadError("Wybierz plik graficzny.");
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

  const initials = initial.displayName
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <form action={formAction} className="flex flex-col gap-4">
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
            <div className="flex h-20 w-20 items-center justify-center rounded-full bg-[#4F46E5] text-2xl font-bold text-white">
              {initials}
            </div>
          )}
          <label className="flex h-11 cursor-pointer items-center rounded-xl border border-[#DCDCE3] px-4 text-sm font-semibold">
            {uploading ? "Wgrywam…" : avatarUrl ? "Zmień zdjęcie" : "Dodaj zdjęcie"}
            <input type="file" accept="image/*" className="sr-only" onChange={onAvatarChange} disabled={uploading} />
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
            className="w-full rounded-xl border border-[#DCDCE3] px-4 py-3 text-base font-normal outline-none focus:border-[#4F46E5]"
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
              <option value="">—</option>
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
          <span className="text-sm font-semibold text-[#33333D]">Kategorie</span>
          <span className="text-xs text-[#5E5E6B]">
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
                onClick={() => toggleCategory(c)}
                className={
                  on
                    ? "h-10 rounded-full border border-[#4F46E5] bg-[#E8E7FC] px-4 text-sm font-semibold text-[#3730A3]"
                    : "h-10 rounded-full border border-[#DCDCE3] bg-white px-4 text-sm text-[#33333D]"
                }
              >
                {c}
              </button>
            );
          })}
        </div>
      </fieldset>

      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app" className={secondaryBtnCls}>
          Anuluj
        </Link>
        <button type="submit" disabled={pending || uploading} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Dalej: platformy"}
        </button>
      </div>
    </form>
  );
}
