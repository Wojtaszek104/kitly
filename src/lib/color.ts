// Obliczenia na kolorach „#rrggbb”. Dzięki nim własne barwy użytkownika zostają czytelne.

const channels = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));

export function luminance(hex: string) {
  const [r, g, b] = channels(hex).map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Od 1 (nie widać) do 21. Zwykły tekst potrzebuje przynajmniej 4,5. */
export function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** mix("#ffffff", "#000000", 0.2) = biały z 20% czarnego. */
export function mix(a: string, b: string, share: number) {
  const [x, y] = [channels(a), channels(b)];
  return `#${x
    .map((v, i) =>
      Math.round(v + (y[i] - v) * share)
        .toString(16)
        .padStart(2, "0"),
    )
    .join("")}`;
}

export const DARK_TEXT = "#21123f";
export const LIGHT_TEXT = "#ffffff";

/** Ciemny albo biały napis, zależnie od tego, który lepiej widać na podanych tłach. */
export function readableOn(...backgrounds: string[]) {
  const worst = (text: string) => Math.min(...backgrounds.map((b) => contrast(text, b)));
  return worst(DARK_TEXT) >= worst(LIGHT_TEXT) ? DARK_TEXT : LIGHT_TEXT;
}
