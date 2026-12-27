import type { KitData } from "@/components/kit/kit-card";
import { compactNumber, formatPrice } from "./format";
import { PLATFORMS } from "./options";

const parseNum = (v: string) => {
  const n = Number(v.replace(/\s/g, "").replace(",", "."));
  return v.trim() === "" || Number.isNaN(n) ? null : n;
};

export function accountStats(a: { followers: number | null; views: number | null; er: number | null }) {
  return [
    a.followers !== null && ["Obserwujący", compactNumber(a.followers)],
    a.views !== null && ["Wyświetlenia", compactNumber(a.views)],
    a.er !== null && ["Reakcje", `${String(a.er).replace(".", ",")}%`],
  ].filter(Boolean) as [string, string][];
}

/** Statystyki z niezapisanego jeszcze formularza kroku 2. */
export function accountsFromForm(fd: FormData): KitData["accounts"] {
  return PLATFORMS.flatMap((p) => {
    const get = (k: string) => String(fd.get(`${p.id}.${k}`) ?? "");
    if (!get("username").trim()) return [];
    return [
      {
        label: p.label,
        stats: accountStats({
          followers: parseNum(get("followers")),
          views: parseNum(get("avgViews")),
          er: parseNum(get("engagementRate")),
        }),
      },
    ];
  });
}

export const draftPrice = (type: string, price: string) => formatPrice(type, parseNum(price));

type Row = {
  handle: string;
  display_name: string;
  bio: string | null;
  city: string | null;
  categories: string[];
  avatar_url: string | null;
  social_accounts: {
    platform: string;
    followers: number | null;
    avg_views: number | null;
    engagement_rate: number | null;
    sort: number;
  }[];
  offers: { id: string; title: string; price_pln: number | null; price_type: string; sort: number }[];
  portfolio_items: { id: string; kind: string; url: string; brand_name: string | null; sort: number }[];
};

export const KIT_SELECT = `handle, display_name, bio, city, categories, avatar_url,
  social_accounts (platform, followers, avg_views, engagement_rate, sort),
  offers (id, title, price_pln, price_type, sort),
  portfolio_items (id, kind, url, brand_name, sort)`;

const bySort = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;

export function toKitData(p: Row): KitData {
  return {
    name: p.display_name,
    handle: p.handle,
    place: p.city ?? "",
    bio: p.bio ?? "",
    categories: p.categories,
    avatarUrl: p.avatar_url ?? "",
    accounts: [...p.social_accounts].sort(bySort).map((a) => ({
      label: PLATFORMS.find((x) => x.id === a.platform)?.label ?? a.platform,
      stats: accountStats({ followers: a.followers, views: a.avg_views, er: a.engagement_rate }),
    })),
    offers: [...p.offers]
      .sort(bySort)
      .map((o) => ({ id: o.id, title: o.title, price: formatPrice(o.price_type, o.price_pln) })),
    portfolio: [...p.portfolio_items].sort(bySort).map((i) => ({
      id: i.id,
      image: i.kind === "image" ? i.url : null,
      title: i.brand_name ?? "",
    })),
  };
}
