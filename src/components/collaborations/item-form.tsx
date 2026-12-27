"use client";

import { useActionState } from "react";
import { saveItem, type FormState } from "@/app/app/(panel)/wspolprace/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { itemLabel, type CollaborationItem } from "@/lib/collaborations";
import { keepForm } from "@/lib/keep-form";

export function ItemForm({ item }: { item: CollaborationItem }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveItem, {});
  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-3" aria-label={itemLabel(item.kind)}>
      <input type="hidden" name="id" value={item.id} />
      <p className="font-bold">{itemLabel(item.kind)}</p>
      <div className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_9rem_auto]">
        <Field label="Link do publikacji">
          <Input name="url" type="url" defaultValue={item.url ?? ""} placeholder="https://" />
        </Field>
        <Field label="Wyświetlenia">
          <Input name="views" inputMode="numeric" defaultValue={item.views ?? ""} placeholder="6200" />
        </Field>
        <Button type="submit" variant="plain" disabled={pending}>
          {pending ? "Zapisuję…" : "Zapisz"}
        </Button>
      </div>
      <Alert>{state.error}</Alert>
      <Alert tone="success">{state.saved && !pending && "Zapisane. Firma widzi już ten wynik."}</Alert>
    </form>
  );
}
