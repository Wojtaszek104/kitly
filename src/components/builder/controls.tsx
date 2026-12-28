"use client";

import { Trash2 } from "lucide-react";
import { useId, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, FileButton } from "@/components/ui/button";
import { Field, Input, Textarea } from "@/components/ui/field";
import type { Fill } from "@/lib/builder/schema";
import { fillCss } from "@/lib/builder/theme";
import { cx } from "@/lib/cx";
import { IMAGE_ACCEPT, useImageUpload } from "@/lib/use-image-upload";
import type { FieldDef, ItemField } from "./fields";

type Control<T> = { label: string; value: T; onChange: (value: T) => void };

const small = "h-11! px-3!";
const legend = "mb-1.5 text-sm font-bold text-ink-soft";

export function Choice<T extends string>({ label, value, onChange, options }: Control<T> & { options: [T, string][] }) {
  const name = useId();
  return (
    <fieldset>
      <legend className={legend}>{label}</legend>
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

/** Próbnik i pole na kod koloru. Niedokończony kod nie psuje strony: zmiana wchodzi, gdy jest poprawny. */
export function ColorInput({ label, value, onChange }: Control<string>) {
  const [draft, setDraft] = useState<string | null>(null);
  return (
    <div className="flex items-center gap-3">
      <label className="flex min-w-0 flex-1 items-center gap-3 text-sm font-bold text-ink-soft">
        <input
          type="color"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="size-10 shrink-0 cursor-pointer rounded-lg border border-line bg-surface p-1"
        />
        {label}
      </label>
      <input
        value={draft ?? value}
        aria-label={`${label}, kod koloru`}
        maxLength={7}
        spellCheck={false}
        onChange={(e) => {
          const code = `#${e.target.value.replace(/[^0-9a-f]/gi, "")}`.toLowerCase();
          setDraft(code);
          if (code.length === 7) onChange(code);
        }}
        onBlur={() => setDraft(null)}
        className="h-10 w-24 rounded-lg border border-line bg-surface px-2 text-sm font-semibold tabular-nums"
      />
    </div>
  );
}

export function FillInput({ label, value, onChange }: Control<Fill>) {
  return (
    <div className="flex flex-col gap-3">
      <Choice
        label={label}
        value={value.type}
        options={[
          ["solid", "Kolor"],
          ["gradient", "Gradient"],
        ]}
        onChange={(type) => {
          if (type === value.type) return;
          onChange(
            value.type === "gradient"
              ? { type: "solid", color: value.from }
              : {
                  type: "gradient",
                  from: value.color,
                  to: value.color === "#c9b8ff" ? "#ffffff" : "#c9b8ff",
                  angle: 145,
                },
          );
        }}
      />
      {value.type === "solid" ? (
        <ColorInput label="Kolor tła" value={value.color} onChange={(color) => onChange({ type: "solid", color })} />
      ) : (
        <>
          <div
            className="h-10 rounded-lg border border-line"
            style={{ background: fillCss(value) }}
            aria-hidden="true"
          />
          <ColorInput label="Od" value={value.from} onChange={(from) => onChange({ ...value, from })} />
          <ColorInput label="Do" value={value.to} onChange={(to) => onChange({ ...value, to })} />
          <Range
            label="Kierunek"
            value={value.angle}
            min={0}
            max={360}
            unit="°"
            onChange={(angle) => onChange({ ...value, angle })}
          />
        </>
      )}
    </div>
  );
}

const isLink = (v: string) => /^$|^(https?:\/\/|mailto:)\S+$/i.test(v);

/** „instagram.com/ola” samo dostaje https://, a adres e-mail mailto:. Zły adres nie trafia na stronę. */
function normalizeUrl(raw: string) {
  const v = raw.trim();
  if (!v || isLink(v)) return v;
  if (/^[^\s@/]+@[^\s@/]+\.[^\s@/]+$/.test(v)) return `mailto:${v}`;
  return /^[\w-]+(\.[\w-]+)+(\/\S*)?$/.test(v) ? `https://${v}` : null;
}

export function UrlInput({ label, value, onChange, placeholder }: Control<string> & { placeholder?: string }) {
  const [draft, setDraft] = useState<string | null>(null);
  const [error, setError] = useState(false);
  return (
    <Field label={label}>
      <Input
        inputMode="url"
        value={draft ?? value}
        maxLength={500}
        placeholder={placeholder}
        aria-invalid={error}
        className={small}
        onChange={(e) => {
          setDraft(e.target.value);
          setError(false);
          if (isLink(e.target.value)) onChange(e.target.value);
        }}
        onBlur={() => {
          if (draft === null) return;
          const url = normalizeUrl(draft);
          setError(url === null);
          if (url === null) return;
          onChange(url);
          setDraft(null);
        }}
      />
      {error && (
        <span role="alert" className="text-danger">
          To nie wygląda na adres strony ani e-mail.
        </span>
      )}
    </Field>
  );
}

function ImageInput({ label, value, onChange, userId }: Control<string> & { userId: string }) {
  const upload = useImageUpload(userId, "strona", onChange);
  return (
    <div className="flex flex-col gap-2">
      <p className="text-sm font-bold text-ink-soft">{label}</p>
      <div className="flex flex-wrap gap-2">
        <FileButton
          variant="plain"
          size="sm"
          accept={IMAGE_ACCEPT}
          onChange={upload.onChange}
          disabled={upload.uploading}
        >
          {upload.uploading ? "Wgrywam…" : value ? "Zmień zdjęcie" : "Wgraj zdjęcie"}
        </FileButton>
        {value && (
          <Button variant="danger" size="sm" onClick={() => onChange("")}>
            Usuń
          </Button>
        )}
      </div>
      <Alert>{upload.error}</Alert>
    </div>
  );
}

type Item = Record<string, string>;

function ItemsInput({
  label,
  value,
  onChange,
  add,
  max,
  fields,
  empty,
}: Control<Item[]> & { add: string; max: number; fields: ItemField[]; empty: Item }) {
  const set = (i: number, key: string, v: string) => onChange(value.map((x, n) => (n === i ? { ...x, [key]: v } : x)));
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className={legend}>{label}</legend>
      {value.map((item, i) => (
        <div key={i} className="flex flex-col gap-3 rounded-2xl bg-mist p-3">
          {fields.map((f) =>
            f.url ? (
              <UrlInput
                key={f.key}
                label={f.label}
                value={item[f.key]}
                placeholder={f.placeholder}
                onChange={(v) => set(i, f.key, v)}
              />
            ) : (
              <Field key={f.key} label={f.label}>
                {f.area ? (
                  <Textarea
                    rows={3}
                    maxLength={f.max}
                    value={item[f.key]}
                    onChange={(e) => set(i, f.key, e.target.value)}
                    className="px-3!"
                  />
                ) : (
                  <Input
                    maxLength={f.max}
                    value={item[f.key]}
                    placeholder={f.placeholder}
                    onChange={(e) => set(i, f.key, e.target.value)}
                    className={small}
                  />
                )}
              </Field>
            ),
          )}
          <Button
            variant="danger"
            size="sm"
            className="self-start"
            onClick={() => onChange(value.filter((_, n) => n !== i))}
          >
            <Trash2 size={16} aria-hidden="true" />
            Usuń
          </Button>
        </div>
      ))}
      {value.length < max && (
        <Button variant="dashed" size="sm" onClick={() => onChange([...value, empty])}>
          {add}
        </Button>
      )}
    </fieldset>
  );
}

/** Jedno pole ustawień według opisu z fields.ts. */
export function FieldControl({
  def,
  value,
  onChange,
  userId,
}: {
  def: FieldDef;
  value: unknown;
  onChange: (value: unknown) => void;
  userId: string;
}) {
  switch (def.kind) {
    case "text":
    case "area": {
      const props = {
        value: value as string,
        maxLength: def.max,
        placeholder: def.placeholder,
        onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(e.target.value),
      };
      return (
        <Field label={def.label} hint={def.hint}>
          {def.kind === "area" ? (
            <Textarea rows={7} {...props} className="px-3!" />
          ) : (
            <Input {...props} className={small} />
          )}
        </Field>
      );
    }
    case "url":
      return <UrlInput label={def.label} value={value as string} placeholder={def.placeholder} onChange={onChange} />;
    case "toggle":
      return <Toggle label={def.label} value={value as boolean} onChange={onChange} />;
    case "choice":
      return <Choice label={def.label} value={value as string} options={def.options} onChange={onChange} />;
    case "image":
      return <ImageInput label={def.label} value={value as string} onChange={onChange} userId={userId} />;
    case "items":
      return <ItemsInput {...def} value={value as Item[]} onChange={onChange} />;
  }
}

export function Swatch({ background, active }: { background: string; active: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx("size-7 rounded-full border", active ? "border-ink" : "border-line")}
      style={{ background }}
    />
  );
}
