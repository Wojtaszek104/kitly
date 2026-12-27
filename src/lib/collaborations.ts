import { compactNumber } from "./format";

export const ITEM_KINDS = [
  { id: "reel", label: "Rolka na Instagramie", plural: "Rolki na Instagramie" },
  { id: "story", label: "Stories", plural: "Stories" },
  { id: "post", label: "Post", plural: "Posty" },
  { id: "tiktok", label: "Film na TikToku", plural: "Filmy na TikToku" },
  { id: "youtube", label: "Film na YouTube", plural: "Filmy na YouTube" },
] as const;

export type ItemKind = (typeof ITEM_KINDS)[number]["id"];

export const STATUS = {
  invited: { label: "Czeka na twórcę", tone: "tag" },
  active: { label: "Trwa", tone: "lilac" },
  declined: { label: "Odrzucona", tone: "muted" },
  done: { label: "Zakończona", tone: "leaf" },
} as const;

export type CollaborationItem = {
  id: string;
  kind: ItemKind;
  url: string | null;
  views: number | null;
  updated_at: string | null;
  sort: number;
};

export type Collaboration = {
  id: string;
  company_name: string;
  creator_name: string;
  creator_handle: string;
  client_name: string | null;
  title: string;
  price_pln: number | null;
  due_date: string | null;
  status: keyof typeof STATUS;
  created_at: string;
  collaboration_items: CollaborationItem[];
};

export const COLLABORATION_SELECT = `id, company_name, creator_name, creator_handle, client_name, title, price_pln,
  due_date, status, created_at, collaboration_items (id, kind, url, views, updated_at, sort)`;

export const itemLabel = (kind: ItemKind) => ITEM_KINDS.find((k) => k.id === kind)?.label ?? kind;

/** Stories nie mają trwałego linku, więc samo podanie wyświetleń też oznacza publikację. */
export const isPublished = (i: CollaborationItem) => i.url !== null || i.views !== null;

/** Wynik jednej lub wielu współprac. Zaproszenia i odrzucone się nie liczą. */
export function summarize(list: Collaboration[]) {
  const counted = list.filter((c) => c.status === "active" || c.status === "done");
  const items = counted.flatMap((c) => c.collaboration_items);
  const viewsOf = (c: Collaboration) => c.collaboration_items.reduce((sum, i) => sum + (i.views ?? 0), 0);
  // Koszt 1000 wyświetleń tylko z tych współprac, które mają i cenę, i wyniki.
  const priced = counted.filter((c) => c.price_pln && viewsOf(c) > 0);
  const pricedViews = priced.reduce((sum, c) => sum + viewsOf(c), 0);
  return {
    views: items.reduce((sum, i) => sum + (i.views ?? 0), 0),
    published: items.filter(isPublished).length,
    total: items.length,
    spent: counted.reduce((sum, c) => sum + (c.price_pln ?? 0), 0),
    cpm: pricedViews ? (priced.reduce((sum, c) => sum + (c.price_pln ?? 0), 0) / pricedViews) * 1000 : null,
  };
}

const zl = (n: number, digits = 0) =>
  `${new Intl.NumberFormat("pl-PL", { maximumFractionDigits: digits }).format(n)} zł`;

export function resultStats(list: Collaboration[]): [string, string][] {
  const s = summarize(list);
  return [
    ["Wyświetlenia", s.views ? compactNumber(s.views) : "0"],
    ["Opublikowane", `${s.published} z ${s.total}`],
    ["Wartość współprac", zl(s.spent)],
    ["Koszt 1000 wyświetleń", s.cpm === null ? "brak danych" : zl(s.cpm, 2)],
  ];
}

export const priceLabel = (price: number | null) =>
  price === null ? "do ustalenia" : price === 0 ? "barter" : zl(price);

export const dateLabel = (iso: string) =>
  new Date(iso).toLocaleDateString("pl-PL", {
    timeZone: "Europe/Warsaw",
    day: "numeric",
    month: "long",
    year: "numeric",
  });
