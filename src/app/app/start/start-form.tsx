"use client";

import { useActionState } from "react";
import { keepForm } from "@/lib/keep-form";
import { inputCls, violetBtn } from "@/lib/ui";
import { createProfile, type StartState } from "./actions";

export function StartForm({ nick }: { nick: string }) {
  const [state, formAction, pending] = useActionState<StartState, FormData>(createProfile, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="displayName" className="text-sm font-semibold">
          Imię lub nazwa twórcy
        </label>
        <input
          id="displayName"
          name="displayName"
          required
          defaultValue={state.displayName}
          className={inputCls}
          placeholder="np. Ola Nowak"
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="handle" className="text-sm font-semibold">
          Twój link
        </label>
        <div className="flex h-12 items-center rounded-xl border border-line bg-white px-4 focus-within:border-violet focus-within:shadow-[0_0_0_4px_var(--color-lilac)]">
          <span className="text-base text-dim">kitly.pl/@</span>
          <input
            id="handle"
            name="handle"
            required
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            defaultValue={state.handle ?? nick}
            className="h-full min-w-0 flex-1 text-base outline-none"
            placeholder="ola.gotuje"
          />
        </div>
        <p className="text-xs text-dim">Małe litery, cyfry, kropka i podkreślnik. Najlepiej jak na Instagramie.</p>
      </div>

      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className={violetBtn}
      >
        {pending ? "Zapisuję…" : "Zajmij link"}
      </button>
    </form>
  );
}
