"use client";

import { useActionState, useEffect, useState } from "react";
import { PRICE_TYPES, type PriceType } from "@/lib/format";
import { keepForm } from "@/lib/keep-form";
import { draftPrice } from "@/lib/kit-data";
import { MAX_OFFERS } from "@/lib/options";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Select } from "@/components/ui/field";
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
    [items, report],
  );

  const add = (title = "") =>
    setItems((prev) => [...prev, { id: crypto.randomUUID(), title, description: "", priceType: "from", price: "" }]);
  const update = (id: string, patch: Partial<OfferItem>) =>
    setItems((prev) => prev.map((o) => (o.id === id ? { ...o, ...patch } : o)));
  const remove = (id: string) => setItems((prev) => prev.filter((o) => o.id !== id));

  const unused = SUGGESTIONS.filter((s) => !items.some((o) => o.title === s));

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="items" value={JSON.stringify(items)} />

      {items.map((o, i) => (
        <Card as="fieldset" key={o.id} className="part-in">
          <legend className="sr-only">Pakiet {i + 1}</legend>
          <div className="flex items-center justify-between">
            <span className="font-display text-xl font-extrabold">Pakiet {i + 1}</span>
            <Button
              variant="danger"
              size="sm"
              className="-mr-3"
              onClick={() => remove(o.id)}
              aria-label={`Usuń pakiet ${i + 1}`}
            >
              Usuń
            </Button>
          </div>
          <Field label="Nazwa">
            {" "}
            <Input
              value={o.title}
              maxLength={80}
              onChange={(e) => update(o.id, { title: e.target.value })}
              placeholder="np. 1 rolka na Instagramie"
            />
          </Field>
          <Field label="Co zawiera">
            {" "}
            <Input
              value={o.description}
              maxLength={200}
              onChange={(e) => update(o.id, { description: e.target.value })}
              placeholder="np. link w bio na 7 dni"
            />
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rodzaj ceny">
              {" "}
              <Select value={o.priceType} onChange={(e) => update(o.id, { priceType: e.target.value as PriceType })}>
                {PRICE_TYPES.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </Select>
            </Field>
            {o.priceType !== "barter" && (
              <Field label="Kwota (zł)">
                {" "}
                <Input
                  value={o.price}
                  inputMode="numeric"
                  onChange={(e) => update(o.id, { price: e.target.value })}
                  placeholder="350"
                />
              </Field>
            )}
          </div>
        </Card>
      ))}

      {items.length < MAX_OFFERS && (
        <div className="flex flex-col gap-3">
          <Button variant="dashed" onClick={() => add()}>
            Dodaj pakiet
          </Button>
          {unused.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {unused.map((s) => (
                <Chip key={s} onClick={() => add(s)}>
                  + {s}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}

      <Alert>{state.error}</Alert>

      <div className="flex gap-3">
        <ButtonLink
          href="/app/edytor?krok=2"
          onNavigate={guard}
          transitionTypes={["nav-back"]}
          variant="plain"
          className="flex-1"
        >
          Wstecz
        </ButtonLink>
        <Button type="submit" disabled={pending} className="flex-[2]">
          {pending ? "Zapisuję…" : "Dalej: portfolio"}
        </Button>
      </div>
    </form>
  );
}
