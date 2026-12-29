import { describe, expect, it } from "vitest";
import { contrast } from "@/lib/color";
import { TEMPLATES } from "@/lib/templates";
import { canAdd, DEFAULT_THEME, makeBlock, starterLayout, toRows } from "./blocks";
import { editorReducer, initEditor, type EditorAction, type EditorState } from "./editor-state";
import { layoutSchema, parseLayout, type BlockType, type Layout } from "./schema";
import { blockText, colorVars, fillColors, isReadable, PALETTES } from "./theme";

const layoutOf = (...types: BlockType[]): Layout => ({
  version: 1,
  theme: DEFAULT_THEME,
  blocks: types.map((t, i) => makeBlock(t, { id: `${t}-${i}` })),
});
const run = (start: EditorState, ...actions: EditorAction[]) => actions.reduce(editorReducer, start);
const ids = (s: EditorState) => s.layout.blocks.map((b) => b.id);

describe("zapisany układ", () => {
  it.each(TEMPLATES.map((t) => t.id))("szablon %s rozłożony na sekcje jest poprawny", (id) => {
    expect(layoutSchema.safeParse(starterLayout(id)).error).toBeUndefined();
  });

  it("każda nowa sekcja ma poprawne wartości startowe", () => {
    const all: BlockType[] = [
      "hero",
      "stats",
      "offers",
      "portfolio",
      "contact",
      "text",
      "button",
      "links",
      "image",
      "quote",
      "numbers",
      "faq",
      "divider",
    ];
    expect(layoutSchema.safeParse(layoutOf(...all)).error).toBeUndefined();
  });

  it.each([
    ["skrypt w linku", { url: "javascript:alert(1)" }],
    ["dane w linku", { url: "data:text/html,<script>" }],
  ])("odrzuca %s", (_, props) => {
    const layout = layoutOf("button");
    Object.assign(layout.blocks[0].props, props);
    expect(parseLayout(layout)).toBeNull();
  });

  it("odrzuca własny CSS w kolorze", () => {
    const attack = "#ffffff;background:url(https://zle.pl)";
    expect(parseLayout({ ...layoutOf(), theme: { ...DEFAULT_THEME, text: attack } })).toBeNull();
    expect(
      parseLayout({ ...layoutOf(), theme: { ...DEFAULT_THEME, background: { type: "solid", color: attack } } }),
    ).toBeNull();
  });

  it("odrzuca nieznaną sekcję, drugi nagłówek i powtórzone id", () => {
    expect(parseLayout({ ...layoutOf(), blocks: [{ ...makeBlock("text"), type: "html" }] })).toBeNull();
    expect(parseLayout(layoutOf("hero", "hero"))).toBeNull();
    const twin = makeBlock("text", { id: "a" });
    expect(parseLayout({ ...layoutOf(), blocks: [twin, twin] })).toBeNull();
  });

  it("pustą lub uszkodzoną wartość traktuje jak brak układu", () => {
    for (const v of [null, undefined, {}, "tekst", { version: 2 }]) expect(parseLayout(v)).toBeNull();
  });
});

describe("kolory", () => {
  it.each(PALETTES.map((p) => [p.name, p.theme] as const))("zestaw %s jest czytelny", (_, t) => {
    expect(isReadable(t.text, t.background)).toBe(true);
    const vars = colorVars({ fill: t.background, text: t.text, accent: t.accent, tag: t.tag });
    expect(contrast(vars["--color-on-violet"], t.accent)).toBeGreaterThanOrEqual(4.5);
    expect(contrast(vars["--color-on-tag"], t.tag)).toBeGreaterThanOrEqual(4.5);
    for (const name of ["ink-soft", "dim", "link"]) {
      expect(contrast(vars[`--color-${name}`], vars["--color-surface"])).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("na ciemnym tle sekcji napisy same robią się jasne", () => {
    const dark = makeBlock("text", { style: { frame: "band", fill: { type: "solid", color: "#111133" } } });
    expect(blockText(dark, DEFAULT_THEME)).toBe("#ffffff");
    expect(blockText({ ...dark, text: "#ff0000" }, DEFAULT_THEME)).toBe("#ff0000");
    expect(blockText(makeBlock("text"), DEFAULT_THEME)).toBe(DEFAULT_THEME.text);
  });

  it("czytelność na gradiencie sprawdza na obu końcach", () => {
    const fill = { type: "gradient", from: "#ffffff", to: "#000000", angle: 90 } as const;
    expect(fillColors(fill)).toHaveLength(3);
    expect(isReadable("#000000", fill)).toBe(false);
  });
});

describe("wiersze", () => {
  it("łączy w pary tylko sąsiednie połówki", () => {
    const half = (id: string) => makeBlock("text", { id, style: { span: "half" } });
    const full = makeBlock("text", { id: "f" });
    const rows = (list: Parameters<typeof toRows>[0]) => toRows(list).map((r) => r.map((b) => b.id).join("+"));
    expect(rows([half("a"), half("b"), half("c"), full, half("d")])).toEqual(["a+b", "c", "f", "d"]);
  });
});

describe("edytor", () => {
  const start = () => initEditor(layoutOf("hero", "stats", "offers"));

  it("dodaje sekcję we wskazanym miejscu i ją zaznacza", () => {
    const s = run(start(), { type: "add", block: "text", index: 1 });
    expect(s.layout.blocks.map((b) => b.type)).toEqual(["hero", "text", "stats", "offers"]);
    expect(s.selected).toBe(s.layout.blocks[1].id);
  });

  it("nie doda drugiego nagłówka ani go nie powieli", () => {
    const s = start();
    expect(canAdd(s.layout.blocks, "hero")).toBe(false);
    expect(run(s, { type: "add", block: "hero", index: 0 })).toBe(s);
    expect(run(s, { type: "duplicate", id: "hero-0" })).toBe(s);
  });

  it.each([
    [3, ["stats-1", "offers-2", "hero-0"]],
    [2, ["stats-1", "hero-0", "offers-2"]],
    [1, ["hero-0", "stats-1", "offers-2"]],
    [0, ["hero-0", "stats-1", "offers-2"]],
  ])("przenosi pierwszą sekcję przed pozycję %i", (index, expected) => {
    expect(ids(run(start(), { type: "move", id: "hero-0", index }))).toEqual(expected);
  });

  it("przenosi sekcję w górę", () => {
    expect(ids(run(start(), { type: "move", id: "offers-2", index: 0 }))).toEqual(["offers-2", "hero-0", "stats-1"]);
  });

  it("cofa i ponawia, a pisanie w jednym polu to jeden krok", () => {
    const typed = run(
      start(),
      ...["O", "Of", "Ofe"].map((title) => ({ type: "props", id: "stats-1", patch: { title } }) as const),
      { type: "style", id: "stats-1", patch: { align: "center" } },
    );
    expect(typed.past).toHaveLength(2);
    const back = run(typed, { type: "undo" }, { type: "undo" });
    expect(back.layout).toEqual(start().layout);
    expect(run(back, { type: "redo" }).layout.blocks[1].props).toMatchObject({ title: "Ofe" });
    expect(run(back, { type: "undo" })).toBe(back);
  });

  it("nowa zmiana po cofnięciu kasuje ponawianie", () => {
    const s = run(start(), { type: "remove", id: "hero-0" }, { type: "undo" }, { type: "remove", id: "stats-1" });
    expect(s.future).toEqual([]);
    expect(ids(s)).toEqual(["hero-0", "offers-2"]);
  });

  it("po cofnięciu dodania nie zostaje zaznaczenie nieistniejącej sekcji", () => {
    expect(run(start(), { type: "add", block: "text", index: 0 }, { type: "undo" }).selected).toBeNull();
  });
});
