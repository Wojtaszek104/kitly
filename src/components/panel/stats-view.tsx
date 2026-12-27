import Link from "next/link";
import { Card } from "@/components/ui/card";
import { CardTitle, PageTitle } from "@/components/ui/heading";
import { Segmented } from "@/components/ui/segmented";
import { describeChange, fillDays, sumViews, type DayViews } from "@/lib/stats";
import { ViewsChart } from "./views-chart";

const PERIODS = [7, 30] as const;

type Props = {
  rows: DayViews[];
  messages: number;
  days: number;
  /** Adres panelu: „/app” u klienta, adres podglądu u obsługi. */
  base: string;
  children?: React.ReactNode;
};

export function StatsView({ rows, messages, days, base, children }: Props) {
  const both = fillDays(rows, days * 2);
  const current = both.slice(days);
  const views = sumViews(current);
  const before = sumViews(both.slice(0, days));

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-wrap items-end justify-between gap-5">
        <PageTitle>Statystyki</PageTitle>
        <Segmented
          label="Okres"
          items={PERIODS.map((p) => ({ href: `${base}/statystyki?okres=${p}`, label: `${p} dni`, active: p === days }))}
        />
      </div>
      <Card className="rise gap-8">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-6">
          <div>
            <CardTitle>Wejścia na profil</CardTitle>
            <p className="mt-1 font-display text-7xl leading-none font-black tracking-tight tabular-nums">{views}</p>
            <p className="mt-2 text-ink-soft">{describeChange(views, before, days)}</p>
          </div>
          <Link
            href={`${base}/wiadomosci`}
            className="rounded-2xl bg-lilac px-5 py-4 transition-colors hover:bg-tag hover:text-on-tag"
          >
            <span className="block font-display text-3xl leading-none font-black tabular-nums">{messages}</span>
            <span className="mt-1 block text-sm font-bold">Wiadomości od marek</span>
          </Link>
        </div>
        <ViewsChart data={current} />
      </Card>
      {children}
    </div>
  );
}
