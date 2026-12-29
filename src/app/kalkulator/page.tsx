import type { Metadata } from "next";
import { Calculator } from "@/components/calculator/calculator";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { RATE_SOURCES, SOURCES_CHECKED } from "@/lib/rates";

export const metadata: Metadata = {
  title: "Kalkulator stawek dla twórców – kitly",
  description:
    "Ile wziąć za rolkę, TikToka, film na YouTube i stories? Policz stawkę z wyświetleń, pracy i praw do treści.",
};

const MODELS = [
  ["Stała stawka", "Ustalona kwota za publikację. Najczęstsza.", "Marka", "Prawie zawsze, zwłaszcza na początku"],
  [
    "Od wyświetleń",
    "Kilka groszy za wyświetlenie, zwykle z limitem.",
    "Głównie Ty",
    "Gdy Twoje filmy regularnie trafiają daleko poza obserwujących",
  ],
  [
    "Mieszany",
    "Niższa stała kwota plus premia za wynik.",
    "Obie strony",
    "Gdy marka boi się pełnej ceny, a Ty wierzysz w temat",
  ],
  [
    "Prowizja",
    "Procent od sprzedaży z Twojego kodu lub linku.",
    "Ty",
    "Produkt, który i tak polecasz, i rozsądna cena",
  ],
  ["Barter", "Produkt lub usługa zamiast pieniędzy.", "Ty", "Pierwsze współprace i rzeczy, które sam(a) byś kupił(a)"],
];

export default function CalculatorPage() {
  return (
    <>
      <SiteHeader current="/kalkulator" />
      <main className="mx-auto w-full max-w-6xl px-5 pt-10 pb-24 lg:pt-16">
        <div className="rise mb-12 flex max-w-3xl flex-col gap-4">
          <h1 className="font-display text-5xl leading-[0.98] font-extrabold tracking-[-0.035em] sm:text-7xl">
            Kalkulator stawek
          </h1>
          <p className="max-w-[36rem] text-lg text-ink-soft">
            Policz całą współpracę: publikacje, Twój czas, prawa do materiału i wyłączność. Bez zakładania konta.
          </p>
        </div>

        <Calculator />

        <section className="mt-24">
          <h2 className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-5xl">
            Jak marki płacą twórcom
          </h2>
          <div className="mt-8">
            <table className="w-full text-left max-md:block">
              <thead className="border-b-2 border-ink text-sm max-md:sr-only">
                <tr>
                  <th className="py-3 pr-6">Model</th>
                  <th className="py-3 pr-6">Na czym polega</th>
                  <th className="py-3 pr-6">Kto ryzykuje</th>
                  <th className="py-3">Kiedy ma sens dla Ciebie</th>
                </tr>
              </thead>
              <tbody className="max-md:block max-md:border-t-2 max-md:border-ink">
                {MODELS.map(([name, how, risk, when]) => (
                  <tr
                    key={name}
                    className="border-b border-line align-top max-md:flex max-md:flex-col max-md:gap-1 max-md:py-4"
                  >
                    <th scope="row" className="text-lg font-bold whitespace-nowrap md:py-4 md:pr-6">
                      {name}
                    </th>
                    <td className="md:py-4 md:pr-6">{how}</td>
                    <td className="font-semibold whitespace-nowrap md:py-4 md:pr-6">
                      <span className="md:hidden">Ryzykuje: </span>
                      {risk}
                    </td>
                    <td className="text-ink-soft md:py-4">{when}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        <section className="mt-20 grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20">
          <h2 className="font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-5xl">
            Skąd te liczby
          </h2>
          <div className="flex flex-col gap-5 text-lg">
            <p>
              Liczymy cenę na dwa sposoby, z wyświetleń i z wielkości konta, i bierzemy średnią. Jeśli wychodzi mniej
              niż koszt Twojej pracy, pokazujemy koszt pracy.
            </p>
            <p>
              Średnie rynkowe za 1000 wyświetleń obejmują też wyświetlenia dokupione przez marki. Za same niekupione
              Influ360 podaje średnio 148 zł na Instagramie i 156 zł na TikToku. Dlatego przy dobrych, własnych
              zasięgach możesz negocjować powyżej naszych widełek.
            </p>
            <ul className="border-t border-line text-base">
              {RATE_SOURCES.map((s) => (
                <li key={s.url} className="border-b border-line py-3">
                  <span className="block">{s.what}</span>
                  <a
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-bold text-link hover:underline"
                  >
                    {s.name}
                  </a>
                </li>
              ))}
            </ul>
            <p className="text-base text-dim">
              Stan na {SOURCES_CHECKED}. To szacunki portali i agencji, nie ceny z umów. Domyślny czas pracy i 50 zł za
              godzinę to nasze założenie, zmień je na swoje.
            </p>
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
