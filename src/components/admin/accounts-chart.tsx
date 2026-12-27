import { cx } from "@/lib/cx";

export type AccountsPoint = { start: string; creator: number; company: number; none: number };

// Fiolet i pomarańcz przeszły test rozróżnialności dla daltonistów, szary to tło („jeszcze nikt”).
const SERIES = [
  { key: "creator", label: "Twórcy", color: "bg-violet" },
  { key: "company", label: "Firmy i agencje", color: "bg-[#d97706]" },
  { key: "none", label: "Bez dokończonej rejestracji", color: "bg-line" },
] as const;

const UNIT = { day: "dzień po dniu", week: "tydzień po tygodniu", month: "miesiąc po miesiącu" };

const date = (iso: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(iso).toLocaleDateString("pl-PL", { timeZone: "UTC", ...opts });

const totalOf = (p: AccountsPoint) => p.creator + p.company + p.none;

/** Najbliższa „okrągła” wartość nad maksimum, żeby oś miała całe liczby. */
function niceMax(max: number) {
  if (max <= 4) return 4;
  const step = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 6, 8, 10].map((m) => m * step).find((v) => v >= max)!;
}

export function AccountsChart({ data, unit }: { data: AccountsPoint[]; unit: keyof typeof UNIT }) {
  const top = niceMax(Math.max(...data.map(totalOf)));
  const label = (p: AccountsPoint) =>
    unit === "month"
      ? date(p.start, { month: "long", year: "numeric" })
      : `${unit === "week" ? "od " : ""}${date(p.start, { day: "numeric", month: "long" })}`;
  const every = Math.ceil(data.length / 8);

  return (
    <section>
      <div className="mb-6 flex flex-wrap items-end justify-between gap-x-8 gap-y-3">
        <div>
          <h2 className="font-display text-xl font-extrabold">Nowe konta</h2>
          <p className="text-ink-soft">{UNIT[unit]}</p>
        </div>
        <ul className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold">
          {SERIES.map((s) => (
            <li key={s.key} className="flex items-center gap-2">
              <span className={cx("size-3 rounded-sm", s.color)} aria-hidden="true" />
              {s.label}
            </li>
          ))}
        </ul>
      </div>

      <div className="flex gap-3" aria-hidden="true">
        <div className="flex h-56 flex-col justify-between text-right text-xs text-dim tabular-nums">
          {[top, top / 2, 0].map((v) => (
            <span key={v} className="-my-2">
              {v}
            </span>
          ))}
        </div>
        <div className="min-w-0 flex-1">
          <div className="relative flex h-56 items-stretch border-b border-edge">
            <span className="absolute inset-x-0 top-0 border-t border-line" />
            <span className="absolute inset-x-0 top-1/2 border-t border-line" />
            {data.map((p, i) => (
              <div key={p.start} className="group relative flex flex-1 items-end justify-center hover:bg-mist/70">
                <div className="flex h-full w-[70%] max-w-10 flex-col justify-end gap-0.5">
                  {[...SERIES]
                    .reverse()
                    .map(
                      (s) =>
                        p[s.key] > 0 && (
                          <span
                            key={s.key}
                            className={cx("min-h-0.5 first:rounded-t", s.color)}
                            style={{ height: `${(p[s.key] / top) * 100}%` }}
                          />
                        ),
                    )}
                </div>
                <div
                  className={cx(
                    "pointer-events-none absolute top-0 z-10 hidden w-max rounded-xl bg-ink px-4 py-3 text-sm text-white shadow-xl group-hover:block",
                    i < data.length / 2 ? "left-full" : "right-full",
                  )}
                >
                  <p className="mb-1 font-bold">{label(p)}</p>
                  {SERIES.map((s) => (
                    <p key={s.key} className="flex justify-between gap-6">
                      {s.label} <span className="font-bold tabular-nums">{p[s.key]}</span>
                    </p>
                  ))}
                </div>
              </div>
            ))}
          </div>
          <div className="flex pt-2 text-xs text-dim">
            {data.map((p, i) => (
              <span key={p.start} className="relative h-4 flex-1">
                {(data.length - 1 - i) % every === 0 && (
                  <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">
                    {unit === "month"
                      ? date(p.start, { month: "short" })
                      : date(p.start, { day: "numeric", month: "numeric" })}
                  </span>
                )}
              </span>
            ))}
          </div>
        </div>
      </div>

      <details className="mt-4">
        <summary className="inline-block cursor-pointer py-2 text-sm font-bold text-violet hover:underline">
          Pokaż w tabeli
        </summary>
        <div className="max-h-80 overflow-auto">
          <table className="w-full text-left text-sm tabular-nums">
            <thead className="sticky top-0 bg-white">
              <tr className="border-b border-line">
                <th className="py-2 pr-4">Okres</th>
                {SERIES.map((s) => (
                  <th key={s.key} className="py-2 pr-4">
                    {s.label}
                  </th>
                ))}
                <th className="py-2">Razem</th>
              </tr>
            </thead>
            <tbody>
              {data.map((p) => (
                <tr key={p.start} className="border-b border-line">
                  <td className="py-2 pr-4">{label(p)}</td>
                  {SERIES.map((s) => (
                    <td key={s.key} className="py-2 pr-4">
                      {p[s.key]}
                    </td>
                  ))}
                  <td className="py-2 font-bold">{totalOf(p)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </section>
  );
}
