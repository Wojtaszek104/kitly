"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { keepForm } from "@/lib/keep-form";
import { accountsFromForm } from "@/lib/kit-data";
import { AGE_RANGES, PLATFORMS, type PlatformId } from "@/lib/options";
import { addBtnCls, cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { savePlatforms, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

export type PlatformInitial = {
  username: string;
  followers: string;
  avgViews: string;
  engagementRate: string;
  femalePct: string;
  audienceAge: string;
  topCity: string;
  statsAsOf: string;
};

type Props = { initial: Partial<Record<PlatformId, PlatformInitial>>; today: string };

export function PlatformsForm({ initial, today }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePlatforms, {});
  const saved = PLATFORMS.map((p) => p.id).filter((id) => initial[id]);
  const [open, setOpen] = useState<PlatformId[]>(saved.length > 0 ? saved : ["instagram"]);
  const report = useDraft();
  const guard = useLeaveGuard();
  const form = useRef<HTMLFormElement>(null);

  // Podgląd odświeżamy też po dodaniu lub usunięciu platformy.
  useEffect(() => {
    if (form.current) report({ accounts: accountsFromForm(new FormData(form.current)) });
  }, [open, report]);

  const closed = PLATFORMS.filter((p) => !open.includes(p.id));

  return (
    <form
      ref={form}
      onSubmit={keepForm(formAction)}
      onInput={(e) => report({ accounts: accountsFromForm(new FormData(e.currentTarget)) })}
      className="flex flex-col gap-4"
    >
      {PLATFORMS.filter((p) => open.includes(p.id)).map((p) => {
        const v = initial[p.id];
        const n = (k: string) => `${p.id}.${k}`;
        return (
          <fieldset key={p.id} className={`${cardCls} part-in`}>
            <legend className="sr-only">{p.label}</legend>
            <div className="flex items-center justify-between">
              <span className="font-(family-name:--font-display) text-xl font-bold">{p.label}</span>
              {open.length > 1 && (
                <button
                  type="button"
                  onClick={() => setOpen((o) => o.filter((x) => x !== p.id))}
                  aria-label={`Usuń platformę ${p.label}`}
                  className="-mr-3 h-11 px-3 text-sm font-semibold text-red-700 hover:underline"
                >
                  Usuń
                </button>
              )}
            </div>

            <label className={labelCls}>
              Nazwa konta
              <input
                name={n("username")}
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={v?.username}
                placeholder="@twoja.nazwa"
                className={inputCls}
              />
            </label>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <label className={labelCls}>
                Obserwujący
                <input name={n("followers")} inputMode="numeric" defaultValue={v?.followers} placeholder="8 400" className={inputCls} />
              </label>
              <label className={labelCls}>
                Śr. wyświetlenia
                <input name={n("avgViews")} inputMode="numeric" defaultValue={v?.avgViews} placeholder="6 200" className={inputCls} />
              </label>
              <label className={labelCls}>
                Reakcje, ER (%)
                <input name={n("engagementRate")} inputMode="decimal" defaultValue={v?.engagementRate} placeholder="4,8" className={inputCls} />
              </label>
              <label className={labelCls}>
                Kobiety (%)
                <input name={n("femalePct")} inputMode="numeric" defaultValue={v?.femalePct} placeholder="72" className={inputCls} />
              </label>
              <label className={labelCls}>
                Główny wiek
                <select name={n("audienceAge")} defaultValue={v?.audienceAge ?? ""} className={inputCls}>
                  <option value="">Nie wiem</option>
                  {AGE_RANGES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
              <label className={labelCls}>
                Top miasto
                <input name={n("topCity")} defaultValue={v?.topCity} placeholder="Rzeszów" className={inputCls} />
              </label>
            </div>

            <label className={`${labelCls} sm:max-w-56`}>
              Statystyki z dnia
              <input type="date" name={n("statsAsOf")} max={today} defaultValue={v?.statsAsOf || today} className={inputCls} />
            </label>
          </fieldset>
        );
      })}

      {closed.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {closed.map((p) => (
            <button key={p.id} type="button" onClick={() => setOpen((o) => [...o, p.id])} className={`${addBtnCls} flex-1`}>
              Dodaj {p.label}
            </button>
          ))}
        </div>
      )}

      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <div className="flex gap-3 pt-2">
        <Link href="/app/edytor?krok=1" onNavigate={guard} transitionTypes={["nav-back"]} className={secondaryBtnCls}>
          Wstecz
        </Link>
        <button type="submit" disabled={pending} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Dalej: oferta"}
        </button>
      </div>
    </form>
  );
}
