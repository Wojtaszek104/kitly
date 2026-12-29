"use client";

import { useState, useTransition } from "react";
import { registerInterest } from "@/app/app/konfigurator/actions";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";

export function PremiumDialog({ ref }: { ref: React.Ref<HTMLDialogElement> }) {
  const [result, setResult] = useState<{ error?: string } | null>(null);
  const [pending, startTransition] = useTransition();
  return (
    <dialog
      ref={ref}
      aria-labelledby="premium-tytul"
      className="m-auto w-[min(30rem,calc(100vw-2.5rem))] rounded-3xl bg-surface p-7 text-ink shadow-2xl backdrop:bg-black/50"
    >
      <h2 id="premium-tytul" className="font-display text-3xl font-extrabold tracking-tight">
        Własny układ jest w Premium
      </h2>
      <p className="mt-3 text-ink-soft">
        Możesz tu wszystko ustawić i obejrzeć, ale do zapisania na profilu potrzebny jest plan Premium. Nie ma go
        jeszcze w sprzedaży. Twój projekt zostaje w tej przeglądarce.
      </p>
      <div className="mt-5 flex flex-col gap-3">
        {result && !result.error ? (
          <Alert tone="success">Zapisane. Damy Ci znać, gdy Premium ruszy.</Alert>
        ) : (
          <>
            <Alert>{result?.error}</Alert>
            <Button disabled={pending} onClick={() => startTransition(async () => setResult(await registerInterest()))}>
              {pending ? "Zapisuję…" : "Dajcie znać, gdy ruszy"}
            </Button>
          </>
        )}
        <form method="dialog">
          <Button type="submit" variant="quiet" className="w-full">
            Wróć do projektu
          </Button>
        </form>
      </div>
    </dialog>
  );
}
