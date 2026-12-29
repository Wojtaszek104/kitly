"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { handleSchema, isReserved } from "@/lib/handle";

export function ClaimForm() {
  const router = useRouter();
  const [error, setError] = useState("");

  function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const raw = String(new FormData(e.currentTarget).get("nick") ?? "").replace(/^@/, "");
    const parsed = handleSchema.safeParse(raw);
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Sprawdź nick.");
    if (isReserved(parsed.data)) return setError("Ten nick jest zarezerwowany. Wybierz inny.");
    router.push(`/rejestracja?nick=${encodeURIComponent(parsed.data)}`);
  }

  return (
    <form onSubmit={submit} noValidate className="flex w-full max-w-xl flex-col gap-3">
      <div className="flex flex-col gap-2 rounded-2xl bg-surface p-2 sm:flex-row">
        <label className="flex h-12 min-w-0 flex-1 items-center rounded-xl px-3 text-lg focus-within:shadow-[0_0_0_3px_var(--color-violet)]">
          <span className="sr-only">Twój nick</span>
          <span aria-hidden="true" className="text-dim">
            briefkit.pl/@
          </span>
          <input
            name="nick"
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="twoj.nick"
            onChange={() => setError("")}
            className="h-full min-w-0 flex-1 font-semibold outline-none placeholder:font-normal placeholder:text-edge"
          />
        </label>
        <button
          type="submit"
          className="h-12 rounded-xl bg-ink px-6 font-semibold text-surface transition-[background-color,transform] duration-200 hover:bg-violet-deep hover:text-white active:scale-[0.98]"
        >
          Załóż konto
        </button>
      </div>
      {error && (
        <p role="alert" className="text-sm font-semibold">
          {error}
        </p>
      )}
    </form>
  );
}
