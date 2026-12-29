"use client";

import { useActionState } from "react";
import { createCollaboration, type FormState } from "@/app/app/(panel)/wspolprace/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, PrefixInput } from "@/components/ui/field";
import { CardTitle } from "@/components/ui/heading";
import { ITEM_KINDS } from "@/lib/collaborations";
import { keepForm } from "@/lib/keep-form";

export function NewCollaborationForm({ agency }: { agency: boolean }) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(createCollaboration, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-5">
      <Card as="div">
        <Field label="Twórca" hint="Nick z linku do profilu. Profil musi być opublikowany.">
          <PrefixInput
            prefix="briefkit.pl/@"
            name="handle"
            required
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            placeholder="ola.gotuje"
          />
        </Field>
        <Field label="Nazwa współpracy">
          <Input name="title" required minLength={3} maxLength={100} placeholder="np. Otwarcie ogródka, maj" />
        </Field>
        {agency && (
          <Field label="Klient (opcjonalnie)" hint="Po kliencie pogrupujesz wyniki. Twórca też zobaczy tę nazwę.">
            <Input name="client" maxLength={80} placeholder="np. Kawiarnia pod Zegarem" />
          </Field>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cena łącznie, w złotych" hint="Puste pole: do ustalenia. Zero: barter.">
            <Input name="price" inputMode="numeric" placeholder="850" />
          </Field>
          <Field label="Termin (opcjonalnie)">
            <Input name="due" type="date" />
          </Field>
        </div>
      </Card>
      <Card as="fieldset">
        <CardTitle>Co zamawiasz</CardTitle>
        <div>
          {ITEM_KINDS.map((k) => (
            <label
              key={k.id}
              className="flex items-center justify-between gap-4 border-b border-line py-2 font-bold last:border-0"
            >
              {k.plural}
              <Input
                name={`count.${k.id}`}
                type="number"
                min={0}
                max={30}
                defaultValue={0}
                className="max-w-24 text-center"
              />
            </label>
          ))}
        </div>
      </Card>
      <Alert>{state.error}</Alert>
      <Button type="submit" disabled={pending}>
        {pending ? "Wysyłam…" : "Wyślij zaproszenie"}
      </Button>
    </form>
  );
}
