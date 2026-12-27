import "server-only";
import { accountStats } from "./kit-data";
import { formatPrice, platformUrl } from "./format";
import { PLATFORMS } from "./options";
import { createClient } from "./supabase/server";
import { isTemplate, type TemplateId } from "./templates";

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

export type LoadedProfile = { view: ProfileView; isPublic: boolean; kitId: string | null; template: TemplateId };

const bySort = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;

/** RLS: opublikowany profil widzą wszyscy, szkic tylko właściciel. */
export async function loadProfile(handle: string): Promise<LoadedProfile | null> {
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profiles")
    .select(
      `handle, display_name, bio, avatar_url, city, region, categories, contact_email, is_public,
       social_accounts (id, platform, username, followers, avg_views, engagement_rate,
         audience_female_pct, audience_age, audience_top_city, stats_as_of, sort),
       offers (id, title, description, price_pln, price_type, sort),
       portfolio_items (id, kind, url, brand_name, sort),
       media_kits (id, is_default, template)`,
    )
    .eq("handle", handle)
    .maybeSingle();
  if (!p) return null;

  const kit = p.media_kits.find((k) => k.is_default);
  return {
    isPublic: p.is_public,
    kitId: kit?.id ?? null,
    template: isTemplate(kit?.template) ? kit.template : "karta",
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
