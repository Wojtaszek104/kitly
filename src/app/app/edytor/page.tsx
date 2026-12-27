import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PriceType } from "@/lib/format";
import { KIT_SELECT, toKitData } from "@/lib/kit-data";
import { PORTFOLIO_LIMIT, type PlatformId } from "@/lib/options";
import { AboutForm } from "./about-form";
import { EditorFrame } from "./editor-frame";
import { OffersForm } from "./offers-form";
import { PlatformsForm, type PlatformInitial } from "./platforms-form";
import { PortfolioForm } from "./portfolio-form";

export const instant = false;

const STEPS = [
  { title: "O mnie", hint: "To pierwsze, co zobaczy marka. Zdjęcie i jedno konkretne zdanie wystarczą." },
  { title: "Platformy", hint: "Przepisz liczby ze statystyk konta. Dodaj tylko te platformy, na których działasz." },
  { title: "Oferta", hint: "Co marka może u Ciebie zamówić i za ile? Do pięciu pakietów." },
  { title: "Portfolio", hint: "Pokaż najlepsze rolki i zdjęcia. Nie masz jeszcze współprac? Dodaj zwykłe treści albo pomiń ten krok." },
] as const;

const plNumber = (n: number | null) => (n === null ? "" : new Intl.NumberFormat("pl-PL").format(n));

export default async function EditorPage({ searchParams }: PageProps<"/app/edytor">) {
  const { krok } = await searchParams;
  const step = Math.min(Math.max(Number(krok) || 1, 1), STEPS.length);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(`region, plan, ${KIT_SELECT}`)
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/app/start");

  return (
    <EditorFrame step={step} steps={STEPS} saved={toKitData(profile)}>
        {step === 1 && (
          <AboutForm
            userId={user.id}
            initial={{
              displayName: profile.display_name ?? "",
              bio: profile.bio ?? "",
              city: profile.city ?? "",
              region: profile.region ?? "",
              categories: profile.categories ?? [],
              avatarUrl: profile.avatar_url ?? "",
            }}
          />
        )}

        {step === 2 && <PlatformsStep userId={user.id} />}

        {step === 3 && <OffersStep userId={user.id} />}

        {step === 4 && (
          <PortfolioStep
            userId={user.id}
            limit={profile.plan === "premium" ? PORTFOLIO_LIMIT.premium : PORTFOLIO_LIMIT.free}
          />
        )}
    </EditorFrame>
  );
}

async function PlatformsStep({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data: accounts } = await supabase
    .from("social_accounts")
    .select("platform, username, followers, avg_views, engagement_rate, audience_female_pct, audience_age, audience_top_city, stats_as_of")
    .eq("profile_id", userId);

  const initial: Partial<Record<PlatformId, PlatformInitial>> = {};
  for (const a of accounts ?? []) {
    initial[a.platform as PlatformId] = {
      username: a.username ?? "",
      followers: plNumber(a.followers),
      avgViews: plNumber(a.avg_views),
      engagementRate: a.engagement_rate === null ? "" : String(a.engagement_rate).replace(".", ","),
      femalePct: a.audience_female_pct === null ? "" : String(a.audience_female_pct),
      audienceAge: a.audience_age ?? "",
      topCity: a.audience_top_city ?? "",
      statsAsOf: a.stats_as_of ?? "",
    };
  }

  const today = new Date().toISOString().slice(0, 10);
  return <PlatformsForm initial={initial} today={today} />;
}

async function OffersStep({ userId }: { userId: string }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("offers")
    .select("id, title, description, price_pln, price_type")
    .eq("profile_id", userId)
    .order("sort");

  return (
    <OffersForm
      initial={(data ?? []).map((o) => ({
        id: o.id as string,
        title: o.title as string,
        description: (o.description as string | null) ?? "",
        priceType: o.price_type as PriceType,
        price: plNumber(o.price_pln),
      }))}
    />
  );
}

async function PortfolioStep({ userId, limit }: { userId: string; limit: number }) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("portfolio_items")
    .select("id, kind, url, brand_name")
    .eq("profile_id", userId)
    .order("sort");

  return (
    <PortfolioForm
      userId={userId}
      limit={limit}
      initial={(data ?? []).map((i) => ({
        id: i.id as string,
        kind: i.kind as "image" | "link",
        url: i.url as string,
        brandName: (i.brand_name as string | null) ?? "",
      }))}
    />
  );
}
