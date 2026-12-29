import {
  AlignLeft,
  ChartColumn,
  CircleHelp,
  Hash,
  Image as ImageIcon,
  Images,
  Link2,
  Mail,
  Minus,
  Quote,
  RectangleHorizontal,
  Tags,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import type { BlockProps, BlockType } from "@/lib/builder/schema";

export type FieldDef =
  | { kind: "text" | "area" | "url"; key: string; label: string; max: number; hint?: string; placeholder?: string }
  | { kind: "toggle" | "image"; key: string; label: string }
  | { kind: "choice"; key: string; label: string; options: [value: string, label: string][] }
  | {
      kind: "items";
      key: string;
      label: string;
      add: string;
      max: number;
      fields: ItemField[];
      empty: Record<string, string>;
    };
export type ItemField = {
  key: string;
  label: string;
  max: number;
  url?: boolean;
  area?: boolean;
  placeholder?: string;
};

type Meta<T extends BlockType> = {
  label: string;
  hint: string;
  icon: LucideIcon;
  group: "profile" | "own";
  fields: (FieldDef & { key: keyof BlockProps[T] })[];
};

const title = { kind: "text", key: "title", label: "Tytuł", max: 80, hint: "Puste pole ukrywa tytuł." } as const;
const SML: [string, string][] = [
  ["s", "Małe"],
  ["m", "Średnie"],
  ["l", "Duże"],
];

/** Lista po lewej i formularz po prawej powstają z tego opisu. */
export const BLOCKS: { [T in BlockType]: Meta<T> } = {
  hero: {
    label: "Nagłówek",
    hint: "Zdjęcie, imię, bio",
    icon: UserRound,
    group: "profile",
    fields: [
      {
        kind: "choice",
        key: "arrange",
        label: "Zdjęcie",
        options: [
          ["left", "Po lewej"],
          ["column", "Nad tekstem"],
          ["right", "Po prawej"],
        ],
      },
      { kind: "toggle", key: "photo", label: "Pokaż zdjęcie" },
      { kind: "choice", key: "photoSize", label: "Rozmiar zdjęcia", options: SML },
      {
        kind: "choice",
        key: "shape",
        label: "Kształt zdjęcia",
        options: [
          ["circle", "Koło"],
          ["rounded", "Prostokąt"],
        ],
      },
      {
        kind: "choice",
        key: "nameSize",
        label: "Wielkość imienia",
        options: [
          ["m", "Średnia"],
          ["l", "Duża"],
          ["xl", "Ogromna"],
        ],
      },
      { kind: "toggle", key: "place", label: "Pokaż miasto" },
      { kind: "toggle", key: "bio", label: "Pokaż bio" },
      { kind: "toggle", key: "categories", label: "Pokaż kategorie" },
      {
        kind: "text",
        key: "button",
        label: "Napis na przycisku",
        max: 40,
        hint: "Prowadzi do kontaktu. Puste pole ukrywa przycisk.",
      },
    ],
  },
  stats: {
    label: "Statystyki",
    hint: "Liczby z platform",
    icon: ChartColumn,
    group: "profile",
    fields: [
      title,
      {
        kind: "choice",
        key: "variant",
        label: "Wygląd",
        options: [
          ["list", "Spokojny"],
          ["big", "Duże liczby"],
        ],
      },
      { kind: "toggle", key: "audience", label: "Pokaż, kim są odbiorcy" },
    ],
  },
  offers: {
    label: "Oferta",
    hint: "Pakiety z cenami",
    icon: Tags,
    group: "profile",
    fields: [
      title,
      {
        kind: "choice",
        key: "variant",
        label: "Wygląd",
        options: [
          ["list", "Lista"],
          ["cards", "Karty"],
        ],
      },
    ],
  },
  portfolio: {
    label: "Portfolio",
    hint: "Zdjęcia i rolki",
    icon: Images,
    group: "profile",
    fields: [
      title,
      {
        kind: "choice",
        key: "columns",
        label: "Kolumny na komputerze",
        options: [
          ["2", "2"],
          ["3", "3"],
          ["4", "4"],
        ],
      },
    ],
  },
  contact: { label: "Kontakt", hint: "Formularz dla marek", icon: Mail, group: "profile", fields: [] },
  text: {
    label: "Tekst",
    hint: "Tytuł i akapit",
    icon: AlignLeft,
    group: "own",
    fields: [
      { kind: "text", key: "title", label: "Tytuł", max: 120, hint: "Puste pole ukrywa tytuł." },
      { kind: "area", key: "body", label: "Treść", max: 3000 },
      {
        kind: "choice",
        key: "size",
        label: "Wielkość liter",
        options: SML.map(([, l], i) => [["m", "l", "xl"][i], l]),
      },
    ],
  },
  button: {
    label: "Przycisk",
    hint: "Jeden mocny link",
    icon: RectangleHorizontal,
    group: "own",
    fields: [
      { kind: "text", key: "label", label: "Napis", max: 60 },
      { kind: "url", key: "url", label: "Link", max: 500, placeholder: "https://" },
      {
        kind: "choice",
        key: "variant",
        label: "Wygląd",
        options: [
          ["fill", "Pełny"],
          ["outline", "Obrys"],
        ],
      },
      { kind: "toggle", key: "wide", label: "Na całą szerokość" },
    ],
  },
  links: {
    label: "Lista linków",
    hint: "Sklep, blog, kanały",
    icon: Link2,
    group: "own",
    fields: [
      title,
      {
        kind: "choice",
        key: "variant",
        label: "Wygląd",
        options: [
          ["buttons", "Przyciski"],
          ["list", "Lista"],
        ],
      },
      {
        kind: "items",
        key: "items",
        label: "Linki",
        add: "Dodaj link",
        max: 12,
        empty: { label: "", url: "" },
        fields: [
          { key: "label", label: "Napis", max: 60, placeholder: "Mój sklep" },
          { key: "url", label: "Adres", max: 500, url: true, placeholder: "https://" },
        ],
      },
    ],
  },
  image: {
    label: "Zdjęcie",
    hint: "Własna grafika",
    icon: ImageIcon,
    group: "own",
    fields: [
      { kind: "image", key: "url", label: "Zdjęcie" },
      {
        kind: "choice",
        key: "ratio",
        label: "Proporcje",
        options: [
          ["auto", "Oryginał"],
          ["square", "Kwadrat"],
          ["portrait", "Pion"],
          ["wide", "Poziom"],
        ],
      },
      { kind: "text", key: "alt", label: "Opis zdjęcia", max: 200, hint: "Dla osób, które go nie widzą." },
      { kind: "url", key: "link", label: "Link po kliknięciu (opcjonalnie)", max: 500, placeholder: "https://" },
    ],
  },
  quote: {
    label: "Opinia",
    hint: "Cytat od marki",
    icon: Quote,
    group: "own",
    fields: [
      {
        kind: "area",
        key: "body",
        label: "Treść opinii",
        max: 500,
        hint: "Wklejaj tylko prawdziwe opinie, za zgodą autora.",
      },
      { kind: "text", key: "author", label: "Kto to powiedział", max: 100 },
    ],
  },
  numbers: {
    label: "Własne liczby",
    hint: "Np. 12 współprac",
    icon: Hash,
    group: "own",
    fields: [
      title,
      {
        kind: "items",
        key: "items",
        label: "Liczby",
        add: "Dodaj liczbę",
        max: 8,
        empty: { value: "", label: "" },
        fields: [
          { key: "value", label: "Liczba", max: 30, placeholder: "12" },
          { key: "label", label: "Podpis", max: 80, placeholder: "współprac" },
        ],
      },
    ],
  },
  faq: {
    label: "Pytania",
    hint: "Rozwijane odpowiedzi",
    icon: CircleHelp,
    group: "own",
    fields: [
      title,
      {
        kind: "items",
        key: "items",
        label: "Pytania",
        add: "Dodaj pytanie",
        max: 12,
        empty: { value: "", label: "" },
        fields: [
          { key: "value", label: "Pytanie", max: 300 },
          { key: "label", label: "Odpowiedź", max: 600, area: true },
        ],
      },
    ],
  },
  divider: {
    label: "Odstęp",
    hint: "Z linią lub bez",
    icon: Minus,
    group: "own",
    fields: [{ kind: "toggle", key: "line", label: "Pokaż linię" }],
  },
};

export const GROUPS = [
  { id: "profile", label: "Z Twojego profilu" },
  { id: "own", label: "Własne" },
] as const;
export const BLOCK_TYPES = Object.keys(BLOCKS) as BlockType[];
