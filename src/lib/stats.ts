export type DayViews = { day: string; views: number };

/** Ostatnie `days` dni (UTC, jak current_date w bazie) z zerami w dniach bez wejść. */
export function fillDays(rows: DayViews[], days: number, today = new Date()): DayViews[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(today);
    d.setUTCDate(d.getUTCDate() - (days - 1 - i));
    const day = d.toISOString().slice(0, 10);
    return { day, views: rows.filter((r) => r.day === day).reduce((sum, r) => sum + r.views, 0) };
  });
}

export const sumViews = (rows: DayViews[]) => rows.reduce((sum, r) => sum + r.views, 0);

/** Porównanie z poprzednim okresem, zapisane słowami, żeby nie polegać na samym kolorze. */
export function describeChange(now: number, before: number, days: number) {
  if (now === before) return `Tyle samo co w poprzednich ${days} dniach`;
  const diff = Math.abs(now - before);
  return `O ${diff} ${now > before ? "więcej" : "mniej"} niż w poprzednich ${days} dniach`;
}

/** Data sprzed n dni jako „2026-12-27”. */
export function daysAgo(n: number) {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
