import { z } from "zod";

// Układ strony z konfiguratora. Zapisujemy go jako JSON i sprawdzamy tym schematem przy zapisie ORAZ przy wyświetlaniu,
// więc do profilu nie trafi nic spoza listy: ani skrypt w linku, ani własny CSS w kolorze.

const hex = z.string().regex(/^#[0-9a-fA-F]{6}$/, "Kolor musi mieć postać #a1b2c3.");
const url = z
  .string()
  .max(500)
  .regex(/^$|^(https?:\/\/|mailto:)\S+$/i, "Link musi zaczynać się od https://");
const text = (max: number) => z.string().max(max);

export const fillSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("solid"), color: hex }),
  z.object({ type: z.literal("gradient"), from: hex, to: hex, angle: z.number().int().min(0).max(360) }),
]);
export type Fill = z.infer<typeof fillSchema>;

export const FONTS = {
  // Identyfikator z pierwszej nazwy aplikacji. Jest zapisany w układach w bazie, więc zostaje.
  kitly: { label: "Red Hat Display", css: '"Red Hat Display Variable", Tahoma, Arial, sans-serif' },
  elegancka: { label: "Playfair Display", css: '"Playfair Display Variable", Georgia, serif' },
  miekka: { label: "Nunito", css: '"Nunito Variable", Tahoma, Arial, sans-serif' },
  mocna: { label: "Unbounded", css: '"Unbounded Variable", Tahoma, Arial, sans-serif' },
} as const;
export const WIDTHS = { narrow: "44rem", normal: "58rem", wide: "72rem" } as const;

export const themeSchema = z.object({
  background: fillSchema,
  text: hex,
  accent: hex,
  tag: hex,
  font: z.enum(["kitly", "elegancka", "miekka", "mocna"]),
  radius: z.number().int().min(0).max(32),
  width: z.enum(["narrow", "normal", "wide"]),
});
export type PageTheme = z.infer<typeof themeSchema>;

const link = z.object({ label: text(60), url });
const pair = z.object({ value: text(300), label: text(600) });

const PROPS = {
  hero: z.object({
    photo: z.boolean(),
    shape: z.enum(["circle", "rounded"]),
    photoSize: z.enum(["s", "m", "l"]),
    arrange: z.enum(["column", "left", "right"]),
    nameSize: z.enum(["m", "l", "xl"]),
    place: z.boolean(),
    bio: z.boolean(),
    categories: z.boolean(),
    button: text(40),
  }),
  stats: z.object({ title: text(80), variant: z.enum(["list", "big"]), audience: z.boolean() }),
  offers: z.object({ title: text(80), variant: z.enum(["list", "cards"]) }),
  portfolio: z.object({ title: text(80), columns: z.enum(["2", "3", "4"]) }),
  contact: z.object({}),
  text: z.object({ title: text(120), body: text(3000), size: z.enum(["m", "l", "xl"]) }),
  button: z.object({ label: text(60), url, variant: z.enum(["fill", "outline"]), wide: z.boolean() }),
  links: z.object({ title: text(80), items: z.array(link).max(12), variant: z.enum(["buttons", "list"]) }),
  image: z.object({
    url: z
      .string()
      .max(600)
      .regex(/^$|^https?:\/\/\S+$/i),
    alt: text(200),
    link: url,
    ratio: z.enum(["auto", "square", "portrait", "wide"]),
  }),
  quote: z.object({ body: text(500), author: text(100) }),
  numbers: z.object({ title: text(80), items: z.array(pair).max(8) }),
  faq: z.object({ title: text(80), items: z.array(pair).max(12) }),
  divider: z.object({ line: z.boolean() }),
};
export type BlockType = keyof typeof PROPS;
export type BlockProps = { [T in BlockType]: z.infer<(typeof PROPS)[T]> };

const common = {
  id: z.string().regex(/^[\w-]{1,40}$/),
  /** Dwie połówki obok siebie tworzą jeden wiersz. Na telefonie zawsze jedna pod drugą. */
  span: z.enum(["full", "half"]),
  space: z.enum(["s", "m", "l"]),
  align: z.enum(["left", "center"]),
  frame: z.enum(["none", "card", "band"]),
  fill: fillSchema.nullable(),
  text: hex.nullable(),
};
export type BlockStyle = Omit<z.infer<z.ZodObject<typeof common>>, "id">;

const block = <T extends BlockType>(type: T) => z.object({ ...common, type: z.literal(type), props: PROPS[type] });

export const blockSchema = z.discriminatedUnion("type", [
  block("hero"),
  block("stats"),
  block("offers"),
  block("portfolio"),
  block("contact"),
  block("text"),
  block("button"),
  block("links"),
  block("image"),
  block("quote"),
  block("numbers"),
  block("faq"),
  block("divider"),
]);
export type Block = z.infer<typeof blockSchema>;

export const MAX_BLOCKS = 40;
/** Sekcje, które mają sens tylko raz na stronie. */
export const SINGLE: BlockType[] = ["hero", "contact"];

export const layoutSchema = z.object({
  version: z.literal(1),
  theme: themeSchema,
  blocks: z
    .array(blockSchema)
    .max(MAX_BLOCKS, `Strona może mieć do ${MAX_BLOCKS} sekcji.`)
    .refine((list) => new Set(list.map((b) => b.id)).size === list.length, "Sekcje mają powtórzone id.")
    .refine(
      (list) => SINGLE.every((t) => list.filter((b) => b.type === t).length <= 1),
      "Nagłówek i kontakt mogą być tylko raz.",
    ),
});
export type Layout = z.infer<typeof layoutSchema>;

/** Układ z bazy albo null, gdy go nie ma lub jest uszkodzony. */
export function parseLayout(value: unknown): Layout | null {
  const parsed = layoutSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}
