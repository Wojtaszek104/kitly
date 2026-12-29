"use client";

import { useState } from "react";
import { Field, Input } from "@/components/ui/field";

const pl = new Intl.NumberFormat("pl-PL", { useGrouping: "always", maximumFractionDigits: 1 });

type Props = {
  label: string;
  hint?: string;
  value: number | null;
  onChange: (value: number | null) => void;
  max: number;
  decimal?: boolean;
  placeholder?: string;
};

/** Liczba wpisana po ludzku: „8 400” i „4,8” są w porządku. Litery są pomijane, a za duża wartość przycinana. */
export function NumberField({ label, hint, value, onChange, max, decimal = false, placeholder }: Props) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <Field label={label} hint={hint}>
      <Input
        inputMode={decimal ? "decimal" : "numeric"}
        value={draft ?? (value === null ? "" : pl.format(value))}
        placeholder={placeholder}
        onChange={(e) => {
          const text = e.target.value.replace(decimal ? /[^\d\s,.]/g : /[^\d\s]/g, "");
          setDraft(text);
          const n = Number(text.replace(/\s/g, "").replace(",", "."));
          onChange(text.trim() === "" || Number.isNaN(n) ? null : Math.min(n, max));
        }}
        onBlur={() => setDraft(null)}
      />
    </Field>
  );
}
