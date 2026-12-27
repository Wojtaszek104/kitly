"use client";

import Link from "next/link";
import { useActionState, useEffect, useState } from "react";
import { PRICE_TYPES, type PriceType } from "@/lib/format";
import { keepForm } from "@/lib/keep-form";
import { draftPrice } from "@/lib/kit-data";
import { MAX_OFFERS } from "@/lib/options";
import { addBtnCls, cardCls, inputCls, labelCls, primaryBtnCls, secondaryBtnCls } from "@/lib/ui";
import { saveOffers, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

export type OfferItem = { id: string; title: string; description: string; priceType: PriceType; price: string };

const SUGGESTIONS = ["1 rolka na Instagramie", "Rolka + 3 stories", "Wideo UGC do reklam"];

export function OffersForm({ initial }: { initial: OfferItem[] }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveOffers, {});
  const [items, setItems] = useState<OfferItem[]>(initial);
  const report = useDraft();
  const guard = useLeaveGuard();

  useEffect(
    () => report({ offers: items.map((o) => ({ id: o.id, title: o.title, price: draftPrice(o.priceType, o.price) })) }),
    [items, report]
  );

  const add = (title = "") =>
    setItems((prev) => [
      ...prev,
      { id: crypto.randomUUID(), title, description: "", priceType: "from", price: "" },
    ]);
  const update = (id: string, patch: Partial<OfferItem>) =>
    setItems((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const remove = (id: string) => setItems((prev) => prev.filter((o) => o.id !== id));

  const unused = SUGGESTIONS.filter((s) => !items.some((o) => o.title === s));

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      {items.map((o, i) => (
        <fieldset key={o.id} className={`${cardCls} part-in`}>
          <legend className="sr-only">Pakiet {i + 1}</legend>
          <div className="flex items-center justify-between">
            <span className="font-(family-name:--font-display) text-xl font-bold">Pakiet {i + 1}</span>
            <button
              type="button"
              onClick={() => remove(o.id)}
              aria-label={`Usuń pakiet ${i + 1}`}
              className="-mr-3 h-11 px-3 text-sm font-semibold text-red-700 hover:underline"
            >
              Usuń
            </button>
          </div>
          <label className={labelCls}>
            Nazwa
            <input
              value={o.title}
              maxLength={80}
              onChange={(e) => update(o.id, { title: e.target.value })}
              placeholder="np. 1 rolka na Instagramie"
              className={inputCls}
            />
          </label>
          <label className={labelCls}>
            Co zawiera
            <input
              value={o.description}
              maxLength={200}
              onChange={(e) => update(o.id, { description: e.target.value })}
              placeholder="np. link w bio na 7 dni"
              className={inputCls}
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className={labelCls}>
              Rodzaj ceny
              <select
                value={o.priceType}
                onChange={(e) => update(o.id, { priceType: e.target.value as PriceType })}
                className={inputCls}
              >
                {PRICE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
            {o.priceType !== "barter" && (
              <label className={labelCls}>
                Kwota (zł)
                <input
                  value={o.price}
                  inputMode="numeric"
                  onChange={(e) => update(o.id, { price: e.target.value })}
                  placeholder="350"
                  className={inputCls}
                />
              </label>
            )}
          </div>
        </fieldset>
      ))}

      {items.length < MAX_OFFERS && (
        <div className="flex flex-col gap-3">
          <button
            type="button"
            onClick={() => add()}
            className={addBtnCls}
          >
            Dodaj pakiet
          </button>
          {unused.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {unused.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => add(s)}
                  className="h-11 rounded-full border border-line bg-white px-4 text-sm font-medium text-ink-soft transition-colors duration-200 hover:border-violet hover:text-violet-deep"
                >
                  + {s}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {state.error && (
        <p role="alert" className="part-in rounded-xl bg-red-50 px-4 py-3 text-sm text-red-800">
          {state.error}
        </p>
      )}

      <div className="flex gap-3">
        <Link href="/app/edytor?krok=2" onNavigate={guard} transitionTypes={["nav-back"]} className={secondaryBtnCls}>
          Wstecz
        </Link>
        <button type="submit" disabled={pending} className={primaryBtnCls}>
          {pending ? "Zapisuję…" : "Dalej: portfolio"}
        </button>
      </div>
    </form>
  );
}
