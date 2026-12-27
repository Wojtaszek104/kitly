"use client";

import { useActionState } from "react";
import { keepForm } from "@/lib/keep-form";
import { inputCls, labelCls, violetBtn } from "@/lib/ui";
import { setPublished, type PublishState } from "./actions";

export function PublishForm({ isPublic, contactEmail }: { isPublic: boolean; contactEmail: string }) {
  const [state, formAction, pending] = useActionState<PublishState, FormData>(setPublished, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-3">
      <input type="hidden" name="publish" value={isPublic ? "0" : "1"} />
      {!isPublic && (
        <label className={labelCls}>
          E-mail dla marek, widoczny publicznie
          <input name="contactEmail" type="email" required defaultValue={contactEmail} className={inputCls} />
        </label>
      )}
      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className={isPublic ? "h-11 self-start text-sm font-semibold text-dim hover:underline disabled:opacity-60" : violetBtn}
      >
        {pending ? "Zapisuję…" : isPublic ? "Ukryj profil" : "Opublikuj profil"}
      </button>
    </form>
  );
}
