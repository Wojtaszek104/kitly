import "server-only";
import { parseLayout, type Layout } from "./builder/schema";
import { accountStats } from "./kit-data";
import { formatPrice, platformUrl } from "./format";
import { PLATFORMS } from "./options";
import { createClient } from "./supabase/server";
import { CUSTOM, isPremium, isTemplate, type TemplateId } from "./templates";

/** Wszystko, czego potrzebują szablony profilu. Szablony nie znają bazy danych. */
export type ProfileView = {
  handle: string;
  name: string;
  place: string;
  bio: string;
  avatarUrl: string | null;
  categories: string[];
  email: string | null;
  accounts: {
    id: string;
    label: string;
    username: string;
    url: string | null;
    stats: [string, string][];
    audience: string;
    asOf: string;
  }[];
  offers: { id: string; title: string; description: string; price: string }[];
  portfolio: { id: string; kind: "image" | "link"; url: string; title: string }[];
};

export type LoadedProfile = {
  view: ProfileView;
  isPublic: boolean;
  premium: boolean;
  kitId: string | null;
  template: TemplateId | typeof CUSTOM;
  /** Tylko gdy profil używa własnego układu i ma aktywne Premium. */
  layout: Layout | null;
};

const bySort = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;

type ProfileRow = {
  handle: string;
  display_name: string;
  bio: string | null;
  avatar_url: string | null;
  city: string | null;
  region: string | null;
  categories: string[];
  contact_email: string | null;
  is_public: boolean;
  plan: string;
  premium_until: string | null;
  social_accounts: {
    id: string;
    platform: string;
    username: string;
    followers: number | null;
    avg_views: number | null;
    engagement_rate: number | null;
    audience_female_pct: number | null;
    audience_age: string | null;
    audience_top_city: string | null;
    stats_as_of: string | null;
    sort: number;
  }[];
  offers: {
    id: string;
    title: string;
    description: string | null;
    price_pln: number | null;
    price_type: string;
    sort: number;
  }[];
  portfolio_items: { id: string; kind: "image" | "link"; url: string; brand_name: string | null; sort: number }[];
  media_kits: { id: string; is_default: boolean; template: string; layout?: unknown }[];
};

/** RLS: opublikowany profil widzą wszyscy, szkic tylko właściciel. */
export async function loadProfile(handle: string): Promise<LoadedProfile | null> {
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profiles")
    .select(
      `handle, display_name, bio, avatar_url, city, region, categories, contact_email, is_public, plan, premium_until,
       social_accounts (id, platform, username, followers, avg_views, engagement_rate,
         audience_female_pct, audience_age, audience_top_city, stats_as_of, sort),
       offers (id, title, description, price_pln, price_type, sort),
       portfolio_items (id, kind, url, brand_name, sort),
       media_kits (id, is_default, template)`,
    )
    .eq("handle", handle)
    .maybeSingle<ProfileRow>();
  if (!p) return null;

  // Układ bywa duży, więc czytamy go tylko dla profili, które go używają.
  const kit = p.media_kits.find((k) => k.is_default);
  if (kit?.template === CUSTOM && isPremium(p.plan, p.premium_until)) kit.layout = await loadLayout(kit.id);
  return toLoadedProfile(p);
}

/** Zapisany układ z konfiguratora, także gdy profil używa teraz gotowego szablonu. */
export async function loadLayout(kitId: string): Promise<Layout | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("media_kits").select("layout").eq("id", kitId).maybeSingle();
  if (error) console.error("[loadLayout] Supabase error:", error);
  return parseLayout(data?.layout);
}

export function toLoadedProfile(p: ProfileRow): LoadedProfile {
  const kit = p.media_kits.find((k) => k.is_default);
  const premium = isPremium(p.plan, p.premium_until);
  const layout = kit?.template === CUSTOM && premium ? parseLayout(kit.layout) : null;
  return {
    isPublic: p.is_public,
    premium,
    layout,
    kitId: kit?.id ?? null,
    // Po wygaśnięciu Premium profil wraca do Karty, a układ czeka w bazie.
    template: layout ? CUSTOM : isTemplate(kit?.template) ? kit.template : "karta",
    view: {
      handle: p.handle,
      name: p.display_name,
      place: [p.city, p.region].filter(Boolean).join(", "),
      bio: p.bio ?? "",
      avatarUrl: p.avatar_url,
      categories: p.categories,
      email: p.contact_email,
      accounts: [...p.social_accounts].sort(bySort).map((a) => ({
        id: a.id,
        label: PLATFORMS.find((x) => x.id === a.platform)?.label ?? a.platform,
        username: a.username,
        url: platformUrl(a.platform, a.username),
        stats: accountStats({ followers: a.followers, views: a.avg_views, er: a.engagement_rate }),
        audience: [
          a.audience_female_pct !== null && `${a.audience_female_pct}% kobiet`,
          a.audience_age && `najczęściej ${a.audience_age} lat`,
          a.audience_top_city && `głównie ${a.audience_top_city}`,
        ]
          .filter(Boolean)
          .join(", "),
        asOf: a.stats_as_of ? new Date(a.stats_as_of).toLocaleDateString("pl-PL", { timeZone: "UTC" }) : "",
      })),
      offers: [...p.offers].sort(bySort).map((o) => ({
        id: o.id,
        title: o.title,
        description: o.description ?? "",
        price: formatPrice(o.price_type, o.price_pln),
      })),
      portfolio: [...p.portfolio_items].sort(bySort).map((i) => ({
        id: i.id,
        kind: i.kind,
        url: i.url,
        title: i.brand_name ?? "",
      })),
    },
  };
}
