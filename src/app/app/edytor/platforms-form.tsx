"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { keepForm } from "@/lib/keep-form";
import { accountsFromForm } from "@/lib/kit-data";
import { AGE_RANGES, PLATFORMS, type PlatformId } from "@/lib/options";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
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
          <Card as="fieldset" key={p.id} className="part-in">
            <legend className="sr-only">{p.label}</legend>
            <div className="flex items-center justify-between">
              <span className="font-display text-xl font-extrabold">{p.label}</span>
              {open.length > 1 && (
                <Button
                  variant="danger"
                  size="sm"
                  className="-mr-3"
                  onClick={() => setOpen((o) => o.filter((x) => x !== p.id))}
                  aria-label={`Usuń platformę ${p.label}`}
                >
                  Usuń
                </Button>
              )}
            </div>

            <Field label="Nazwa konta">
              {" "}
              <Input
                name={n("username")}
                autoCapitalize="none"
                spellCheck={false}
                defaultValue={v?.username}
                placeholder="@twoja.nazwa"
              />
            </Field>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              <Field label="Obserwujący">
                {" "}
                <Input name={n("followers")} inputMode="numeric" defaultValue={v?.followers} placeholder="8 400" />
              </Field>
              <Field label="Śr. wyświetlenia">
                {" "}
                <Input name={n("avgViews")} inputMode="numeric" defaultValue={v?.avgViews} placeholder="6 200" />
              </Field>
              <Field label="Reakcje, ER (%)">
                {" "}
                <Input
                  name={n("engagementRate")}
                  inputMode="decimal"
                  defaultValue={v?.engagementRate}
                  placeholder="4,8"
                />
              </Field>
              <Field label="Kobiety (%)">
                {" "}
                <Input name={n("femalePct")} inputMode="numeric" defaultValue={v?.femalePct} placeholder="72" />
              </Field>
              <Field label="Główny wiek">
                {" "}
                <Select name={n("audienceAge")} defaultValue={v?.audienceAge ?? ""}>
                  <option value="">Nie wiem</option>
                  {AGE_RANGES.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </Select>
              </Field>
              <Field label="Top miasto">
                {" "}
                <Input name={n("topCity")} defaultValue={v?.topCity} placeholder="Rzeszów" />
              </Field>
            </div>

            <Field label="Statystyki z dnia" className="sm:max-w-56">
              {" "}
              <Input type="date" name={n("statsAsOf")} max={today} defaultValue={v?.statsAsOf || today} />
            </Field>
          </Card>
        );
      })}

      {closed.length > 0 && (
        <div className="flex flex-wrap gap-3">
          {closed.map((p) => (
            <Button key={p.id} variant="dashed" className="flex-1" onClick={() => setOpen((o) => [...o, p.id])}>
              Dodaj {p.label}
            </Button>
          ))}
        </div>
      )}

      <Alert>{state.error}</Alert>

      <div className="flex gap-3 pt-2">
        <ButtonLink
          href="/app/edytor?krok=1"
          onNavigate={guard}
          transitionTypes={["nav-back"]}
          variant="plain"
          className="flex-1"
        >
          Wstecz
        </ButtonLink>
        <Button type="submit" disabled={pending} className="flex-[2]">
          {pending ? "Zapisuję…" : "Dalej: oferta"}
        </Button>
      </div>
    </form>
  );
}
