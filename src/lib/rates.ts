// Wycena publikacji. Każda liczba ma źródło opisane w RATE_SOURCES i pokazane na stronie /kalkulator.
// Najważniejsze ograniczenie: to szacunki portali i agencji, a nie ceny z umów. Do kalibracji na cenach z ofert w briefkit.
//
// Zasady, których pilnują testy w rates.test.ts:
//  1. Więcej obserwujących albo wyświetleń nigdy nie obniża ceny.
//  2. Nie ma progów: minimalna zmiana danych daje minimalną zmianę ceny.
//  3. Tam, gdzie źródła nie podają cen (konta powyżej MAX_FOLLOWERS), nie zgadujemy.

type Point = readonly [followers: number, price: number];

/** Źródło nie podaje górnej granicy dla większych kont, więc wyceniamy je ręcznie. */
export const MAX_FOLLOWERS = 250_000;

export const PLATFORM_LABELS = { ig: "Instagram", tt: "TikTok", yt: "YouTube" } as const;
export type RatePlatform = keyof typeof PLATFORM_LABELS;

/**
 * cpm: ile kosztuje 1000 wyświetleń (KC Mobile, 2026).
 * bySize: typowa cena według wielkości konta. Punkty leżą na granicach przedziałów ze źródła, a gdy przedziały się
 * nie stykają (nano kończy się na 600 zł, mikro zaczyna od 800 zł), bierzemy środek (700 zł).
 * plays: ile razy liczą się podane wyświetlenia. W pakiecie 3 stories ktoś podaje wyświetlenia jednej relacji.
 */
export const FORMATS = [
  {
    id: "ig",
    platform: "ig",
    label: "Rolka na Instagramie",
    unit: "rolki",
    hours: 4,
    plays: 1,
    cpm: [30, 80],
    bySize: [
      [1_000, 250],
      [10_000, 700],
      [50_000, 2_350],
      [250_000, 8_250],
    ],
  },
  {
    id: "tt",
    platform: "tt",
    label: "Film na TikToku",
    unit: "filmu",
    hours: 3,
    plays: 1,
    cpm: [15, 50],
    bySize: [
      [1_000, 300],
      [10_000, 800],
      [50_000, 2_750],
      [250_000, 9_500],
    ],
  },
  {
    id: "yt",
    platform: "yt",
    label: "Wstawka w filmie na YouTube",
    unit: "filmu",
    hours: 5,
    plays: 1,
    cpm: [50, 120],
    bySize: [
      [1_000, 500],
      [10_000, 1_350],
      [50_000, 4_750],
      [250_000, 16_500],
    ],
  },
  {
    id: "st",
    platform: "ig",
    label: "Pakiet 3 stories",
    unit: "jednej relacji",
    hours: 1.5,
    plays: 3,
    cpm: [30, 80],
    bySize: [
      [1_000, 150],
      [10_000, 800],
      [50_000, 1_500],
      [200_000, 6_000],
    ],
  },
] as const satisfies {
  id: string;
  platform: RatePlatform;
  label: string;
  unit: string;
  hours: number;
  plays: number;
  cpm: readonly [number, number];
  bySize: readonly Point[];
}[];

export type FormatId = (typeof FORMATS)[number]["id"];

export const RIGHTS = [
  { id: "none", label: "Nie", extra: 0 },
  { id: "month", label: "Miesiąc", extra: 0.3 },
  { id: "quarter", label: "3 miesiące", extra: 0.5 },
  { id: "forever", label: "Rok i dłużej", extra: 1 },
] as const;
export const EXCLUSIVITY = [
  { id: "none", label: "Nie", extra: 0 },
  { id: "month", label: "Miesiąc", extra: 0.2 },
  { id: "quarter", label: "3 miesiące", extra: 0.35 },
  { id: "half", label: "Pół roku", extra: 0.5 },
] as const;
/** Reklama puszczana z konta twórcy, za każdy miesiąc. */
export const FROM_ACCOUNT = 0.25;

/** followers: null = nie podano, wtedy liczymy z samych wyświetleń (tak działa mały kalkulator na głównej). */
export type QuoteItem = { format: FormatId; count: number; views: number; followers: number | null };

export type QuoteInput = {
  items: QuoteItem[];
  /** Zaangażowanie w procentach, null = nie podano. */
  engagement: number | null;
  /** Koszt własnej pracy: poniżej tej kwoty twórca dopłaca do zlecenia. */
  hours: number;
  hourly: number;
  costs: number;
  rights: (typeof RIGHTS)[number]["id"];
  exclusivity: (typeof EXCLUSIVITY)[number]["id"];
  fromAccount: boolean;
};

export type Quote = {
  /** Same publikacje, bez dodatków. */
  base: { low: number; high: number; point: number };
  extras: { label: string; percent: number; amount: number }[];
  low: number;
  high: number;
  point: number;
  views: number;
  /** Koszt pracy i wydatków. */
  work: number;
  /** Rynek płaci za te wyświetlenia mniej niż kosztuje praca, więc cenę wyznacza praca. */
  workDecides: boolean;
};

const round10 = (n: number) => Math.round(n / 10) * 10;

/** Cena według wielkości konta: prosta w skali logarytmicznej między punktami, a na końcach z tym samym nachyleniem. */
export function priceBySize(points: readonly Point[], followers: number): number {
  const found = points.findIndex(([f]) => followers <= f);
  const i = Math.max(found === -1 ? points.length - 1 : found, 1);
  const [[f0, p0], [f1, p1]] = [points[i - 1], points[i]];
  return p0 * (p1 / p0) ** (Math.log(followers / f0) / Math.log(f1 / f0));
}

/** Zakres ceny jednej publikacji, zanim sprawdzimy koszt pracy. */
export function itemRange({ format, views, followers }: Omit<QuoteItem, "count">): [low: number, high: number] {
  const f = FORMATS.find((x) => x.id === format)!;
  const byViews = f.cpm.map((cpm) => ((views * f.plays) / 1000) * cpm);
  if (followers === null) return [byViews[0], byViews[1]];
  if (followers <= 0) return [0, 0];
  const size = priceBySize(f.bySize, followers);
  // Średnia geometryczna, a nie zwykła: gdy szacunki różnią się wielokrotnie, zwykła idzie prawie w całości za
  // większym. Konto z 250 tys. obserwujących i 6 tys. wyświetleń dostałoby wtedy cenę za obserwujących, którzy
  // nie oglądają.
  return [Math.sqrt(byViews[0] * size * 0.75), Math.sqrt(byViews[1] * size * 1.25)];
}

/** Wyświetlenia mocno odbiegają od wielkości konta. Cena jest wtedy mniej pewna i warto to powiedzieć. */
export function isUnusual({ format, views, followers }: Omit<QuoteItem, "count">) {
  if (!followers || views <= 0) return false;
  const ratio = views / followers;
  return ratio > 10 || ratio < (format === "st" ? 0.01 : 0.05);
}

/** 4,4% to średnia reklam w Polsce (Influ360) i środek widełek. Pozycja zmienia się płynnie, od 10% do 90%. */
const positionOf = (engagement: number | null) =>
  engagement === null ? 0.5 : Math.min(Math.max(engagement / 8.8, 0.1), 0.9);

export function quote(input: QuoteInput): Quote {
  let low = 0;
  let high = 0;
  let views = 0;
  for (const item of input.items) {
    const [a, b] = itemRange(item);
    low += a * item.count;
    high += b * item.count;
    views += item.views * item.count * FORMATS.find((f) => f.id === item.format)!.plays;
  }

  const work = Math.round(input.hours * input.hourly + input.costs);
  const market = low + (high - low) * positionOf(input.engagement);
  const base = {
    low: round10(Math.max(low, work)),
    high: round10(Math.max(high, work)),
    point: round10(Math.max(market, work)),
  };

  const extra = (label: string, share: number) => ({
    label,
    percent: Math.round(share * 100),
    amount: round10(base.point * share),
  });
  const rights = RIGHTS.find((r) => r.id === input.rights)!;
  const exclusivity = EXCLUSIVITY.find((e) => e.id === input.exclusivity)!;
  const extras = [
    extra("Użycie materiału w reklamach marki", rights.extra),
    extra("Wyłączność, bez konkurencji", exclusivity.extra),
    extra("Reklama z Twojego konta", input.fromAccount ? FROM_ACCOUNT : 0),
  ].filter((e) => e.percent > 0);
  const total = 1 + extras.reduce((sum, e) => sum + e.percent / 100, 0);

  return {
    base,
    extras,
    low: round10(base.low * total),
    high: round10(base.high * total),
    point: base.point + extras.reduce((sum, e) => sum + e.amount, 0),
    views,
    work,
    workDecides: work > 0 && work >= market,
  };
}

/** Prosta wycena jednej publikacji na stronie głównej. Liczy dokładnie tak samo jak pełny kalkulator. */
export function estimateRate(format: FormatId, views: number) {
  const f = FORMATS.find((x) => x.id === format)!;
  const item = { format, views, followers: null };
  const { base, work } = quote({ ...EMPTY_INPUT, items: [{ ...item, count: 1 }], hours: f.hours });
  const [marketLow, marketHigh] = itemRange(item);
  /** Która część widełek to koszt pracy, a nie cena rynkowa. */
  const floor: "all" | "low" | null = work >= marketHigh ? "all" : work > marketLow ? "low" : null;
  return { low: base.low, high: base.high, hours: f.hours, hourly: EMPTY_INPUT.hourly, floor };
}

export const EMPTY_INPUT: QuoteInput = {
  items: [],
  engagement: null,
  hours: 0,
  hourly: 50,
  costs: 0,
  rights: "none",
  exclusivity: "none",
  fromAccount: false,
};

export type PerViewOffer = { rate: number; cap: number };

/** Wypłata przy stawce w groszach za wyświetlenie. cap = najwyższa wypłata w zł, 0 = bez limitu. */
export function perViewPayout(views: number, { rate, cap }: PerViewOffer) {
  const pay = (views * rate) / 100;
  return Math.round(cap > 0 ? Math.min(pay, cap) : pay);
}

/** Od ilu wyświetleń stawka za wyświetlenie dogania stałą cenę. null = nigdy, bo limit jest niższy. */
export function breakEvenViews(price: number, { rate, cap }: PerViewOffer): number | null {
  if (rate <= 0 || (cap > 0 && cap < price)) return null;
  return Math.ceil((price * 100) / rate / 100) * 100;
}

/** Suwak 0–100 w skali logarytmicznej: 500 – 200 000 wyświetleń. */
export function sliderToViews(v: number) {
  const raw = 500 * Math.pow(400, v / 100);
  const step = raw < 10_000 ? 100 : raw < 50_000 ? 500 : 1000;
  return Math.round(raw / step) * step;
}

export const SOURCES_CHECKED = "29 grudnia 2026";
export const RATE_SOURCES = [
  {
    what: "1000 wyświetleń: Instagram 30–80 zł, TikTok 15–50 zł, YouTube 50–120 zł",
    name: "KC Mobile za mikroinfluencerzy.pl",
    url: "https://mikroinfluencerzy.pl/influencer-marketing-cena",
  },
  {
    what: "Ceny rolki, TikToka i wstawki na YouTube dla kont od 1 do 250 tys. obserwujących",
    name: "influencerzy.pl",
    url: "https://influencerzy.pl/blog/ile-kosztuje-wspolpraca-z-influencerem",
  },
  {
    what: "Ceny pakietu stories oraz dopłaty: prawa do treści 30–100%, wyłączność 20–50%",
    name: "influencing.pl",
    url: "https://influencing.pl/ile-kosztuje-wspolpraca-z-influencerem",
  },
  {
    what: "Reklama z konta twórcy: 20–25% za 30 dni (dane zagraniczne)",
    name: "Influencer Marketing Hub",
    url: "https://influencermarketinghub.com/influencer-whitelisting-agreements-for-meta-tiktok-and-pinterest/",
  },
  {
    what: "Średnie zaangażowanie reklam: 4,4%",
    name: "Influ360, I półrocze 2026",
    url: "https://influ360.com/blog/influencer-marketing-h1-2026",
  },
];
