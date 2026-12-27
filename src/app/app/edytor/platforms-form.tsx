"use client";

import Link from "next/link";
import { useActionState } from "react";
import { AGE_RANGES, PLATFORMS, type PlatformId } from "@/lib/options";
import { cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { savePlatforms, type FormState } from "./actions";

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

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <p className="text-sm text-[#5E5E6B]">
        Przepisz liczby ze statystyk konta. Uzupełnij tylko platformy, na których działasz — puste pominiemy.
      </p>

      {PLATFORMS.map((p) => {
        const v = initial[p.id];
        const n = (k: string) => `${p.id}.${k}`;
        return (
          <fieldset key={p.id} className={cardCls}>
            <legend className="sr-only">{p.label}</legend>
            <span className="text-base font-semibold">{p.label}</span>

            <label className={labelCls}>
              Nazwa konta
              <input name={n("username")} defaultValue={v?.username} placeholder="@twoja.nazwa" className={inputCls} />
            </label>

            <div className="grid grid-cols-2 gap-3">
              <label className={labelCls}>
                Obserwujący
                <input name={n("followers")} inputMode="numeric" defaultValue={v?.followers} placeholder="8 400" className={inputCls} />
              </label>
              <label className={labelCls}>
                Śr. wyświetlenia
                <input name={n("avgViews")} inputMode="numeric" defaultValue={v?.avgViews} placeholder="6 200" className={inputCls} />
              </label>
              <label className={labelCls}>
                ER (%)
                <input name={n("engagementRate")} inputMode="decimal" defaultValue={v?.engagementRate} placeholder="4,8" className={inputCls} />
              </label>
              <label className={labelCls}>
                Kobiety (%)
                <input name={n("femalePct")} inputMode="numeric" defaultValue={v?.femalePct} placeholder="72" className={inputCls} />
              </label>
              <label className={labelCls}>
                Główny wiek
                <select name={n("audienceAge")} defaultValue={v?.audienceAge ?? ""} className={inputCls}>
                  <option value="">—</option>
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

            <label className={labelCls}>
              Statystyki z dnia
              <input type="date" name={n("statsAsOf")} max={today} defaultValue={v?.statsAsOf || today} className={inputCls} />
            </label>
          </fieldset>
        );
      })}

      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app/edytor?krok=1" className={secondaryBtnCls}>
          Wstecz
        </Link>
        <button type="submit" disabled={pending} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Dalej: oferta"}
        </button>
      </div>
    </form>
  );
}
