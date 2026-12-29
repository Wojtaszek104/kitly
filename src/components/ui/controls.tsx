"use client";

import { useId } from "react";

export type Control<T> = { label: string; value: T; onChange: (value: T) => void };

export function Choice<T extends string>({ label, value, onChange, options }: Control<T> & { options: [T, string][] }) {
  const name = useId();
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-bold text-ink-soft">{label}</legend>
      <div className="flex gap-1 rounded-xl bg-lilac p-1">
        {options.map(([v, text]) => (
          <label
            key={v}
            className="flex min-h-9 min-w-0 flex-1 cursor-pointer items-center justify-center rounded-lg px-1 text-center text-sm leading-tight font-bold text-link-deep has-checked:bg-surface has-checked:text-ink has-focus-visible:outline-3 has-focus-visible:outline-violet"
          >
            <input type="radio" name={name} checked={v === value} onChange={() => onChange(v)} className="sr-only" />
            {text}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function Toggle({ label, value, onChange }: Control<boolean>) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-bold text-ink-soft">
      {label}
      <input
        type="checkbox"
        role="switch"
        checked={value}
        onChange={(e) => onChange(e.target.checked)}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        className="relative h-6 w-11 shrink-0 rounded-full bg-edge transition-colors duration-200 peer-checked:bg-violet peer-focus-visible:outline-3 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-violet after:absolute after:top-0.5 after:left-0.5 after:size-5 after:rounded-full after:bg-surface after:transition-transform after:duration-200 peer-checked:after:translate-x-5"
      />
    </label>
  );
}

export function Range({
  label,
  value,
  onChange,
  min,
  max,
  unit,
}: Control<number> & { min: number; max: number; unit: string }) {
  return (
    <label className="flex flex-col gap-2 text-sm font-bold text-ink-soft">
      <span className="flex justify-between">
        {label}
        <span className="tabular-nums">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="h-6 w-full cursor-pointer accent-violet"
      />
    </label>
  );
}
