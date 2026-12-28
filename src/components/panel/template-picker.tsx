"use client";

import { useOptimistic, useState, useTransition } from "react";
import { setTemplate } from "@/app/app/actions";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, ButtonLink } from "@/components/ui/button";
import { cx } from "@/lib/cx";
import type { CUSTOM, TemplateId } from "@/lib/templates";

type Item = { id: TemplateId; name: string; hint: string; thumb: React.ReactNode };

export function TemplatePicker({
  current,
  path,
  items,
}: {
  current: TemplateId | typeof CUSTOM;
  path: string;
  items: Item[];
}) {
  const [selected, select] = useOptimistic<TemplateId | typeof CUSTOM>(current);
  const [error, setError] = useState("");
  const [, startTransition] = useTransition();

  const choose = (id: TemplateId) =>
    startTransition(async () => {
      setError("");
      select(id);
      const res = await setTemplate(id);
      if (res.error) setError(res.error);
    });

  return (
    <div className="flex flex-col gap-5">
      <Alert>{error}</Alert>
      <ul className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((t) => {
          const on = t.id === selected;
          return (
            <li
              key={t.id}
              className={cx(
                "flex flex-col overflow-hidden rounded-3xl bg-surface transition-shadow duration-200",
                on ? "shadow-[0_0_0_3px_var(--color-violet)]" : "shadow-[0_0_0_1px_var(--color-line)]",
              )}
            >
              <div className="border-b border-line">{t.thumb}</div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div className="flex min-h-8 items-center justify-between gap-3">
                  <h2 className="font-display text-xl font-extrabold">{t.name}</h2>
                  {on && <Badge>Używasz</Badge>}
                </div>
                <p className="flex-1 text-ink-soft">{t.hint}</p>
                {on ? (
                  <ButtonLink href={path} variant="plain">
                    Zobacz profil
                  </ButtonLink>
                ) : (
                  <Button onClick={() => choose(t.id)}>Użyj szablonu</Button>
                )}
                <ButtonLink href={`/app/konfigurator?start=${t.id}`} variant="quiet" size="sm">
                  Dostosuj w konfiguratorze
                </ButtonLink>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
