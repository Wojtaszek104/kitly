"use client";

import { useActionState } from "react";
import { OfferNote } from "@/components/auth/offer-note";
import type { FirstOffer } from "@/lib/first-offer";
import { keepForm } from "@/lib/keep-form";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input, PrefixInput } from "@/components/ui/field";
import { createProfile, type StartState } from "./actions";

export function StartForm({ nick, offer }: { nick: string; offer?: FirstOffer }) {
  const [state, formAction, pending] = useActionState<StartState, FormData>(createProfile, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-5">
      <Field label="Imię lub nazwa twórcy">
        <Input name="displayName" required defaultValue={state.displayName} placeholder="np. Ola Nowak" />
      </Field>
      <Field label="Twój link" hint="Małe litery, cyfry, kropka i podkreślnik. Najlepiej jak na Instagramie.">
        <PrefixInput
          prefix="briefkit.pl/@"
          name="handle"
          required
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          defaultValue={state.handle ?? nick}
          placeholder="ola.gotuje"
        />
      </Field>
      {offer && (
        <>
          <OfferNote offer={offer} />
          <input type="hidden" name="offer" value={offer.code} />
          <input type="hidden" name="offerPrice" value={offer.price} />
        </>
      )}
      <Alert>{state.error}</Alert>
      <Button type="submit" disabled={pending}>
        {pending ? "Zapisuję…" : "Zajmij link"}
      </Button>
    </form>
  );
}
