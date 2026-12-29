"use client";

import { useState } from "react";
import { KitCard } from "@/components/kit/kit-card";
import { SAMPLE_KIT } from "@/components/kit/sample";
import { calculatorHref, signupHref } from "@/lib/first-offer";
import { compactNumber } from "@/lib/format";
import { estimateRate, FORMATS, sliderToViews, type FormatId } from "@/lib/rates";
import { ButtonLink } from "@/components/ui/button";

const pl = new Intl.NumberFormat("pl-PL", { useGrouping: "always" });

/** Skąd wzięła się kwota. Bez tego stała cena przy małych zasięgach i droższe stories wyglądają na błąd. */
function explain(format: FormatId, views: number, { floor, hours, hourly }: ReturnType<typeof estimateRate>) {
  const { plays } = FORMATS.find((f) => f.id === format)!;
  const work = `${pl.format(hours)} godz. po ${hourly}\u00a0zł`;
  return [
    plays > 1 && `Pakiet to ${plays} relacje, więc liczymy ${pl.format(views * plays)} wyświetleń.`,
    floor === "all" && `Same wyświetlenia są warte mniej, więc cenę wyznacza Twoja praca: ${work}.`,
    floor === "low" && `Dolna kwota to koszt Twojej pracy: ${work}.`,
    !floor && plays === 1 && "Tyle rynek płaci za taką liczbę wyświetleń.",
  ]
    .filter(Boolean)
    .join(" ");
}

export function HeroCalculator() {
  const [format, setFormat] = useState<FormatId>("ig");
  const [pos, setPos] = useState(42);
  const views = sliderToViews(pos);
  const rate = estimateRate(format, views);
  const { label, unit } = FORMATS.find((f) => f.id === format)!;

  const kit = {
    ...SAMPLE_KIT,
    portfolio: [],
    accounts: [
      {
        label: format === "tt" ? "TikTok" : format === "yt" ? "YouTube" : "Instagram",
        stats: [
          ["Obserwujący", "8,4 tys."],
          ["Wyświetlenia", compactNumber(views)],
          ["Reakcje", "4,8%"],
        ] as [string, string][],
      },
    ],
    offers: [{ id: format, title: label, price: `od ${pl.format(rate.low)} zł` }, SAMPLE_KIT.offers[2]],
  };

  return (
    <section className="mx-auto grid w-full max-w-6xl items-center gap-12 px-5 pt-10 pb-20 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20 lg:pt-16 lg:pb-28">
      <div className="flex flex-col gap-8">
        <div className="rise flex flex-col gap-5">
          <h1 className="font-display text-5xl leading-[0.98] font-extrabold tracking-[-0.035em] sm:text-7xl">
            Ile wziąć za rolkę?
          </h1>
          <p className="max-w-[34rem] text-lg text-ink-soft">
            Policz stawkę, dodaj ją do swojej oferty i wyślij marce jeden link. Zobaczy w nim Twoje statystyki, ceny i
            portfolio.
          </p>
        </div>

        <div
          className="rise flex flex-col gap-6 rounded-3xl bg-lilac p-5 sm:p-7"
          style={{ "--i": 1 } as React.CSSProperties}
        >
          <fieldset>
            <legend className="mb-2.5 text-sm font-semibold">Co publikujesz</legend>
            <div className="flex flex-wrap gap-2">
              {FORMATS.map((f) => (
                <label
                  key={f.id}
                  className="flex h-11 cursor-pointer items-center rounded-full bg-surface px-4 text-sm font-semibold text-ink-soft transition-colors duration-200 hover:text-link-deep has-checked:bg-ink has-checked:text-surface has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-violet"
                >
                  <input
                    type="radio"
                    name="format"
                    value={f.id}
                    checked={format === f.id}
                    onChange={() => setFormat(f.id)}
                    className="sr-only"
                  />
                  {f.label}
                </label>
              ))}
            </div>
          </fieldset>

          <div>
            <div className="flex items-baseline justify-between gap-4">
              <label htmlFor="views" className="text-sm font-semibold">
                Typowe wyświetlenia {unit}
              </label>
              <span className="font-display text-xl font-bold tabular-nums">{pl.format(views)}</span>
            </div>
            <input
              id="views"
              type="range"
              min={0}
              max={100}
              value={pos}
              onChange={(e) => setPos(Number(e.target.value))}
              aria-valuetext={`${pl.format(views)} wyświetleń`}
              className="mt-2 h-11 w-full cursor-pointer accent-violet"
            />
          </div>

          <div className="flex flex-col gap-5">
            <div aria-live="polite">
              <p className="text-sm font-semibold">Wstępny szacunek</p>
              <p className="font-display text-4xl leading-tight font-extrabold tracking-tight tabular-nums sm:text-5xl">
                {rate.low === rate.high ? pl.format(rate.low) : `${pl.format(rate.low)}–${pl.format(rate.high)}`} zł
              </p>
              <p className="mt-1 min-h-10 text-sm text-ink-soft">{explain(format, views, rate)}</p>
            </div>
            <div className="flex flex-col gap-2.5">
              <div className="flex flex-col gap-3 sm:flex-row">
                <ButtonLink href={signupHref([{ format, count: 1 }], rate.low)}>Dodaj stawkę do profilu</ButtonLink>
                <ButtonLink href={calculatorHref({ format, views })} variant="plain">
                  Policz dokładniej
                </ButtonLink>
              </div>
              <p className="text-sm text-ink-soft">Konto jest darmowe i bez hasła. Kwotę zmienisz w każdej chwili.</p>
            </div>
          </div>
        </div>
      </div>

      <figure className="rise mx-auto w-full max-w-sm" style={{ "--i": 2 } as React.CSSProperties}>
        <KitCard kit={kit} />
        <figcaption className="mt-4 text-center text-sm text-dim">
          Przykładowy profil. Zmienia się razem z suwakiem.
        </figcaption>
      </figure>
    </section>
  );
}
