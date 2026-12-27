import type { DayViews } from "@/lib/stats";

const date = (day: string, opts: Intl.DateTimeFormatOptions) =>
  new Date(day).toLocaleDateString("pl-PL", { timeZone: "UTC", ...opts });

export function ViewsChart({ data }: { data: DayViews[] }) {
  const max = Math.max(...data.map((d) => d.views), 1);
  const dense = data.length > 10;

  return (
    <ol className={dense ? "flex items-end gap-1" : "flex items-end gap-2 sm:gap-3"} aria-label="Wejścia dzień po dniu">
      {data.map((d, i) => {
        const showLabel = !dense || (data.length - 1 - i) % 7 === 0;
        return (
          <li key={d.day} className="group relative flex min-w-0 flex-1 flex-col items-center gap-2">
            <span
              className={
                dense
                  ? "pointer-events-none absolute -top-7 rounded-md bg-ink px-2 py-0.5 text-sm font-bold whitespace-nowrap text-surface opacity-0 group-hover:opacity-100"
                  : "text-sm font-bold tabular-nums"
              }
            >
              {d.views}
            </span>
            <span className="flex h-40 w-full items-end rounded-lg bg-mist">
              <span
                className="w-full rounded-lg bg-violet transition-[height] duration-500 ease-(--ease-out-soft)"
                style={{ height: `${(d.views / max) * 100}%` }}
              />
            </span>
            <span className="h-5 text-xs whitespace-nowrap text-dim">
              <span className="sr-only">{date(d.day, { day: "numeric", month: "long" })}</span>
              <span aria-hidden="true">
                {showLabel &&
                  (dense ? date(d.day, { day: "numeric", month: "numeric" }) : date(d.day, { weekday: "short" }))}
              </span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
