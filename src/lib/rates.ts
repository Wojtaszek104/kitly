// Wycena publikacji. Każda liczba ma źródło opisane w RATE_SOURCES i pokazane na stronie /kalkulator.
// Najważniejsze ograniczenie: to szacunki portali i agencji, a nie ceny z umów. Do kalibracji na cenach z ofert w kitly.

type Point = [followers: number, price: number];

/**
 * cpm: ile kosztuje 1000 wyświetleń (KC Mobile, 2026).
 * bySize: typowa cena w zależności od wielkości konta. Punkty leżą na granicach przedziałów z influencerzy.pl,
 * a pomiędzy nimi cena rośnie płynnie, żeby 10 001. obserwujący nie podwajał stawki.
 */
export const FORMATS = [
  {
    id: "ig",
    label: "Rolka na Instagramie",
    unit: "rolki",
    hours: 4,
    cpm: [30, 80],
    bySize: [
      [1_000, 250],
      [10_000, 700],
      [50_000, 2_200],
    ],
  },
  {
    id: "tt",
    label: "Film na TikToku",
    unit: "filmu",
    hours: 3,
    cpm: [15, 50],
    bySize: [
      [1_000, 300],
      [10_000, 800],
      [50_000, 2_500],
    ],
  },
  {
    id: "yt",
    label: "Film lub wstawka na YouTube",
    unit: "filmu",
    hours: 8,
    cpm: [50, 120],
    bySize: [
      [1_000, 500],
      [10_000, 1_350],
      [50_000, 4_500],
    ],
  },
  { id: "st", label: "Stories (jedna relacja)", unit: "jednej relacji", hours: 0.5, cpm: [30, 80], bySize: null },
] as const satisfies {
  id: string;
  label: string;
  unit: string;
  hours: number;
  cpm: [number, number];
  bySize: Point[] | null;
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

export type QuoteInput = {
  items: { format: FormatId; count: number; views: number }[];
  /** 0 = nie podano. Wtedy wycena opiera się na samych wyświetleniach. */
  followers: number;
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

/** Cena według wielkości konta. Poza zakresem danych (poniżej 1 tys. i powyżej 50 tys.) nie zgadujemy. */
export function priceBySize(points: readonly (readonly [number, number])[] | null, followers: number): number | null {
  if (!points || followers < points[0][0] || followers > points[points.length - 1][0]) return null;
  const i = Math.max(
    points.findIndex(([f]) => followers <= f),
    1,
  );
  const [[f0, p0], [f1, p1]] = [points[i - 1], points[i]];
  const t = Math.log(followers / f0) / Math.log(f1 / f0);
  return p0 * (p1 / p0) ** t;
}

/** Średnie zaangażowanie reklam w Polsce to 4,4% (Influ360), więc wyraźnie lepsze lub gorsze przesuwa cenę w widełkach. */
const positionOf = (engagement: number | null) =>
  engagement === null ? 0.5 : engagement < 2 ? 0.25 : engagement > 6 ? 0.75 : 0.5;

export function quote(input: QuoteInput): Quote {
  let low = 0;
  let high = 0;
  let views = 0;
  for (const { format, count, views: each } of input.items) {
    const f = FORMATS.find((x) => x.id === format)!;
    let [a, b] = f.cpm.map((cpm) => (each / 1000) * cpm);
    const size = priceBySize(f.bySize, input.followers);
    // Dwa niezależne szacunki: z wyświetleń i z wielkości konta. Bierzemy ich średnią.
    if (size !== null) [a, b] = [(a + size * 0.75) / 2, (b + size * 1.25) / 2];
    low += a * count;
    high += b * count;
    views += each * count;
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
  const { low, high } = quote({ ...EMPTY_INPUT, items: [{ format, count: 1, views }], hours: f.hours }).base;
  return { low, high };
}

export const EMPTY_INPUT: QuoteInput = {
  items: [],
  followers: 0,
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
    what: "Ceny jednego materiału dla kont od 1 do 50 tys. obserwujących",
    name: "influencerzy.pl",
    url: "https://influencerzy.pl/blog/ile-kosztuje-wspolpraca-z-influencerem",
  },
  {
    what: "Dopłaty: prawa do treści 30–100%, wyłączność 20–50%",
    name: "influencing.pl",
    url: "https://influencing.pl/ile-kosztuje-wspolpraca-z-influencerem",
  },
  {
    what: "Reklama z konta twórcy: 20–25% za 30 dni (dane zagraniczne)",
    name: "Influencer Marketing Hub",
    url: "https://influencermarketinghub.com/influencer-whitelisting-agreements-for-meta-tiktok-and-pinterest/",
  },
  {
    what: "Średnie zaangażowanie reklam 4,4% i koszt 1000 niekupionych wyświetleń",
    name: "Influ360, I półrocze 2026",
    url: "https://influ360.com/blog/influencer-marketing-h1-2026",
  },
];
