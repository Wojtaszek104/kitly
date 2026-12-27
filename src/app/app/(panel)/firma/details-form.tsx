"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { keepForm } from "@/lib/keep-form";
import { saveCompany, type CompanyFormState } from "./actions";

export function CompanyDetailsForm({ name, city, email }: { name: string; city: string; email: string }) {
  const [state, formAction, pending] = useActionState<CompanyFormState, FormData>(saveCompany, {});
  return (
    <form onSubmit={keepForm(formAction)}>
      <Card as="div">
        <Field label="Nazwa">
          <Input name="name" required minLength={2} maxLength={80} defaultValue={name} />
        </Field>
        <Field label="Miasto (opcjonalnie)">
          <Input name="city" maxLength={60} defaultValue={city} />
        </Field>
        <p className="text-sm text-dim">Logujesz się adresem {email}</p>
        <Alert>{state.error}</Alert>
        <Alert tone="success">{state.saved && !pending && "Zapisane."}</Alert>
        <Button type="submit" disabled={pending} className="self-start">
          {pending ? "Zapisuję…" : "Zapisz"}
        </Button>
      </Card>
    </form>
  );
}
