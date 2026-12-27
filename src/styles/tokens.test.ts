import { globSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const css = readFileSync("src/styles/tokens.css", "utf8");
const [lightCss, darkCss] = css.split('[data-theme="dark"] {');
const read = (s: string) =>
  Object.fromEntries([...s.matchAll(/--color-([\w-]+): (#[0-9a-f]{6})/g)].map((m) => [m[1], m[2]]));
const light = read(lightCss);
const themes = { jasny: light, ciemny: { ...light, ...read(darkCss) } };

function luminance(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function contrast(a: string, b: string) {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
}

/** Napis, tło. WCAG AA wymaga kontrastu 4,5 dla zwykłego tekstu. */
const PAIRS = [
  ...["ink", "ink-soft", "dim", "link", "link-deep"].flatMap((t) => ["mist", "surface"].map((b) => [t, b])),
  ["ink", "lilac"],
  ["ink-soft", "lilac"],
  ["link-deep", "lilac"],
  ["on-tag", "tag"],
  ["on-night", "night"],
  ["leaf-deep", "leaf"],
  ["leaf-deep", "surface"],
  ["danger", "danger-soft"],
  ["danger", "surface"],
  ["surface", "ink"],
];

describe.each(Object.entries(themes))("motyw %s", (_, colors) => {
  it.each(PAIRS)("%s na %s jest czytelny", (text, background) => {
    expect(contrast(colors[text], colors[background])).toBeGreaterThanOrEqual(4.5);
  });
  it.each(["violet", "violet-deep", "night"])("biały napis na %s jest czytelny", (background) => {
    expect(contrast("#ffffff", colors[background])).toBeGreaterThanOrEqual(4.5);
  });
});

it("komponenty nie używają kolorów, które nie zmienią się z motywem", () => {
  const found = globSync("src/**/*.tsx").flatMap((file) =>
    [
      ...readFileSync(file, "utf8").matchAll(
        /(?<![\w:-])(?:bg-white(?!\/)|(?:bg|text|border)-(?:black|gray|red|zinc|slate)[\w-]*|(?:bg|text|border)-\[#[^\]]+\])/g,
      ),
    ].map((m) => `${file}: ${m[0]}`),
  );
  expect(found).toEqual([]);
});
