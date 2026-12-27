"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle } from "@/components/ui/heading";

/** Błąd jednej zakładki nie zabiera całego panelu: menu zostaje na miejscu. */
export default function PanelError({ error }: { error: Error & { digest?: string } }) {
  useEffect(() => console.error("[panel]", error), [error]);
  return (
    <Card className="items-start">
      <CardTitle>Nie udało się wczytać tej zakładki</CardTitle>
      <p className="text-ink-soft">Twoje dane są bezpieczne. Spróbuj jeszcze raz za chwilę.</p>
      <Button onClick={() => window.location.reload()}>Odśwież stronę</Button>
    </Card>
  );
}
