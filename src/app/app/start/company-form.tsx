"use client";

import { useActionState, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { ChoiceGroup } from "@/components/ui/choice-group";
import { Field, Input } from "@/components/ui/field";
import { keepForm } from "@/lib/keep-form";
import { createCompany, type CompanyState } from "./actions";

export function CompanyForm() {
  const [kind, setKind] = useState<"company" | "agency">("company");
  const [state, formAction, pending] = useActionState<CompanyState, FormData>(createCompany, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-5">
      <ChoiceGroup
        label="Dla kogo szukacie twórców"
        name="kind"
        value={kind}
        onChange={setKind}
        options={[
          { id: "company", label: "Dla własnej marki", hint: "Konto firmy" },
          { id: "agency", label: "Dla naszych klientów", hint: "Konto agencji" },
        ]}
      />
      <Field label={kind === "agency" ? "Nazwa agencji" : "Nazwa firmy"}>
        <Input
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="organization"
          placeholder="np. Kawiarnia pod Zegarem"
        />
      </Field>
      <Field label="Miasto (opcjonalnie)">
        <Input name="city" maxLength={60} placeholder="Rzeszów" />
      </Field>
      <Alert>{state.error}</Alert>
      <Button type="submit" disabled={pending}>
        {pending ? "Zapisuję…" : "Załóż konto firmy"}
      </Button>
    </form>
  );
}
