"use client";

import { Eye, EyeOff } from "lucide-react";
import { useState } from "react";
import { Field, Input } from "@/components/ui/field";

type Props = Omit<React.ComponentProps<"input">, "type"> & { label: string; hint?: string };

export function PasswordField({ label, hint, ...input }: Props) {
  const [shown, setShown] = useState(false);
  const Icon = shown ? EyeOff : Eye;
  return (
    <div className="relative">
      <Field label={label} hint={hint}>
        <Input type={shown ? "text" : "password"} required className="pr-13" {...input} />
      </Field>
      {/* Poza etykietą, żeby czytnik ekranu nie dokładał przycisku do nazwy pola. */}
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? "Ukryj hasło" : "Pokaż hasło"}
        className="absolute top-6.5 right-0.5 grid size-12 cursor-pointer place-items-center rounded-xl text-dim hover:text-ink"
      >
        <Icon className="size-5" aria-hidden="true" />
      </button>
    </div>
  );
}
