"use client";

import { useActionState } from "react";
import { setPublished, type PublishState } from "@/app/app/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { keepForm } from "@/lib/keep-form";

export function PublishForm({ isPublic, contactEmail }: { isPublic: boolean; contactEmail: string }) {
  const [state, formAction, pending] = useActionState<PublishState, FormData>(setPublished, {});

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-3">
      <input type="hidden" name="publish" value={isPublic ? "0" : "1"} />
      {!isPublic && (
        <Field label="E-mail dla marek, widoczny publicznie">
          <Input name="contactEmail" type="email" required defaultValue={contactEmail} />
        </Field>
      )}
      <Alert>{state.error}</Alert>
      <Button
        type="submit"
        disabled={pending}
        variant={isPublic ? "quiet" : "primary"}
        size={isPublic ? "sm" : "md"}
        className={isPublic ? "-ml-4 self-start" : ""}
      >
        {pending ? "Zapisuję…" : isPublic ? "Ukryj profil" : "Opublikuj profil"}
      </Button>
    </form>
  );
}
