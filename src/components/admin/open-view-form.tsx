"use client";

import { useActionState, useState } from "react";
import { openAccountView, type OpenViewState } from "@/app/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, Select } from "@/components/ui/field";
import { VIEW_REASONS } from "@/lib/admin";
import { keepForm } from "@/lib/keep-form";

export function OpenViewForm({ clientId, start }: { clientId: string; start: "statystyki" | "wspolprace" }) {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState<OpenViewState, FormData>(openAccountView, {});

  if (!open) {
    return (
      <Button size="sm" onClick={() => setOpen(true)}>
        Zobacz panel klienta
      </Button>
    );
  }
  return (
    <form onSubmit={keepForm(formAction)} className="part-in flex flex-col gap-3 rounded-2xl bg-mist p-4">
      <input type="hidden" name="id" value={clientId} />
      <input type="hidden" name="start" value={start} />
      <Field label="Powód wejścia">
        <Select name="reason" defaultValue="request" autoFocus>
          {VIEW_REASONS.map((r) => (
            <option key={r.id} value={r.id}>
              {r.label}
            </option>
          ))}
        </Select>
      </Field>
      <Field label="Notatka (opcjonalnie)">
        <Input name="note" maxLength={300} placeholder="np. numer zgłoszenia" />
      </Field>
      <p className="text-sm text-ink-soft">
        Zobaczysz panel tak jak klient, ale bez zmieniania czegokolwiek i bez treści wiadomości. Podgląd trwa 30 minut i
        zostaje w dzienniku.
      </p>
      <Alert>{state.error}</Alert>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Otwieram…" : "Rozpocznij podgląd"}
        </Button>
        <Button size="sm" variant="quiet" onClick={() => setOpen(false)}>
          Anuluj
        </Button>
      </div>
    </form>
  );
}
