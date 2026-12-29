"use client";

import { Minus, Plus } from "lucide-react";
import { useState } from "react";
import { PriceTag } from "@/components/brand/price-tag";
import { Alert } from "@/components/ui/alert";
import { Button, ButtonLink } from "@/components/ui/button";
import { Choice, Toggle } from "@/components/ui/controls";
import { cx } from "@/lib/cx";
import {
  breakEvenViews,
  EXCLUSIVITY,
  FORMATS,
  FROM_ACCOUNT,
  perViewPayout,
  quote,
  RIGHTS,
  type FormatId,
  type Quote,
  type QuoteInput,
} from "@/lib/rates";
import { NumberField } from "./number-field";

const pl = new Intl.NumberFormat("pl-PL", { useGrouping: "always" });
const grosze = new Intl.NumberFormat("pl-PL", { maximumFractionDigits: 1 });
const zl = (n: number) => `${pl.format(n)} zł`;
const range = (a: number, b: number) => (a === b ? zl(a) : `${pl.format(a)}–${zl(b)}`);

type Items = Record<FormatId, { count: number; views: number | null }>;
type Rights = QuoteInput["rights"];
type Exclusivity = QuoteInput["exclusivity"];

function Step({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-5 border-t-2 border-ink pt-6">
      <div>
        <h2 className="font-display text-2xl font-extrabold tracking-tight sm:text-3xl">{title}</h2>
        {hint && <p className="mt-1 max-w-xl text-ink-soft">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

export function Calculator() {
  const [items, setItems] = useState<Items>({
    ig: { count: 1, views: 6000 },
    tt: { count: 0, views: 6000 },
    yt: { count: 0, views: 3000 },
    st: { count: 0, views: 1000 },
  });
  const [followers, setFollowers] = useState<number | null>(8000);
  const [engagement, setEngagement] = useState<number | null>(null);
  /** null = czas liczymy sami z liczby publikacji, dopóki ktoś nie wpisze własnego. */
  const [hours, setHours] = useState<number | null>(null);
  const [hourly, setHourly] = useState<number | null>(50);
  const [costs, setCosts] = useState<number | null>(0);
  const [rights, setRights] = useState<Rights>("none");
  const [exclusivity, setExclusivity] = useState<Exclusivity>("none");
  const [fromAccount, setFromAccount] = useState(false);
  const [perView, setPerView] = useState(false);
  const [rate, setRate] = useState<number | null>(5);
  const [cap, setCap] = useState<number | null>(null);

  const chosen = FORMATS.filter((f) => items[f.id].count > 0);
  const defaultHours = chosen.reduce((sum, f) => sum + f.hours * items[f.id].count, 0);
  const result = quote({
    items: chosen.map((f) => ({ format: f.id, count: items[f.id].count, views: items[f.id].views ?? 0 })),
    followers: followers ?? 0,
    engagement,
    hours: hours ?? defaultHours,
    hourly: hourly ?? 0,
    costs: costs ?? 0,
    rights,
    exclusivity,
    fromAccount,
  });
  const ready = chosen.length > 0 && result.point > 0;
  const patch = (id: FormatId, next: Partial<Items[FormatId]>) =>
    setItems((prev) => ({ ...prev, [id]: { ...prev[id], ...next } }));

  const summary = chosen.map((f) => `${items[f.id].count} × ${f.label}`).join(", ");

  return (
    <div className="grid gap-12 lg:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] lg:gap-16">
      <div className="flex min-w-0 flex-col gap-12">
        <Step title="Co zamawia marka" hint="Dodaj wszystko, co ma się znaleźć w jednej współpracy.">
          <ul className="flex flex-col gap-3">
            {FORMATS.map((f) => (
              <FormatRow
                key={f.id}
                label={f.label}
                unit={f.unit}
                {...items[f.id]}
                onChange={(next) => patch(f.id, next)}
              />
            ))}
          </ul>
        </Step>

        <Step title="Twoje konto" hint="Wpisz dane z platformy, na której publikujesz to zlecenie.">
          <div className="grid gap-5 sm:grid-cols-2">
            <NumberField
              label="Obserwujący"
              value={followers}
              onChange={setFollowers}
              max={100_000_000}
              placeholder="8 000"
              hint="Dane o cenach mamy dla kont od 1 do 50 tys."
            />
            <NumberField
              label="Zaangażowanie w % (opcjonalnie)"
              value={engagement}
              onChange={setEngagement}
              max={100}
              decimal
              placeholder="4,8"
              hint="Polubienia, komentarze, zapisy i udostępnienia przez liczbę wyświetleń."
            />
          </div>
        </Step>

        <Step title="Twoja praca" hint="Poniżej tej kwoty dopłacasz do zlecenia, nawet jeśli wyświetleń jest mało.">
          <div className="grid gap-5 sm:grid-cols-3">
            <NumberField
              label="Godziny"
              value={hours ?? defaultHours}
              onChange={setHours}
              max={1000}
              decimal
              hint="Pomysł, nagranie, montaż, poprawki."
            />
            <NumberField label="Stawka za godzinę, zł" value={hourly} onChange={setHourly} max={10_000} />
            <NumberField
              label="Koszty, zł"
              value={costs}
              onChange={setCosts}
              max={1_000_000}
              hint="Dojazd, rekwizyty, wynajem."
            />
          </div>
        </Step>

        <Step
          title="Czego jeszcze chce marka"
          hint="To osobne pozycje. Marki często pytają o nie dopiero po ustaleniu ceny."
        >
          <Choice
            label="Użyje materiału w swoich reklamach"
            value={rights}
            options={RIGHTS.map((r) => [r.id, r.label])}
            onChange={setRights}
          />
          <Choice
            label="Nie możesz w tym czasie reklamować konkurencji"
            value={exclusivity}
            options={EXCLUSIVITY.map((r) => [r.id, r.label])}
            onChange={setExclusivity}
          />
          <Toggle
            label={`Puści reklamę z Twojego konta (miesiąc, +${FROM_ACCOUNT * 100}%)`}
            value={fromAccount}
            onChange={setFromAccount}
          />
        </Step>

        <Step title="Masz ofertę „od wyświetleń”?" hint="Sprawdź, czy opłaca się bardziej niż stała cena.">
          <Toggle label="Porównaj ze stawką za wyświetlenie" value={perView} onChange={setPerView} />
          {perView && (
            <div className="part-in flex flex-col gap-6">
              <div className="grid gap-5 sm:grid-cols-2">
                <NumberField
                  label="Grosze za wyświetlenie"
                  value={rate}
                  onChange={setRate}
                  max={1000}
                  decimal
                  placeholder="5"
                />
                <NumberField
                  label="Najwyższa wypłata, zł (opcjonalnie)"
                  value={cap}
                  onChange={setCap}
                  max={10_000_000}
                  placeholder="bez limitu"
                  hint="Szukaj w regulaminie słów „limit” albo „cap”."
                />
              </div>
              {ready && result.views > 0 && (rate ?? 0) > 0 && (
                <PerViewComparison price={result.point} views={result.views} rate={rate!} cap={cap ?? 0} />
              )}
            </div>
          )}
        </Step>
      </div>

      <div className="lg:sticky lg:top-24 lg:h-fit">
        <Result result={result} ready={ready} summary={summary} />
      </div>

      {ready && (
        <p
          aria-hidden="true"
          className="fixed inset-x-0 bottom-0 z-10 flex min-h-16 items-center justify-between gap-4 border-t border-line bg-surface px-5 pb-[env(safe-area-inset-bottom)] lg:hidden"
        >
          <span className="font-semibold">Zaproponuj</span>
          <PriceTag className="text-xl">{zl(result.point)}</PriceTag>
        </p>
      )}
    </div>
  );
}

function FormatRow({
  label,
  unit,
  count,
  views,
  onChange,
}: {
  label: string;
  unit: string;
  count: number;
  views: number | null;
  onChange: (next: { count?: number; views?: number | null }) => void;
}) {
  const step =
    "flex size-11 cursor-pointer items-center justify-center rounded-xl bg-lilac text-link-deep transition-colors hover:bg-violet hover:text-on-violet disabled:cursor-default disabled:opacity-40 disabled:hover:bg-lilac disabled:hover:text-link-deep";
  return (
    <li
      className={cx(
        "rounded-2xl border bg-surface p-4 transition-colors sm:p-5",
        count > 0 ? "border-violet" : "border-line",
      )}
    >
      <div className="flex items-center justify-between gap-4">
        <span className="text-lg font-bold">{label}</span>
        <span className="flex items-center gap-1">
          <button
            type="button"
            className={step}
            aria-label={`Mniej: ${label}`}
            disabled={count === 0}
            onClick={() => onChange({ count: count - 1 })}
          >
            <Minus size={18} aria-hidden="true" />
          </button>
          <output className="w-9 text-center text-lg font-extrabold tabular-nums">{count}</output>
          <button
            type="button"
            className={step}
            aria-label={`Więcej: ${label}`}
            disabled={count >= 20}
            onClick={() => onChange({ count: count + 1 })}
          >
            <Plus size={18} aria-hidden="true" />
          </button>
        </span>
      </div>
      {count > 0 && (
        <div className="part-in mt-4 max-w-sm">
          <NumberField
            label={`Typowe wyświetlenia ${unit}`}
            hint="Weź 10 ostatnich i odrzuć jeden rekord, żeby nie zawyżać."
            value={views}
            onChange={(v) => onChange({ views: v })}
            max={100_000_000}
          />
        </div>
      )}
    </li>
  );
}

function Result({ result: r, ready, summary }: { result: Quote; ready: boolean; summary: string }) {
  const [copied, setCopied] = useState(false);
  if (!ready) {
    return (
      <div className="rounded-3xl bg-lilac p-6 sm:p-8">
        <p className="text-lg font-bold">Dodaj przynajmniej jedną publikację i jej wyświetlenia, a policzymy stawkę.</p>
      </div>
    );
  }

  const perView = r.views > 0 ? (r.base.point / r.views) * 100 : null;
  const text = [
    `Wycena współpracy: ${summary}`,
    `Publikacja: ${zl(r.base.point)}`,
    ...r.extras.map((e) => `${e.label}: ${zl(e.amount)}`),
    `Razem: ${zl(r.point)}`,
  ].join("\n");

  return (
    <div className="flex flex-col gap-6 rounded-3xl bg-lilac p-6 sm:p-8">
      <div aria-live="polite">
        <p className="font-semibold">Zaproponuj</p>
        <p className="font-display text-6xl leading-none font-black tracking-tight tabular-nums sm:text-7xl">
          {zl(r.point)}
        </p>
        <p className="mt-3 text-lg text-ink-soft">
          {r.low === r.high ? "To Twoje minimum przy tych danych." : `Rozsądne widełki: ${range(r.low, r.high)}`}
        </p>
      </div>

      <dl className="border-t border-edge/50">
        <Line label={summary} value={zl(r.base.point)} />
        {r.extras.map((e) => (
          <Line key={e.label} label={`${e.label}, +${e.percent}%`} value={zl(e.amount)} />
        ))}
        {perView !== null && <Line label="To daje za jedno wyświetlenie" value={`${grosze.format(perView)} gr`} />}
      </dl>

      {r.workDecides && (
        <p className="rounded-2xl bg-surface px-4 py-3 text-sm font-semibold">
          Cenę wyznacza tu Twoja praca ({zl(r.work)}), bo za same wyświetlenia rynek zapłaciłby mniej.
        </p>
      )}

      <div className="flex flex-wrap gap-3">
        <ButtonLink href="/rejestracja">Dodaj do swojej oferty</ButtonLink>
        <Button
          variant="plain"
          aria-live="polite"
          onClick={async () => {
            await navigator.clipboard.writeText(text);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          }}
        >
          {copied ? "Skopiowano" : "Kopiuj wycenę"}
        </Button>
      </div>
      <p className="text-sm text-ink-soft">
        Kwota dla Ciebie przed podatkiem, bez VAT. To szacunek i punkt wyjścia do rozmowy, a nie cennik.
      </p>
    </div>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-5 border-b border-edge/50 py-3">
      <dt className="min-w-0">{label}</dt>
      <dd className="shrink-0 font-bold tabular-nums">{value}</dd>
    </div>
  );
}

/** Te same wyświetlenia w trzech wariantach, bo przy rozliczeniu od wyniku ryzyko słabego filmu ponosi twórca. */
function PerViewComparison({ price, views, rate, cap }: { price: number; views: number; rate: number; cap: number }) {
  const offer = { rate, cap };
  const breakEven = breakEvenViews(price, offer);
  const scenarios: [string, number][] = [
    ["Słabo, połowa typowych", views / 2],
    ["Typowo", views],
    ["Hit, 5 razy więcej", views * 5],
  ];
  return (
    <div className="flex flex-col gap-4">
      <table className="w-full text-left">
        <thead className="text-sm text-dim">
          <tr className="border-b border-line">
            <th className="py-2 pr-3 font-semibold">Jak pójdzie film</th>
            <th className="py-2 pr-3 text-right font-semibold">Wypłata</th>
            <th className="py-2 text-right font-semibold">Wobec {zl(price)}</th>
          </tr>
        </thead>
        <tbody>
          {scenarios.map(([label, v]) => {
            const pay = perViewPayout(v, offer);
            const diff = pay - price;
            return (
              <tr key={label} className="border-b border-line">
                <td className="py-3 pr-3">
                  <span className="block font-bold">{label}</span>
                  <span className="text-sm text-dim">{pl.format(Math.round(v))} wyświetleń</span>
                </td>
                <td className="py-3 pr-3 text-right font-bold tabular-nums">{zl(pay)}</td>
                <td
                  className={cx("py-3 text-right font-bold tabular-nums", diff < 0 ? "text-danger" : "text-leaf-deep")}
                >
                  {diff > 0 ? "+" : diff < 0 ? "−" : ""}
                  {zl(Math.abs(diff))}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <Alert tone="notice">
        {breakEven === null
          ? `Z tym limitem nigdy nie dostaniesz ${zl(price)}, choćby film obejrzały miliony.`
          : `Ta oferta dogania stałą cenę dopiero od ${pl.format(breakEven)} wyświetleń. Możesz zaproponować model mieszany: niższa stała kwota plus dopłata za wyświetlenia.`}
      </Alert>
    </div>
  );
}
