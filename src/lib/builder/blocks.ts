import {
  MAX_BLOCKS,
  SINGLE,
  type Block,
  type BlockProps,
  type BlockStyle,
  type BlockType,
  type Layout,
  type PageTheme,
} from "./schema";

const STYLE: BlockStyle = { span: "full", space: "m", align: "left", frame: "none", fill: null, text: null };

const DEFAULTS: BlockProps = {
  hero: {
    photo: true,
    shape: "circle",
    photoSize: "m",
    arrange: "left",
    nameSize: "l",
    place: true,
    bio: true,
    categories: true,
    button: "Napisz do mnie",
  },
  stats: { title: "Statystyki", variant: "list", audience: true },
  offers: { title: "Oferta", variant: "list" },
  portfolio: { title: "Portfolio", columns: "3" },
  contact: {},
  text: { title: "Nowy tekst", body: "Kliknij i napisz coś od siebie.", size: "m" },
  button: { label: "Zobacz więcej", url: "", variant: "fill", wide: false },
  links: {
    title: "Moje linki",
    items: [{ label: "Mój Instagram", url: "https://www.instagram.com/" }],
    variant: "buttons",
  },
  image: { url: "", alt: "", link: "", ratio: "auto" },
  quote: { body: "Tu wklej opinię marki, z którą współpracujesz.", author: "Imię i firma" },
  numbers: {
    title: "",
    items: [
      { value: "12", label: "współprac" },
      { value: "3 dni", label: "na przygotowanie rolki" },
    ],
  },
  faq: { title: "Pytania marek", items: [{ value: "Jak szybko odpisujesz?", label: "Zwykle tego samego dnia." }] },
  divider: { line: true },
};

export const DEFAULT_THEME: PageTheme = {
  background: { type: "solid", color: "#ffffff" },
  text: "#21123f",
  accent: "#5b34f2",
  tag: "#ffcf33",
  font: "kitly",
  radius: 16,
  width: "wide",
};

export const newId = () => crypto.randomUUID().slice(0, 8);

type Extra<T extends BlockType> = { style?: Partial<BlockStyle>; props?: Partial<BlockProps[T]>; id?: string };

export function makeBlock<T extends BlockType>(type: T, { style, props, id = newId() }: Extra<T> = {}): Block {
  return { id, type, ...STYLE, ...style, props: { ...structuredClone(DEFAULTS[type]), ...props } } as Block;
}

const solid = (color: string) => ({ type: "solid", color }) as const;

/** Punkt wyjścia: gotowy szablon rozłożony na sekcje, które można dowolnie zmieniać. */
export function starterLayout(from: string): Layout {
  const common = () => [makeBlock("offers"), makeBlock("portfolio"), makeBlock("contact")];
  if (from === "minimal") {
    return {
      version: 1,
      theme: { ...DEFAULT_THEME, width: "narrow" },
      blocks: [makeBlock("hero", { props: { photoSize: "s", nameSize: "m" } }), makeBlock("stats"), ...common()],
    };
  }
  if (from === "kolumna") {
    return {
      version: 1,
      theme: DEFAULT_THEME,
      blocks: [
        makeBlock("hero", {
          style: { frame: "band", fill: solid("#21123f"), space: "l" },
          props: { arrange: "right", photoSize: "l", nameSize: "xl" },
        }),
        makeBlock("stats", { style: { frame: "band", fill: solid("#ffcf33") }, props: { title: "", variant: "big" } }),
        makeBlock("offers"),
        makeBlock("portfolio", { props: { columns: "4" } }),
        makeBlock("contact"),
      ],
    };
  }
  return {
    version: 1,
    theme: DEFAULT_THEME,
    blocks: [
      makeBlock("hero", {
        style: { span: "half", frame: "card" },
        props: { arrange: "column" },
      }),
      makeBlock("stats", { style: { span: "half" } }),
      ...common(),
    ],
  };
}

/** Dzieli sekcje na wiersze: dwie kolejne połówki stoją obok siebie, reszta zajmuje cały wiersz. */
export function toRows(blocks: Block[]): Block[][] {
  const rows: Block[][] = [];
  for (const b of blocks) {
    const last = rows.at(-1);
    if (b.span === "half" && last?.length === 1 && last[0].span === "half") last.push(b);
    else rows.push([b]);
  }
  return rows;
}

export function canAdd(blocks: Block[], type: BlockType) {
  return blocks.length < MAX_BLOCKS && !(SINGLE.includes(type) && blocks.some((b) => b.type === type));
}
