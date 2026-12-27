"use client";

import { useActionState } from "react";
import { inputCls, labelCls } from "@/lib/ui";
import { setPublished, type PublishState } from "./actions";

export function PublishForm({ isPublic, contactEmail }: { isPublic: boolean; contactEmail: string }) {
  const [state, formAction, pending] = useActionState<PublishState, FormData>(setPublished, {});

  return (
    <form action={formAction} className="flex flex-col gap-3">
      <input type="hidden" name="publish" value={isPublic ? "0" : "1"} />
      {!isPublic && (
        <label className={labelCls}>
          E-mail dla marek (będzie widoczny publicznie)
          <input name="contactEmail" type="email" required defaultValue={contactEmail} className={inputCls} />
        </label>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={
          isPublic
            ? "h-11 self-start text-sm font-semibold text-[#5E5E6B] underline disabled:opacity-60"
            : "h-12 rounded-xl bg-[#4F46E5] font-semibold text-white disabled:opacity-60"
        }
      >
        {pending ? "Zapisuję…" : isPublic ? "Ukryj profil" : "Opublikuj profil"}
      </button>
    </form>
  );
}
