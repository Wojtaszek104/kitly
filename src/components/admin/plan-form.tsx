"use client";

import { useActionState } from "react";
import { setClientPlan, type PlanState } from "@/app/admin/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { keepForm } from "@/lib/keep-form";

export function PlanForm({ clientId, premium }: { clientId: string; premium: boolean }) {
  const [state, formAction, pending] = useActionState<PlanState, FormData>(setClientPlan, {});
  const options = premium ? [["0", "Odbierz Premium"]] : [];
  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-wrap gap-2">
        {[["30", "Premium na 30 dni"], ["365", "Na rok"], ...options].map(([days, label]) => (
          <form key={days} onSubmit={keepForm(formAction)}>
            <input type="hidden" name="id" value={clientId} />
            <input type="hidden" name="days" value={days} />
            <Button type="submit" size="sm" variant={days === "0" ? "danger" : "plain"} disabled={pending}>
              {label}
            </Button>
          </form>
        ))}
      </div>
      <p className="text-sm text-dim">Okres liczy się od dziś. Zmiana trafia do historii planów i statystyk.</p>
      <Alert>{state.error}</Alert>
    </div>
  );
}
