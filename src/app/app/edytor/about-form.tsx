"use client";

import { useActionState, useEffect, useState } from "react";
import { keepForm } from "@/lib/keep-form";
import { IMAGE_ACCEPT, useImageUpload } from "@/lib/use-image-upload";
import { CATEGORIES, MAX_CATEGORIES, REGIONS } from "@/lib/options";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink, FileButton } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { Chip } from "@/components/ui/chip";
import { Field, Input, Select, Textarea } from "@/components/ui/field";
import { saveAbout, type FormState } from "./actions";
import { useDraft, useLeaveGuard } from "./editor-frame";

type Props = {
  userId: string;
  initial: {
    displayName: string;
    bio: string;
    city: string;
    region: string;
    categories: string[];
    avatarUrl: string;
  };
};

export function AboutForm({ userId, initial }: Props) {
  const [state, formAction, pending] = useActionState<FormState, FormData>(saveAbout, {});
  const [avatarUrl, setAvatarUrl] = useState(initial.avatarUrl);
  const upload = useImageUpload(userId, "avatar", setAvatarUrl);
  const [categories, setCategories] = useState<string[]>(initial.categories);
  const report = useDraft();
  const guard = useLeaveGuard();

  useEffect(() => report({ categories, avatarUrl }), [categories, avatarUrl, report]);

  function toggleCategory(c: string) {
    setCategories((prev) =>
      prev.includes(c) ? prev.filter((x) => x !== c) : prev.length >= MAX_CATEGORIES ? prev : [...prev, c],
    );
  }

  return (
    <form
      onSubmit={keepForm(formAction)}
      onInput={(e) => {
        const fd = new FormData(e.currentTarget);
        report({
          name: String(fd.get("displayName") ?? ""),
          bio: String(fd.get("bio") ?? ""),
          place: String(fd.get("city") ?? ""),
        });
      }}
      className="flex flex-col gap-4"
    >
      <input type="hidden" name="avatarUrl" value={avatarUrl} />
      {categories.map((c) => (
        <input key={c} type="hidden" name="categories" value={c} />
      ))}

      <Card as="div">
        <div className="flex items-center gap-4">
          <Avatar src={avatarUrl || null} name={initial.displayName} className="size-20 text-2xl" />
          <FileButton
            variant="plain"
            size="sm"
            accept={IMAGE_ACCEPT}
            onChange={upload.onChange}
            disabled={upload.uploading}
          >
            {upload.uploading ? "Wgrywam…" : avatarUrl ? "Zmień zdjęcie" : "Dodaj zdjęcie"}
          </FileButton>
        </div>
        <Alert>{upload.error}</Alert>

        <Field label="Imię lub nazwa twórcy">
          {" "}
          <Input name="displayName" required defaultValue={initial.displayName} />
        </Field>

        <Field label="Bio">
          {" "}
          <Textarea
            name="bio"
            maxLength={300}
            rows={3}
            defaultValue={initial.bio}
            placeholder="O czym tworzysz i dla kogo? 1–2 zdania."
          />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field label="Miasto">
            {" "}
            <Input name="city" defaultValue={initial.city} placeholder="np. Rzeszów" />
          </Field>
          <Field label="Województwo">
            {" "}
            <Select name="region" defaultValue={initial.region}>
              <option value="">Wybierz</option>
              {REGIONS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </Select>
          </Field>
        </div>
      </Card>

      <Card as="fieldset">
        <legend className="sr-only">Kategorie</legend>
        <div className="flex items-baseline justify-between">
          <span className="text-sm font-bold text-ink-soft">Kategorie</span>
          <span className="text-xs text-dim">
            {categories.length}/{MAX_CATEGORIES}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((c) => {
            const on = categories.includes(c);
            return (
              <Chip
                key={c}
                selected={on}
                disabled={!on && categories.length >= MAX_CATEGORIES}
                onClick={() => toggleCategory(c)}
              >
                {c}
              </Chip>
            );
          })}
        </div>
      </Card>

      <Alert>{state.error}</Alert>

      <div className="flex gap-3">
        <ButtonLink href="/app/profil" onNavigate={guard} variant="plain" className="flex-1">
          Anuluj
        </ButtonLink>
        <Button type="submit" disabled={pending || upload.uploading} className="flex-[2]">
          {pending ? "Zapisuję…" : "Dalej: platformy"}
        </Button>
      </div>
    </form>
  );
}
