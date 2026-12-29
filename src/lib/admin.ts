import type { Collaboration } from "./collaborations";

export type ClientType = "creator" | "company" | "agency" | "none";

export const CLIENT_TYPES: { id: ClientType; label: string; plural: string }[] = [
  { id: "creator", label: "Twórca", plural: "Twórcy" },
  { id: "company", label: "Firma", plural: "Firmy" },
  { id: "agency", label: "Agencja", plural: "Agencje" },
  { id: "none", label: "Bez profilu", plural: "Bez profilu" },
];
export const typeLabel = (t: ClientType) => CLIENT_TYPES.find((x) => x.id === t)!.label;

export type ClientRow = {
  id: string;
  type: ClientType;
  name: string;
  handle: string | null;
  email: string;
  city: string | null;
  avatar_url: string | null;
  plan: "free" | "premium";
  is_public: boolean | null;
  created_at: string;
  last_login: string | null;
};

export type ClientList = {
  similar: boolean;
  size: number;
  total: number;
  counts: Partial<Record<ClientType, number>>;
  rows: ClientRow[];
};

export type ClientDetails = ClientRow & {
  profile: {
    contact_email: string | null;
    region: string | null;
    categories: string[];
    premium_until: string | null;
    has_photo: boolean;
    has_bio: boolean;
    offers: number;
    portfolio: number;
    socials: { platform: string; username: string; followers: number | null }[];
    views_30: number;
    messages: number;
  } | null;
  collaborations: Pick<
    Collaboration,
    "id" | "title" | "company_name" | "creator_handle" | "creator_name" | "price_pln" | "status" | "created_at"
  >[];
  account_views: { id: string; staff_email: string; reason: ViewReason; note: string | null; created_at: string }[];
};

export const VIEW_REASONS = [
  { id: "request", label: "Zgłoszenie od klienta" },
  { id: "bug", label: "Sprawdzenie błędu" },
  { id: "verification", label: "Weryfikacja konta" },
] as const;
export type ViewReason = (typeof VIEW_REASONS)[number]["id"];
export const reasonLabel = (r: ViewReason) => VIEW_REASONS.find((x) => x.id === r)?.label ?? r;

/** Cały stan listy siedzi w adresie: widok można odświeżyć, cofnąć i wysłać koledze z zespołu. */
const PARAMS = {
  typ: ["creator", "company", "agency", "none"],
  plan: ["free", "premium"],
  stan: ["published", "draft"],
  logowanie: ["7", "30", "old"],
  sort: ["name", "login", "created"],
  kierunek: ["asc", "desc"],
} as const;

export type ListState = {
  q: string;
  typ: ClientType | null;
  plan: string | null;
  stan: string | null;
  logowanie: string | null;
  sort: string | null;
  kierunek: string | null;
  strona: number;
  klient: string | null;
};

type Raw = Record<string, string | string[] | undefined>;

export function parseListState(raw: Raw): ListState {
  const pick = <K extends keyof typeof PARAMS>(k: K) =>
    (PARAMS[k] as readonly string[]).includes(String(raw[k])) ? String(raw[k]) : null;
  return {
    q: typeof raw.q === "string" ? raw.q.slice(0, 100) : "",
    typ: pick("typ") as ClientType | null,
    plan: pick("plan"),
    stan: pick("stan"),
    logowanie: pick("logowanie"),
    sort: pick("sort"),
    kierunek: pick("kierunek"),
    strona: Math.min(Math.max(Math.trunc(Number(raw.strona)) || 1, 1), 10000),
    klient: typeof raw.klient === "string" && /^[0-9a-f-]{36}$/.test(raw.klient) ? raw.klient : null,
  };
}

/** Wklejony link do profilu szuka po nicku, niezależnie od domeny, pod którą działa aplikacja. */
export const searchTerm = (q: string) => q.trim().replace(/^(https?:\/\/)?[^\s/@]+\/@/i, "@");

/** Zmiana filtra, szukania lub sortowania zawsze wraca na pierwszą stronę. */
export function listHref(state: ListState, patch: Partial<ListState>) {
  const next = { ...state, ...("klient" in patch || "strona" in patch ? {} : { strona: 1 }), ...patch };
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(next)) {
    if (v === null || v === "" || (k === "strona" && v === 1)) continue;
    params.set(k, String(v));
  }
  const query = params.toString();
  return query ? `/admin/klienci?${query}` : "/admin/klienci";
}

const DAY = 86_400_000;
const warsawDay = (d: Date) => Date.parse(d.toLocaleDateString("sv-SE", { timeZone: "Europe/Warsaw" }));

/** „dziś”, „wczoraj”, „5 dni temu”, a dalej zwykła data. */
export function relativeDay(iso: string | null, now = new Date()) {
  if (!iso) return "nigdy";
  const days = Math.round((warsawDay(now) - warsawDay(new Date(iso))) / DAY);
  if (days <= 0) return "dziś";
  if (days === 1) return "wczoraj";
  if (days < 30) return `${days} dni temu`;
  return new Date(iso).toLocaleDateString("pl-PL", { timeZone: "Europe/Warsaw" });
}

/** Zmiana względem poprzedniego okresu. Procent od zera nie istnieje, więc wtedy go nie ma. */
export function change(now: number, before: number) {
  if (before === 0) return { text: now === 0 ? "bez zmian" : "poprzednio 0", up: now > 0 ? true : null };
  const pct = Math.round(((now - before) / before) * 100);
  if (pct === 0) return { text: "bez zmian", up: null };
  return { text: `${pct > 0 ? "+" : "−"}${Math.abs(pct)}%`, up: pct > 0 };
}
