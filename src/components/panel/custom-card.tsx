"use client";

import { useState, useTransition } from "react";
import { applyCustomLayout } from "@/app/app/konfigurator/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";

/** Własny układ z konfiguratora. Osobno od gotowych szablonów, bo tu się projektuje, a nie wybiera. */
export function CustomCard({
  premium,
  live,
  path,
  thumb,
}: {
  premium: boolean;
  live: boolean;
  path: string;
  thumb: React.ReactNode;
}) {
  const [error, setError] = useState("");
  const [pending, startTransition] = useTransition();
  return (
    <section
      className={cx(
        "grid overflow-hidden rounded-3xl bg-surface sm:grid-cols-[minmax(0,1fr)_16rem]",
        live ? "shadow-[0_0_0_3px_var(--color-violet)]" : "shadow-[0_0_0_1px_var(--color-line)]",
      )}
    >
      <div className="flex flex-col items-start justify-center gap-4 p-6 sm:p-9">
        <div className="flex flex-wrap items-center gap-3">
          <h2 className="font-display text-3xl font-extrabold tracking-tight">Własny układ</h2>
          <Badge tone="tag">Premium</Badge>
          {live && <Badge>Używasz</Badge>}
        </div>
        <p className="max-w-lg text-lg text-ink-soft">
          Ułóż sekcje po swojemu, dobierz kolory i gradienty, dodaj własne teksty, zdjęcia i linki.
          {!premium && " Możesz wszystko wypróbować, Premium jest potrzebne dopiero do zapisania."}
        </p>
        <div className="flex flex-wrap gap-3">
          <ButtonLink href="/app/konfigurator">{thumb ? "Edytuj układ" : "Otwórz konfigurator"}</ButtonLink>
          {live ? (
            <ButtonLink href={path} variant="plain">
              Zobacz profil
            </ButtonLink>
          ) : (
            thumb &&
            premium && (
              <Button
                variant="plain"
                disabled={pending}
                onClick={() => startTransition(async () => setError((await applyCustomLayout()).error ?? ""))}
              >
                Użyj na profilu
              </Button>
            )
          )}
        </div>
        <Alert>{error}</Alert>
      </div>
      {thumb && <div className="border-line max-sm:hidden sm:border-l">{thumb}</div>}
    </section>
  );
}
