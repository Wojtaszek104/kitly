"use client";

import { useState, useTransition } from "react";
import { cancelCollaboration, setStatus, type FormState } from "@/app/app/(panel)/wspolprace/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import type { Collaboration } from "@/lib/collaborations";
import type { Side } from "./status-badge";

/** Przyciski dostępne dla danej strony w danym stanie. Te same reguły sprawdza baza. */
export function CollaborationActions({
  id,
  status,
  side,
}: {
  id: string;
  status: Collaboration["status"];
  side: Side;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();

  const run = (action: () => Promise<FormState>, question?: string) => () => {
    if (question && !window.confirm(question)) return;
    startTransition(async () => setError((await action())?.error ?? ""));
  };

  let buttons: React.ReactNode = null;
  if (side === "creator" && status === "invited") {
    buttons = (
      <>
        <Button disabled={pending} onClick={run(() => setStatus(id, "active"))}>
          Przyjmij współpracę
        </Button>
        <Button
          variant="danger"
          disabled={pending}
          onClick={run(() => setStatus(id, "declined"), "Odrzucić tę współpracę? Nie da się tego cofnąć.")}
        >
          Odrzuć
        </Button>
      </>
    );
  } else if (side === "company" && status === "active") {
    buttons = (
      <Button
        variant="plain"
        disabled={pending}
        onClick={run(
          () => setStatus(id, "done"),
          "Zakończyć współpracę? Twórca nadal będzie mógł aktualizować wyświetlenia.",
        )}
      >
        Zakończ współpracę
      </Button>
    );
  } else if (side === "company" && (status === "invited" || status === "declined")) {
    buttons = (
      <Button
        variant="danger"
        disabled={pending}
        className="-ml-6"
        onClick={run(() => cancelCollaboration(id), "Usunąć tę współpracę?")}
      >
        {status === "invited" ? "Wycofaj zaproszenie" : "Usuń z listy"}
      </Button>
    );
  }
  if (!buttons) return null;

  return (
    <>
      <div className="flex flex-wrap gap-3">{buttons}</div>
      <Alert>{error}</Alert>
    </>
  );
}
