// Wstępny szacunek stawek. Współczynniki są robocze (nie pochodzą z danych rynkowych)
// i trzeba je skalibrować na cenach, które twórcy wpisują w ofertach.
export const FORMATS = [
  { id: "ig", label: "Rolka na Instagramie", cpm: 40, min: 150 },
  { id: "tt", label: "Film na TikToku", cpm: 25, min: 150 },
  { id: "st", label: "Zestaw 3 stories", cpm: 15, min: 80 },
] as const;

export type FormatId = (typeof FORMATS)[number]["id"];

const round10 = (n: number) => Math.round(n / 10) * 10;

export function estimateRate(format: FormatId, views: number) {
  const f = FORMATS.find((x) => x.id === format) ?? FORMATS[0];
  const base = Math.max(f.min, (views / 1000) * f.cpm);
  return { low: round10(base * 0.75), high: round10(base * 1.25) };
}

/** Suwak 0–100 w skali logarytmicznej: 500 – 200 000 wyświetleń. */
export function sliderToViews(v: number) {
  const raw = 500 * Math.pow(400, v / 100);
  const step = raw < 10_000 ? 100 : raw < 50_000 ? 500 : 1000;
  return Math.round(raw / step) * step;
}
