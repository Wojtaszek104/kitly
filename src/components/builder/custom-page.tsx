import "@fontsource-variable/nunito/index.css";
import "@fontsource-variable/playfair-display/index.css";
import "@fontsource-variable/unbounded/index.css";
import { Logo } from "@/components/brand/logo";
import { toRows } from "@/lib/builder/blocks";
import { WIDTHS, type Block, type Layout } from "@/lib/builder/schema";
import { blockVars, pageVars } from "@/lib/builder/theme";
import { cx } from "@/lib/cx";
import type { ProfileView } from "@/lib/profile";
import { BlockView } from "./block-view";

// Czcionki są tylko zadeklarowane. Przeglądarka pobiera plik dopiero wtedy, gdy strona jej używa.

const SPACE = { s: "py-3 @3xl:py-4", m: "py-6 @3xl:py-9", l: "py-10 @3xl:py-16" };
const BAND = { s: "py-6 @3xl:py-8", m: "py-10 @3xl:py-14", l: "py-14 @3xl:py-24" };

type Props = {
  layout: Layout;
  p: ProfileView;
  contact: React.ReactNode;
  editing?: boolean;
  /** Konfigurator owija każdą sekcję ramką do klikania i przeciągania. */
  wrap?: (block: Block, content: React.ReactNode, className: string) => React.ReactNode;
};

const plain: NonNullable<Props["wrap"]> = (block, content, className) => (
  <div key={block.id} className={className}>
    {content}
  </div>
);

/** Strona zbudowana w konfiguratorze. Ten sam komponent rysuje profil i podgląd w edytorze. */
export function CustomPage({ layout, p, contact, editing = false, wrap = plain }: Props) {
  const { theme, blocks } = layout;
  const data = { p, contact, editing, hasContact: blocks.some((b) => b.type === "contact") };
  const inner = { maxWidth: WIDTHS[theme.width] };

  const section = (b: Block, half = false) => {
    // Pas na całą szerokość nie ma sensu w połówce wiersza, więc zachowuje się tam jak karta.
    const card = b.frame === "card" || (b.frame === "band" && half);
    const body = (
      <div className={cx("flex min-w-0 flex-col gap-6", b.align === "center" && "text-center")}>
        <BlockView block={b} data={data} />
      </div>
    );
    return wrap(
      b,
      b.frame === "band" && !half ? (
        <div className={cx("text-ink", BAND[b.space])} style={blockVars(b, theme)}>
          <div className="mx-auto w-full px-5" style={inner}>
            {body}
          </div>
        </div>
      ) : (
        <div className={cx("mx-auto h-full w-full", !half && "px-5", SPACE[b.space])} style={half ? undefined : inner}>
          <div className={cx("h-full text-ink", card && "rounded-3xl p-6 @3xl:p-9")} style={blockVars(b, theme)}>
            {body}
          </div>
        </div>
      ),
      "relative min-w-0",
    );
  };

  return (
    <div className="@container min-h-dvh text-ink" style={pageVars(theme)}>
      {!blocks.some((b) => b.type === "hero") && <h1 className="sr-only">{p.name}</h1>}
      {toRows(blocks).map((row) =>
        row[0].span === "half" ? (
          <div key={row[0].id} className="mx-auto grid w-full gap-x-8 px-5 @3xl:grid-cols-2" style={inner}>
            {row.map((b) => section(b, true))}
          </div>
        ) : (
          section(row[0])
        ),
      )}
      <footer className="mx-auto w-full px-5" style={inner}>
        <div className="mt-8 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line py-8 text-ink-soft">
          <Logo />
          <span>Profil dla marek</span>
        </div>
      </footer>
    </div>
  );
}
