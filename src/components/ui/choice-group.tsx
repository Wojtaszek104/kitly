type Option<T extends string> = { id: T; label: string; hint?: string };

/** Wybór jednej z kilku opcji jako duże kafelki. Pod spodem zwykłe radio, więc działa z klawiatury i w formularzu. */
export function ChoiceGroup<T extends string>({
  label,
  name,
  value,
  onChange,
  options,
}: {
  label: string;
  name: string;
  value: T;
  onChange: (value: T) => void;
  options: Option<T>[];
}) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-bold text-ink-soft">{label}</legend>
      <div className="grid gap-3 sm:grid-cols-2">
        {options.map((o) => (
          <label
            key={o.id}
            className="flex min-h-12 cursor-pointer flex-col justify-center rounded-xl border-2 border-line bg-surface px-4 py-3 transition-colors duration-200 hover:border-edge has-checked:border-violet has-checked:bg-lilac has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet"
          >
            <input
              type="radio"
              name={name}
              value={o.id}
              checked={value === o.id}
              onChange={() => onChange(o.id)}
              className="sr-only"
            />
            <span className="font-bold">{o.label}</span>
            {o.hint && <span className="text-sm text-ink-soft">{o.hint}</span>}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
