"use client";

import { useActionState, useEffect, useState } from "react";
import { keepForm } from "@/lib/keep-form";
import { IMAGE_ACCEPT, useImageUpload } from "@/lib/use-image-upload";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink, FileButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/field";
import { savePortfolio, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

export type PortfolioItem = { id: string; kind: "image" | "link"; url: string; brandName: string };

type Props = { userId: string; limit: number; initial: PortfolioItem[] };

export function PortfolioForm({ userId, limit, initial }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(savePortfolio, {});
  const [items, setItems] = useState<PortfolioItem[]>(initial);
  const report = useDraft();
  const guard = useLeaveGuard();

  useEffect(
    () =>
      report({
        portfolio: items.map((i) => ({ id: i.id, image: i.kind === "image" ? i.url : null, title: i.brandName })),
      }),
    [items, report],
  );
  const upload = useImageUpload(userId, "portfolio", (url) =>
    setItems((prev) => [...prev, { id: crypto.randomUUID(), kind: "image", url, brandName: "" }]),
  );
  const full = items.length >= limit;

  const update = (id: string, patch: Partial<PortfolioItem>) =>
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, ...patch } : i)));

  return (
    <form onSubmit={keepForm(formAction)} className="flex flex-col gap-4">
      <input type="hidden" name="items" value={JSON.stringify(items)} />
      <p className="text-sm font-semibold text-dim">
        Dodane: {items.length} z {limit}
      </p>

      {items.map((item, i) => (
        <Card as="fieldset" key={item.id} className="part-in">
          <legend className="sr-only">Element {i + 1}</legend>
          <div className="flex items-center justify-between">
            <span className="font-display text-xl font-extrabold">
              {item.kind === "image" ? "Zdjęcie" : "Link do rolki"}
            </span>
            <Button
              variant="danger"
              size="sm"
              className="-mr-3"
              onClick={() => setItems((prev) => prev.filter((x) => x.id !== item.id))}
              aria-label={`Usuń element ${i + 1}`}
            >
              Usuń
            </Button>
          </div>
          {item.kind === "image" ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={item.url} alt="" className="h-40 w-full rounded-xl object-cover" />
          ) : (
            <Field label="Adres">
              {" "}
              <Input
                type="url"
                value={item.url}
                onChange={(e) => update(item.id, { url: e.target.value })}
                placeholder="https://www.instagram.com/reel/…"
              />
            </Field>
          )}
          <Field label="Marka lub tytuł">
            {" "}
            <Input
              value={item.brandName}
              maxLength={60}
              onChange={(e) => update(item.id, { brandName: e.target.value })}
              placeholder="np. Piekarnia pod Lipą"
            />
          </Field>
        </Card>
      ))}

      {full ? (
        <p className="text-sm text-dim">Limit {limit} elementów wykorzystany. Usuń coś, żeby dodać nowe.</p>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          <FileButton variant="dashed" accept={IMAGE_ACCEPT} onChange={upload.onChange} disabled={upload.uploading}>
            {upload.uploading ? "Wgrywam…" : "Dodaj zdjęcie"}
          </FileButton>
          <Button
            variant="dashed"
            onClick={() =>
              setItems((prev) => [...prev, { id: crypto.randomUUID(), kind: "link", url: "", brandName: "" }])
            }
          >
            Dodaj link
          </Button>
        </div>
      )}
      <Alert>{upload.error}</Alert>
      <Alert>{state.error}</Alert>

      <div className="flex gap-3">
        <ButtonLink
          href="/app/edytor?krok=3"
          onNavigate={guard}
          transitionTypes={["nav-back"]}
          variant="plain"
          className="flex-1"
        >
          Wstecz
        </ButtonLink>
        <Button type="submit" disabled={pending || upload.uploading} className="flex-[2]">
          {pending ? "Zapisuję…" : "Zapisz"}
        </Button>
      </div>
    </form>
  );
}
