import type { Metadata } from "next";
import { AccountsChart, type AccountsPoint } from "@/components/admin/accounts-chart";
import { AdminTitle } from "@/components/admin/admin-title";
import { Change } from "@/components/admin/change";
import { Alert } from "@/components/ui/alert";
import { Segmented } from "@/components/ui/segmented";
import { requireAdmin } from "@/lib/session";

export const instant = false;
export const metadata: Metadata = { title: "Statystyki serwisu – briefkit" };

const PERIODS = [
  { days: 7, label: "7 dni" },
  { days: 30, label: "30 dni" },
  { days: 90, label: "90 dni" },
  { days: 365, label: "Rok" },
];

type Compared = { now: number; before: number };
type Stats = {
  unit: "day" | "week" | "month";
  accounts: Compared & { total: number };
  premium: Compared & { active: number; creators: number; lost: number };
  series: AccountsPoint[];
  start: { registered: number; finished: number; creators: number; published: number; contacted: number };
  activity: (Compared & { key: keyof typeof ACTIVITY })[];
};

const ACTIVITY = {
  visits: "Wejścia na profile",
  messages: "Wiadomości od marek",
  collaborations: "Nowe współprace",
  value: "Wartość przyjętych współprac",
};

const nf = new Intl.NumberFormat("pl-PL", { useGrouping: "always" });
const share = (part: number, whole: number) => (whole ? Math.round((part / whole) * 100) : 0);

export default async function AdminStatsPage({ searchParams }: PageProps<"/admin/statystyki">) {
  const { supabase } = await requireAdmin();
  const { okres } = await searchParams;
  const period = PERIODS.find((p) => String(p.days) === okres) ?? PERIODS[1];
  const [{ data, error }, interest] = await Promise.all([
    supabase.rpc("admin_stats", { p_days: period.days }),
    supabase.rpc("admin_interest"),
  ]);
  if (error) console.error("[admin/statystyki] Supabase error:", error);
  const s = data as Stats | null;

  return (
    <div className="flex max-w-6xl flex-col gap-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <AdminTitle hint={`Porównujemy z poprzednim okresem tej samej długości.`}>Statystyki</AdminTitle>
        <Segmented
          label="Okres"
          items={PERIODS.map((p) => ({
            href: `/admin/statystyki?okres=${p.days}`,
            label: p.label,
            active: p === period,
          }))}
        />
      </div>
      {!s ? (
        <Alert>Nie udało się wczytać statystyk. Spróbuj ponownie.</Alert>
      ) : (
        <>
          <dl className="grid gap-y-6 border-y border-line py-6 sm:grid-cols-3 sm:divide-x sm:divide-line">
            <Headline
              label="Nowe konta"
              value={s.accounts.now}
              note={`Razem w briefkit: ${nf.format(s.accounts.total)}`}
            >
              <Change now={s.accounts.now} before={s.accounts.before} />
            </Headline>
            <Headline
              label="Nowe subskrypcje"
              value={s.premium.now}
              note={`Zakończone w tym czasie: ${nf.format(s.premium.lost)}`}
            >
              <Change now={s.premium.now} before={s.premium.before} />
            </Headline>
            <Headline
              label="Aktywne Premium"
              value={s.premium.active}
              note={`${share(s.premium.active, s.premium.creators)}% z ${nf.format(s.premium.creators)} twórców. Czeka na start: ${nf.format(interest.data ?? 0)}`}
            />
          </dl>

          <AccountsChart data={s.series} unit={s.unit} />

          <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
            <section>
              <h2 className="font-display text-xl font-extrabold">Co robią nowe konta</h2>
              <p className="mb-5 text-ink-soft">Konta założone w wybranym okresie.</p>
              <div className="flex flex-col gap-5">
                <Meter
                  label="Dokończyło rejestrację"
                  part={s.start.finished}
                  whole={s.start.registered}
                  of="nowych kont"
                />
                <Meter
                  label="Opublikowało profil"
                  part={s.start.published}
                  whole={s.start.creators}
                  of="nowych twórców"
                />
                <Meter
                  label="Dostało wiadomość lub współpracę"
                  part={s.start.contacted}
                  whole={s.start.creators}
                  of="nowych twórców"
                />
              </div>
            </section>
            <section>
              <h2 className="font-display text-xl font-extrabold">Ruch w serwisie</h2>
              <p className="mb-2 text-ink-soft">Wszystkie konta, wybrany okres.</p>
              <dl>
                {s.activity.map((a) => (
                  <div key={a.key} className="flex items-center gap-4 border-b border-line py-3.5 last:border-0">
                    <dt className="min-w-0 flex-1 font-semibold">{ACTIVITY[a.key]}</dt>
                    <dd className="font-display text-xl font-extrabold tabular-nums">
                      {nf.format(a.now)}
                      {a.key === "value" && " zł"}
                    </dd>
                    <dd className="w-28 text-right">
                      <Change now={a.now} before={a.before} />
                    </dd>
                  </div>
                ))}
              </dl>
            </section>
          </div>
        </>
      )}
    </div>
  );
}

function Headline({
  label,
  value,
  note,
  children,
}: {
  label: string;
  value: number;
  note: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 sm:px-6 sm:first:pl-0">
      <dt className="font-semibold text-ink-soft">{label}</dt>
      <dd className="flex flex-wrap items-baseline gap-x-3">
        <span className="font-display text-5xl leading-none font-black tracking-tight">{nf.format(value)}</span>
        {children}
      </dd>
      <dd className="text-sm text-dim">{note}</dd>
    </div>
  );
}

function Meter({ label, part, whole, of }: { label: string; part: number; whole: number; of: string }) {
  const pct = share(part, whole);
  return (
    <div>
      <div className="flex items-baseline justify-between gap-4">
        <p className="font-semibold">{label}</p>
        <p className="font-display text-xl font-extrabold tabular-nums">{whole ? `${pct}%` : "brak"}</p>
      </div>
      <div className="my-1.5 h-2 overflow-hidden rounded-full bg-lilac" aria-hidden="true">
        <div className="h-full rounded-full bg-violet" style={{ width: `${pct}%` }} />
      </div>
      <p className="text-sm text-dim">
        {nf.format(part)} z {nf.format(whole)} {of}
      </p>
    </div>
  );
}
