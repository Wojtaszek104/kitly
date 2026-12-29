"use client";

import { Alert } from "@/components/ui/alert";
import { Choice, Range, Toggle } from "@/components/ui/controls";
import type { EditorAction } from "@/lib/builder/editor-state";
import { FONTS, type Block, type PageTheme } from "@/lib/builder/schema";
import { blockFill, blockText, fillCss, isReadable, PALETTES } from "@/lib/builder/theme";
import { contrast } from "@/lib/color";
import { cx } from "@/lib/cx";
import { ColorInput, FieldControl, FillInput, Swatch } from "./controls";
import { BLOCKS, type FieldDef } from "./fields";

type Dispatch = (action: EditorAction) => void;

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-b border-line px-5 py-5 last:border-0">
      <h3 className="font-display text-base font-extrabold">{title}</h3>
      {children}
    </section>
  );
}

function Unreadable({ show }: { show: boolean }) {
  return <Alert tone="notice">{show && "Napisy słabo widać na tym tle. Wybierz mocniejszy kontrast."}</Alert>;
}

export function BlockInspector({
  block: b,
  theme,
  userId,
  dispatch,
}: {
  block: Block;
  theme: PageTheme;
  userId: string;
  dispatch: Dispatch;
}) {
  const { fields } = BLOCKS[b.type];
  const props = b.props as Record<string, unknown>;
  const style = (patch: Extract<EditorAction, { type: "style" }>["patch"]) =>
    dispatch({ type: "style", id: b.id, patch });
  const fill = blockFill(b, theme);

  return (
    <>
      <Group title="Treść">
        {fields.length === 0 && (
          <p className="text-sm text-ink-soft">
            Formularz jest taki sam na każdym profilu. Możesz zmienić jego kolory i miejsce.
          </p>
        )}
        {(fields as FieldDef[]).map((def) => (
          <FieldControl
            key={`${b.id}-${def.key}`}
            def={def}
            value={props[def.key]}
            userId={userId}
            onChange={(value) => dispatch({ type: "props", id: b.id, patch: { [def.key]: value } })}
          />
        ))}
      </Group>
      <Group title="Układ">
        <Choice
          label="Szerokość"
          value={b.span}
          options={[
            ["full", "Cały wiersz"],
            ["half", "Połowa"],
          ]}
          onChange={(span) => style({ span })}
        />
        <Choice
          label="Wyrównanie"
          value={b.align}
          options={[
            ["left", "Do lewej"],
            ["center", "Do środka"],
          ]}
          onChange={(align) => style({ align })}
        />
        <Choice
          label="Odstępy"
          value={b.space}
          options={[
            ["s", "Małe"],
            ["m", "Średnie"],
            ["l", "Duże"],
          ]}
          onChange={(space) => style({ space })}
        />
      </Group>
      <Group title="Kolory">
        <Choice
          label="Tło sekcji"
          value={b.frame}
          options={[
            ["none", "Brak"],
            ["card", "Karta"],
            ["band", "Pas"],
          ]}
          onChange={(frame) => style({ frame })}
        />
        {fill && <FillInput label="Rodzaj tła" value={fill} onChange={(next) => style({ fill: next })} />}
        <Toggle
          label="Własny kolor napisów"
          value={b.text !== null}
          onChange={(on) => style({ text: on ? blockText(b, theme) : null })}
        />
        {b.text && <ColorInput label="Kolor napisów" value={b.text} onChange={(text) => style({ text })} />}
        <Unreadable show={!isReadable(blockText(b, theme), fill ?? theme.background)} />
      </Group>
    </>
  );
}

export function PageInspector({ theme: t, dispatch }: { theme: PageTheme; dispatch: Dispatch }) {
  const set = (patch: Partial<PageTheme>) => dispatch({ type: "theme", patch });
  return (
    <>
      <Group title="Gotowe zestawy kolorów">
        <ul className="grid grid-cols-2 gap-2">
          {PALETTES.map(({ name, theme }) => {
            const active = t.accent === theme.accent && fillCss(t.background) === fillCss(theme.background);
            return (
              <li key={name}>
                <button
                  type="button"
                  aria-pressed={active}
                  onClick={() => set(theme)}
                  className={cx(
                    "flex min-h-12 w-full cursor-pointer items-center gap-2 rounded-xl border px-2 text-left text-sm font-bold transition-colors",
                    active ? "border-violet bg-lilac" : "border-line hover:border-edge",
                  )}
                >
                  <span className="flex -space-x-3">
                    <Swatch background={fillCss(theme.background)} active={active} />
                    <Swatch background={theme.accent} active={active} />
                  </span>
                  {name}
                </button>
              </li>
            );
          })}
        </ul>
      </Group>
      <Group title="Kolory strony">
        <FillInput label="Tło" value={t.background} onChange={(background) => set({ background })} />
        <ColorInput label="Napisy" value={t.text} onChange={(text) => set({ text })} />
        <ColorInput label="Przyciski i akcenty" value={t.accent} onChange={(accent) => set({ accent })} />
        <ColorInput label="Metka z ceną" value={t.tag} onChange={(tag) => set({ tag })} />
        <Unreadable show={!isReadable(t.text, t.background)} />
        <Alert tone="notice">
          {t.background.type === "solid" &&
            contrast(t.accent, t.background.color) < 1.5 &&
            "Przyciski zlewają się z tłem strony."}
        </Alert>
      </Group>
      <Group title="Styl">
        <fieldset>
          <legend className="mb-1.5 text-sm font-bold text-ink-soft">Czcionka</legend>
          <div className="grid gap-2">
            {(Object.keys(FONTS) as (keyof typeof FONTS)[]).map((id) => (
              <label
                key={id}
                className="flex min-h-12 cursor-pointer items-center rounded-xl border border-line px-4 text-lg font-bold hover:border-edge has-checked:border-violet has-checked:bg-lilac has-focus-visible:outline-3 has-focus-visible:outline-violet"
                style={{ fontFamily: FONTS[id].css }}
              >
                <input
                  type="radio"
                  name="font"
                  checked={t.font === id}
                  onChange={() => set({ font: id })}
                  className="sr-only"
                />
                {FONTS[id].label}
              </label>
            ))}
          </div>
        </fieldset>
        <Range
          label="Zaokrąglenie rogów"
          value={t.radius}
          min={0}
          max={32}
          unit=" px"
          onChange={(radius) => set({ radius })}
        />
        <Choice
          label="Szerokość strony"
          value={t.width}
          options={[
            ["narrow", "Wąska"],
            ["normal", "Średnia"],
            ["wide", "Szeroka"],
          ]}
          onChange={(width) => set({ width })}
        />
      </Group>
    </>
  );
}
