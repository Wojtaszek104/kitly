"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

const MAX_MB = 5;
const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

export const IMAGE_ACCEPT = Object.keys(EXTENSIONS).join(",");

/** Wgrywa zdjęcie do folderu użytkownika. Limity muszą się zgadzać z bucketem „media” (migracja 0003). */
export function useImageUpload(userId: string, prefix: string, onDone: (url: string) => void) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  async function onChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError("");
    const ext = EXTENSIONS[file.type];
    if (!ext) return setError("Wybierz zdjęcie JPG, PNG, WebP, GIF lub AVIF.");
    if (file.size > MAX_MB * 1024 * 1024) return setError(`Zdjęcie może mieć maks. ${MAX_MB} MB.`);

    setUploading(true);
    const bucket = createClient().storage.from("media");
    const path = `${userId}/${prefix}-${crypto.randomUUID()}.${ext}`;
    const { error } = await bucket.upload(path, file);
    setUploading(false);
    if (error) return setError("Nie udało się wgrać zdjęcia. Spróbuj ponownie.");
    onDone(bucket.getPublicUrl(path).data.publicUrl);
  }

  return { uploading, error, onChange };
}
