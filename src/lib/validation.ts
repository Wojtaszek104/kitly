import { z } from "zod";
import { ITEM_KINDS } from "./collaborations";
import { handleSchema } from "./handle";
import { AGE_RANGES, CATEGORIES, MAX_CATEGORIES, MAX_OFFERS, PLATFORMS, PORTFOLIO_LIMIT, REGIONS } from "./options";

// Zasady sprawdzania formularzy. Osobno od akcji serwerowych, żeby dało się je testować bez serwera i bazy.
// Baza ma własne, niezależne ograniczenia: te tutaj dają czytelny komunikat.

// ---------- Edytor profilu ----------

export const aboutSchema = z.object({
  displayName: z.string().trim().min(2, "Podaj imię lub nazwę (min. 2 znaki).").max(60),
  bio: z.string().trim().max(300, "Bio może mieć maks. 300 znaków."),
  city: z.string().trim().max(60),
  region: z.union([z.enum(REGIONS), z.literal("")]),
  categories: z
    .array(z.enum(CATEGORIES))
    .min(1, "Wybierz przynajmniej jedną kategorię.")
    .max(MAX_CATEGORIES, `Wybierz maks. ${MAX_CATEGORIES} kategorie.`),
  avatarUrl: z.union([z.url(), z.literal("")]),
});

// Pola liczbowe akceptują "8 400", "8400", "4,8".
const num = (max: number) =>
  z
    .string()
    .transform((v) => v.replace(/\s/g, "").replace(",", "."))
    .refine((v) => v === "" || (!Number.isNaN(Number(v)) && Number(v) >= 0 && Number(v) <= max), {
      message: "Wpisz poprawną liczbę.",
    })
    .transform((v) => (v === "" ? null : Number(v)));

const platformSchema = z.object({
  username: z
    .string()
    .trim()
    .transform((v) => v.replace(/^@/, ""))
    .pipe(z.string().max(60)),
  followers: num(500_000_000),
  avgViews: num(1_000_000_000),
  engagementRate: num(100),
  femalePct: num(100),
  audienceAge: z.union([z.enum(AGE_RANGES), z.literal("")]),
  topCity: z.string().trim().max(60),
  statsAsOf: z.union([z.iso.date(), z.literal("")]),
});

type PlatformRow = {
  platform: (typeof PLATFORMS)[number]["id"];
  username: string;
  followers: number;
  avg_views: number | null;
  engagement_rate: number | null;
  audience_female_pct: number | null;
  audience_age: string | null;
  audience_top_city: string | null;
  stats_as_of: string | null;
  sort: number;
};

export function parsePlatforms(formData: FormData): { rows: PlatformRow[]; error?: string } {
  const rows: PlatformRow[] = [];
  for (const [index, p] of PLATFORMS.entries()) {
    const get = (k: string) => String(formData.get(`${p.id}.${k}`) ?? "");
    const parsed = platformSchema.safeParse({
      username: get("username"),
      followers: get("followers"),
      avgViews: get("avgViews"),
      engagementRate: get("engagementRate"),
      femalePct: get("femalePct"),
      audienceAge: get("audienceAge"),
      topCity: get("topCity"),
      statsAsOf: get("statsAsOf"),
    });
    if (!parsed.success) {
      return { rows: [], error: `${p.label}: ${parsed.error.issues[0]?.message ?? "sprawdź dane."}` };
    }
    const d = parsed.data;
    if (!d.username) continue; // platforma pominięta
    if (d.followers === null) return { rows: [], error: `${p.label}: podaj liczbę obserwujących.` };
    rows.push({
      platform: p.id,
      username: d.username,
      followers: Math.round(d.followers),
      avg_views: d.avgViews === null ? null : Math.round(d.avgViews),
      engagement_rate: d.engagementRate,
      audience_female_pct: d.femalePct === null ? null : Math.round(d.femalePct),
      audience_age: d.audienceAge || null,
      audience_top_city: d.topCity || null,
      stats_as_of: d.statsAsOf || null,
      sort: index,
    });
  }

  if (rows.length === 0) return { rows: [], error: "Uzupełnij przynajmniej jedną platformę." };
  return { rows };
}

export const offersSchema = z
  .array(
    z
      .object({
        id: z.uuid(),
        title: z.string().trim().min(3, "Nazwij każdy pakiet (min. 3 znaki).").max(80),
        description: z.string().trim().max(200, "Opis pakietu może mieć maks. 200 znaków."),
        priceType: z.enum(["from", "fixed", "barter"]),
        price: num(1_000_000),
      })
      .refine((o) => o.priceType === "barter" || (o.price !== null && o.price > 0), {
        message: "Podaj cenę pakietu albo wybierz barter.",
      }),
  )
  .min(1, "Dodaj przynajmniej jeden pakiet.")
  .max(MAX_OFFERS, `Możesz dodać maks. ${MAX_OFFERS} pakietów.`);

export const portfolioSchema = z
  .array(
    z.object({
      id: z.uuid(),
      kind: z.enum(["image", "link"]),
      url: z.url({ protocol: /^https?$/, error: "Wklej pełny link, zaczynający się od https://" }).max(500),
      brandName: z.string().trim().max(60),
    }),
  )
  .max(PORTFOLIO_LIMIT.premium);

// ---------- Współprace ----------

/** Puste pole = null, „12 400” = 12400, cokolwiek innego = błąd. */
const amount = (label: string, max: number) =>
  z
    .string()
    .transform((s) => s.replace(/\s/g, ""))
    .refine((s) => /^\d*$/.test(s) && Number(s) <= max, `${label}: wpisz liczbę do ${max.toLocaleString("pl-PL")}.`)
    .transform((s) => (s === "" ? null : Number(s)));

export const collaborationSchema = z.object({
  handle: z
    .string()
    .transform((s) => s.trim().replace(/^.*@/, ""))
    .pipe(handleSchema),
  title: z.string().trim().min(3, "Nazwij współpracę, przynajmniej 3 znaki.").max(100),
  client: z.string().trim().max(80),
  price: amount("Cena", 1_000_000),
  due: z.union([z.iso.date(), z.literal("")]),
});

const MAX_ITEMS = 30;

/** Pola „ile sztuk” zamienione na listę publikacji, np. 2 rolki i stories = ["reel", "reel", "story"]. */
export function parseItemCounts(fd: FormData): { kinds: string[]; error?: string } {
  const kinds = ITEM_KINDS.flatMap(({ id }) => {
    const n = Math.min(Math.max(Math.trunc(Number(fd.get(`count.${id}`))) || 0, 0), MAX_ITEMS + 1);
    return Array<string>(n).fill(id);
  });
  if (kinds.length === 0) return { kinds: [], error: "Dodaj przynajmniej jedną publikację." };
  if (kinds.length > MAX_ITEMS) return { kinds: [], error: `Jedna współpraca może mieć do ${MAX_ITEMS} publikacji.` };
  return { kinds };
}

export const collaborationItemSchema = z.object({
  id: z.uuid(),
  url: z.union([
    z.url({ protocol: /^https?$/, error: "Wklej pełny link, zaczynający się od https://" }).max(500),
    z.literal(""),
  ]),
  views: amount("Wyświetlenia", 2_000_000_000),
});

// ---------- Formularz na publicznym profilu ----------

/** Prośba o ręczną wycenę z /kalkulator. */
export const quoteRequestSchema = z.object({
  name: z.string().trim().min(2, "Podaj imię lub pseudonim.").max(80),
  email: z.string().trim().pipe(z.email("Podaj poprawny adres e-mail.").max(200)),
  // Ludzie wklejają adres bez „https://”. Dopisujemy je, a inne protokoły (np. javascript:) odrzucamy.
  url: z
    .string()
    .trim()
    .transform((v) => (/^[a-z][a-z\d+.-]*:/i.test(v) ? v : `https://${v}`))
    .pipe(z.url({ protocol: /^https?$/, hostname: /\./, error: "Wklej link do swojego profilu." }).max(300)),
  note: z.string().trim().min(10, "Napisz w kilku słowach, o co prosi marka.").max(2000),
  estimate: z.string().max(1500),
});

export const contactSchema = z.object({
  handle: z.string().max(30),
  name: z.string().trim().min(2, "Podaj imię lub nazwę firmy.").max(80),
  email: z.email("Podaj poprawny adres e-mail.").max(200),
  offer: z.union([z.uuid(), z.literal("")]),
  body: z.string().trim().min(10, "Napisz trochę więcej, przynajmniej 10 znaków.").max(2000),
});
