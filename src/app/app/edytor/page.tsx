import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { PriceType } from "@/lib/format";
import { PORTFOLIO_LIMIT, type PlatformId } from "@/lib/options";
import { displayFont } from "@/lib/ui";
import { AboutForm } from "./about-form";
import { OffersForm } from "./offers-form";
import { PlatformsForm, type PlatformInitial } from "./platforms-form";
import { PortfolioForm } from "./portfolio-form";

export const instant = false;

const STEPS = ["O mnie", "Platformy", "Oferta", "Portfolio"] as const;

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
    .select("display_name, bio, city, region, categories, avatar_url, plan")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/app/start");

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-6 text-[#15151A]">
      <div className="mx-auto flex max-w-md flex-col gap-5">
        <div className="flex items-center justify-between">
          <Link href="/app" className="text-sm font-semibold text-[#4F46E5]">
            ← Panel
          </Link>
          <span className="text-sm font-semibold text-[#5E5E6B]">
            Krok {step} z {STEPS.length}
          </span>
        </div>

        <ol className="grid grid-cols-4 gap-1.5" aria-label="Postęp">
          {STEPS.map((s, i) => (
            <li key={s} className={`h-1 rounded ${i < step ? "bg-[#4F46E5]" : "bg-[#DCDCE3]"}`}>
              <span className="sr-only">{s}</span>
            </li>
          ))}
        </ol>

        <h1 className={`${displayFont} text-2xl font-bold tracking-tight`}>{STEPS[step - 1]}</h1>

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
      </div>
    </main>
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
