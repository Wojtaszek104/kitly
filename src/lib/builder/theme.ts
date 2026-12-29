import { contrast, luminance, mix, readableOn } from "@/lib/color";
import { FONTS, type Block, type Fill, type PageTheme } from "./schema";

export const fillCss = (f: Fill) =>
  f.type === "solid" ? f.color : `linear-gradient(${f.angle}deg, ${f.from}, ${f.to})`;

/** Wszystkie kolory, które mogą się znaleźć pod napisem: przy gradiencie oba końce i środek. */
export const fillColors = (f: Fill) => (f.type === "solid" ? [f.color] : [f.from, f.to, mix(f.from, f.to, 0.5)]);

const baseOf = (f: Fill) => (f.type === "solid" ? f.color : mix(f.from, f.to, 0.5));

export const isReadable = (text: string, fill: Fill) => fillColors(fill).every((c) => contrast(text, c) >= 4.5);

type Palette = { fill: Fill; text: string; accent: string; tag: string };

/**
 * Podmienia tokeny z styles/tokens.css, więc zwykłe komponenty (metki, formularz, statystyki) same przyjmują
 * barwy użytkownika. Strona z własnymi kolorami wygląda tak samo w jasnym i ciemnym motywie.
 */
export function colorVars({ fill, text, accent, tag }: Palette): Record<string, string> {
  const base = baseOf(fill);
  const soft = mix(base, accent, 0.14);
  const dark = luminance(base) < 0.2;
  const danger = dark ? "#ffa8a3" : "#b42318";
  const leaf = dark ? "#a5e6c1" : "#155c38";
  // Akcent jako kolor linku tylko wtedy, gdy da się go przeczytać. Inaczej link ma kolor tekstu.
  const linkOn = (background: string) => (contrast(accent, background) >= 4.5 ? accent : text);
  return {
    "--color-surface": base,
    "--color-mist": mix(base, text, 0.05),
    "--color-lilac": soft,
    "--color-ink": text,
    "--color-logo": text,
    "--color-ink-soft": mix(text, base, 0.12),
    "--color-dim": mix(text, base, 0.25),
    "--color-link": linkOn(base),
    "--color-link-deep": linkOn(soft),
    "--color-line": mix(base, text, 0.16),
    "--color-edge": mix(base, text, 0.5),
    "--color-violet": accent,
    "--color-violet-deep": mix(accent, luminance(accent) > 0.5 ? "#000000" : base, 0.15),
    "--color-on-violet": readableOn(accent),
    "--color-tag": tag,
    "--color-on-tag": readableOn(tag),
    "--color-danger": danger,
    "--color-danger-soft": mix(base, danger, 0.12),
    "--color-leaf": mix(base, leaf, 0.15),
    "--color-leaf-deep": leaf,
    colorScheme: dark ? "dark" : "light",
  };
}

export function pageVars(t: PageTheme): Record<string, string> {
  const r = t.radius;
  return {
    ...colorVars({ fill: t.background, text: t.text, accent: t.accent, tag: t.tag }),
    "--font-display": FONTS[t.font].css,
    fontFamily: FONTS[t.font].css,
    "--radius-lg": `${r * 0.6}px`,
    "--radius-xl": `${r * 0.75}px`,
    "--radius-2xl": `${r}px`,
    "--radius-3xl": `${r * 1.5}px`,
    background: fillCss(t.background),
  };
}

/** Tło sekcji: wybrane albo, dla karty i pasa bez wyboru, delikatny odcień akcentu. */
export function blockFill(b: Block, t: PageTheme): Fill | null {
  if (b.frame === "none") return null;
  return b.fill ?? { type: "solid", color: mix(baseOf(t.background), t.accent, 0.14) };
}

/** Kolor napisów w sekcji. Bez własnego wyboru: kolor strony, a gdy nie widać go na tle sekcji, ciemny lub biały. */
export function blockText(b: Block, t: PageTheme) {
  if (b.text) return b.text;
  const fill = blockFill(b, t) ?? t.background;
  return isReadable(t.text, fill) ? t.text : readableOn(...fillColors(fill));
}

export function blockVars(b: Block, t: PageTheme): Record<string, string> | undefined {
  const fill = blockFill(b, t);
  if (!fill && !b.text) return undefined;
  const vars = colorVars({ fill: fill ?? t.background, text: blockText(b, t), accent: t.accent, tag: t.tag });
  return fill ? { ...vars, background: fillCss(fill) } : vars;
}

export const PALETTES: { name: string; theme: Pick<PageTheme, "background" | "text" | "accent" | "tag"> }[] = [
  {
    name: "Briefkit",
    theme: { background: { type: "solid", color: "#ffffff" }, text: "#21123f", accent: "#5b34f2", tag: "#ffcf33" },
  },
  {
    name: "Noc",
    theme: {
      background: { type: "gradient", from: "#1a1030", to: "#33205e", angle: 160 },
      text: "#f5f0ff",
      accent: "#b39bff",
      tag: "#ffcf33",
    },
  },
  {
    name: "Morze",
    theme: {
      background: { type: "gradient", from: "#e3f6fb", to: "#d5e4ff", angle: 145 },
      text: "#0c2b45",
      accent: "#0a62a8",
      tag: "#ffd166",
    },
  },
  {
    name: "Malina",
    theme: {
      background: { type: "gradient", from: "#fff0f5", to: "#ffdbe6", angle: 170 },
      text: "#4a0d2b",
      accent: "#b5175a",
      tag: "#ffffff",
    },
  },
  {
    name: "Las",
    theme: { background: { type: "solid", color: "#12332a" }, text: "#edf7ef", accent: "#9ee6b0", tag: "#f6e27a" },
  },
  {
    name: "Czerń i biel",
    theme: { background: { type: "solid", color: "#ffffff" }, text: "#000000", accent: "#000000", tag: "#ffe100" },
  },
];
