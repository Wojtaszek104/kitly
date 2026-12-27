import type { Metadata } from "next";
import Link from "next/link";
import { CopyLink } from "@/components/panel/copy-link";
import { ViewsChart } from "@/components/panel/views-chart";
import { ButtonLink } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { cx } from "@/lib/cx";
import { requireProfile } from "@/lib/session";
import { describeChange, fillDays, sumViews } from "@/lib/stats";

export const instant = false;
export const metadata: Metadata = { title: "Statystyki – kitly" };

const PERIODS = [7, 30] as const;

export default async function StatsPage({ searchParams }: PageProps<"/app/statystyki">) {
  const { okres } = await searchParams;
  const days = okres === "30" ? 30 : 7;
  const { supabase, profile } = await requireProfile();

  const since = (n: number) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (n - 1));
    return d.toISOString().slice(0, 10);
  };
  // RLS zwraca tylko własne dane.
  const [{ data: rows }, { count: messages }] = await Promise.all([
    supabase
      .from("profile_views_daily")
      .select("day, views")
      .gte("day", since(days * 2)),
    supabase.from("messages").select("id", { count: "exact", head: true }).gte("created_at", since(days)),
  ]);

  const both = fillDays(rows ?? [], days * 2);
  const current = both.slice(days);
  const views = sumViews(current);
  const before = sumViews(both.slice(0, days));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <PageTitle>Statystyki</PageTitle>
        <nav aria-label="Okres" className="flex rounded-xl bg-lilac p-1">
          {PERIODS.map((p) => (
            <Link
              key={p}
              href={`/app/statystyki?okres=${p}`}
              aria-current={p === days ? "true" : undefined}
              className={cx(
                "flex min-h-11 items-center rounded-lg px-5 text-sm font-bold transition-colors",
                p === days ? "bg-white" : "text-violet-deep hover:underline",
              )}
            >
              {p} dni
            </Link>
          ))}
        </nav>
      </div>

      {!profile.is_public ? (
        <Card className="items-start">
          <CardTitle>Statystyki ruszą po publikacji</CardTitle>
          <p className="text-ink-soft">Twój profil jest jeszcze szkicem, więc nikt poza Tobą go nie widzi.</p>
          <ButtonLink href="/app/profil">Przejdź do profilu</ButtonLink>
        </Card>
      ) : (
        <>
          <Card className="rise gap-8">
            <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
              <div>
                <CardTitle>Wejścia na profil</CardTitle>
                <p className="mt-1 font-display text-7xl leading-none font-black tracking-tight tabular-nums">
                  {views}
                </p>
                <p className="mt-2 text-ink-soft">{describeChange(views, before, days)}</p>
              </div>
              <Link
                href="/app/wiadomosci"
                className="group rounded-2xl bg-lilac px-5 py-4 transition-colors hover:bg-tag"
              >
                <span className="block font-display text-3xl leading-none font-black tabular-nums">
                  {messages ?? 0}
                </span>
                <span className="mt-1 block text-sm font-bold">Wiadomości od marek</span>
              </Link>
            </div>
            <ViewsChart data={current} />
          </Card>
          <Card className="rise items-start">
            <CardTitle>{views === 0 ? "Jeszcze nikt nie zajrzał" : "Chcesz więcej wejść?"}</CardTitle>
            <p className="max-w-xl text-ink-soft">
              Wklej link do bio na Instagramie i TikToku oraz do każdej wiadomości, którą wysyłasz marce. Twoich
              własnych wejść nie liczymy.
            </p>
            <CopyLink path={`/@${profile.handle}`} />
          </Card>
        </>
      )}
    </div>
  );
}
