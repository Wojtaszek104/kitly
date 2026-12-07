"use client";

import { useActionState } from "react";
import { createProfile, type StartState } from "./actions";

export function StartForm() {
  const [state, formAction, pending] = useActionState<StartState, FormData>(createProfile, {});

  return (
    <form action={formAction} className="flex flex-col gap-4 rounded-2xl bg-white p-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="displayName" className="text-sm font-semibold">
          Imię lub nazwa twórcy
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          defaultValue={state.displayName}
          className="h-12 rounded-xl border border-[#DCDCE3] px-4 text-base outline-none focus:border-[#4F46E5]"
          placeholder="np. Ola Nowak"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="handle" className="text-sm font-semibold">
          Twój link
        </label>
        <div className="flex h-12 items-center rounded-xl border border-[#DCDCE3] px-4 focus-within:border-[#4F46E5]">
          <span className="text-base text-[#5E5E6B]">kitly.pl/@</span>
          <input
            id="handle"
            name="handle"
            required
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            defaultValue={state.handle}
            className="h-full min-w-0 flex-1 text-base outline-none"
            placeholder="ola.gotuje"
          />
        </div>
        <p className="text-xs text-[#5E5E6B]">Małe litery, cyfry, kropka i podkreślnik. Najlepiej jak na Instagramie.</p>
      </div>

      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="h-12 rounded-xl bg-[#4F46E5] font-semibold text-white disabled:opacity-60"
      >
        {pending ? "Zapisuję…" : "Dalej"}
      </button>
    </form>
  );
}
