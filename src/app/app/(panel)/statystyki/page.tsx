import type { Metadata } from "next";
import { CopyLink } from "@/components/panel/copy-link";
import { StatsView } from "@/components/panel/stats-view";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { requireProfile } from "@/lib/session";
import { daysAgo } from "@/lib/stats";

export const instant = false;
export const metadata: Metadata = { title: "Statystyki – briefkit" };

export default async function StatsPage({ searchParams }: PageProps<"/app/statystyki">) {
  const { okres } = await searchParams;
  const days = okres === "30" ? 30 : 7;
  const { supabase, profile } = await requireProfile();

  if (!profile.is_public) {
    return (
      <div className="flex flex-col gap-8">
        <PageTitle>Statystyki</PageTitle>
        <Card className="items-start">
          <CardTitle>Statystyki ruszą po publikacji</CardTitle>
          <p className="text-ink-soft">Twój profil jest jeszcze szkicem, więc nikt poza Tobą go nie widzi.</p>
          <ButtonLink href="/app/profil">Przejdź do profilu</ButtonLink>
        </Card>
      </div>
    );
  }

  // RLS zwraca tylko własne dane.
  const [{ data: rows }, { count: messages }] = await Promise.all([
    supabase
      .from("profile_views_daily")
      .select("day, views")
      .gte("day", daysAgo(days * 2 - 1)),
    supabase
      .from("messages")
      .select("id", { count: "exact", head: true })
      .gte("created_at", daysAgo(days - 1)),
  ]);

  return (
    <StatsView rows={rows ?? []} messages={messages ?? 0} days={days} base="/app">
      <Card className="rise items-start">
        <CardTitle>Chcesz więcej wejść?</CardTitle>
        <p className="max-w-xl text-ink-soft">
          Wklej link do bio na Instagramie i TikToku oraz do każdej wiadomości, którą wysyłasz marce. Twoich własnych
          wejść nie liczymy.
        </p>
        <CopyLink path={`/@${profile.handle}`} />
      </Card>
    </StatsView>
  );
}
