"use client";

import { useActionState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input, Select } from "@/components/ui/field";
import { CardTitle } from "@/components/ui/heading";
import { keepForm } from "@/lib/keep-form";
import type { StaffRole } from "@/lib/session";
import { setStaffRole, type TeamState } from "./actions";

const ROLE = { support: "Biuro obsługi", admin: "Administrator" };

export function TeamCard({ me, team }: { me: string; team: { user_id: string; email: string; role: StaffRole }[] }) {
  const [state, formAction, pending] = useActionState<TeamState, FormData>(setStaffRole, {});
  const submit = keepForm(formAction);

  return (
    <Card>
      <CardTitle>Zespół kitly</CardTitle>
      <p className="max-w-xl text-ink-soft">
        Biuro obsługi wyszukuje konta i współprace. Administrator może też nadawać i odbierać role.
      </p>
      <ul>
        {team.map((t) => (
          <li key={t.user_id} className="flex min-h-14 flex-wrap items-center gap-3 border-b border-line py-2">
            <span className="min-w-0 flex-1 font-bold break-words">{t.email}</span>
            <Badge>{ROLE[t.role]}</Badge>
            {t.user_id !== me && (
              <form onSubmit={submit}>
                <input type="hidden" name="email" value={t.email} />
                <input type="hidden" name="role" value="none" />
                <Button
                  type="submit"
                  variant="danger"
                  size="sm"
                  disabled={pending}
                  aria-label={`Odbierz rolę: ${t.email}`}
                >
                  Odbierz rolę
                </Button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={submit} className="grid items-end gap-3 sm:grid-cols-[minmax(0,1fr)_12rem_auto]">
        <Field label="E-mail pracownika">
          <Input name="email" type="email" required placeholder="anna@example.com" />
        </Field>
        <Field label="Rola">
          <Select name="role" defaultValue="support">
            <option value="support">Biuro obsługi</option>
            <option value="admin">Administrator</option>
          </Select>
        </Field>
        <Button type="submit" disabled={pending}>
          Nadaj rolę
        </Button>
      </form>
      <Alert>{state.error}</Alert>
      <Alert tone="success">{state.saved && !pending && "Role zapisane."}</Alert>
    </Card>
  );
}
