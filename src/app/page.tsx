import { ClaimForm } from "@/components/landing/claim-form";
import { HeroCalculator } from "@/components/landing/hero-calculator";
import { Story } from "@/components/landing/story";
import { SiteFooter } from "@/components/site/site-footer";
import { SiteHeader } from "@/components/site/site-header";
import { PriceTag } from "@/components/brand/price-tag";

const CHAT = [
  { from: "brand", text: "Hej! Jakie masz zasięgi?" },
  { from: "you", text: "8 tysięcy, zaraz wyślę zrzut" },
  { from: "brand", text: "A ile za rolkę?" },
  { from: "you", text: "To zależy, a jaki macie budżet?" },
  { from: "brand", text: "Masz jakieś przykłady?" },
] as const;

const NOW = [
  ["Profil pod własnym linkiem", "Działa w każdej przeglądarce. Marka niczego nie instaluje i nie zakłada konta."],
  [
    "Szkic, zanim pokażesz go światu",
    "Dopóki nie klikniesz „Opublikuj”, profil widzisz tylko Ty. W każdej chwili możesz go ukryć.",
  ],
  [
    "Współprace z firmami",
    "Firma lub agencja wysyła zaproszenie, Ty je przyjmujesz i dodajesz link oraz wyświetlenia.",
  ],
  [
    "Licznik wejść",
    "Widzisz, ile osób otworzyło profil w ostatnich 7 lub 30 dniach. Twoich własnych wejść nie liczymy.",
  ],
];

const NEXT = [
  ["Osobny link dla każdej marki", "Dowiesz się, czy firma otworzyła Twoją ofertę i kiedy warto się przypomnieć."],
  ["Powiadomienia mailem", "O nowej wiadomości od marki i zaproszeniu do współpracy."],
  ["Wyszukiwarka twórców dla firm", "Marki znajdą Cię po mieście i temacie."],
];

const FAQ = [
  [
    "Ile to kosztuje?",
    "Briefkit jest w wersji testowej i korzystasz z niego za darmo. Jeśli dojdzie płatny plan, korzystanie z niego będzie Twoją decyzją.",
  ],
  [
    "Ilu obserwujących muszę mieć?",
    "Nie ma progu. Briefkit powstaje z myślą o twórcach od około tysiąca do 30 tysięcy obserwujących oraz o osobach, które nagrywają filmy dla marek bez publikowania ich u siebie.",
  ],
  [
    "Skąd bierze się szacunek stawki?",
    "Z publicznych danych o cenach w Polsce i kosztu Twojej pracy. Źródła i sposób liczenia opisujemy pod pełnym kalkulatorem. To punkt wyjścia do rozmowy, a ostateczną kwotę zawsze wpisujesz samodzielnie.",
  ],
  [
    "Czy marka zobaczy mój adres e‑mail?",
    "Tylko ten, który podasz przy publikacji profilu. Może być inny niż adres do logowania.",
  ],
  [
    "Jak się loguję?",
    "E-mailem i hasłem, które ustawiasz przy zakładaniu konta. Jeśli je zapomnisz, wyślemy Ci link do ustawienia nowego.",
  ],
];

const h2 = "font-display text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-6xl";

export default function Home() {
  return (
    <>
      <SiteHeader />

      <main>
        <HeroCalculator />
        <Story />

        <section className="overflow-x-clip bg-night text-white">
          <div className="mx-auto grid w-full max-w-6xl items-center gap-14 px-5 py-20 lg:grid-cols-2 lg:gap-20 lg:py-32">
            <div className="flex flex-col gap-5">
              <h2 className={h2}>Pięć wiadomości albo jeden link</h2>
              <p className="max-w-md text-lg text-on-night">
                Mała firma nie ma czasu dopytywać o wszystko osobno. Z linkiem dostaje zasięgi, ceny i przykłady naraz,
                więc rozmowa zaczyna się od terminu.
              </p>
            </div>
            <div className="flex flex-col gap-3">
              {CHAT.map((m) => (
                <p
                  key={m.text}
                  className={`scroll-in w-fit max-w-[85%] rounded-3xl px-5 py-3 ${
                    m.from === "you"
                      ? "scroll-right self-end rounded-br-md bg-violet"
                      : "scroll-left rounded-bl-md bg-white/12"
                  }`}
                >
                  {m.text}
                </p>
              ))}
              <div className="scroll-in scroll-right mt-6 flex w-fit max-w-full flex-col gap-3 self-end rounded-3xl rounded-br-md bg-surface p-5 text-ink">
                <p>Tu jest wszystko:</p>
                <p className="font-display text-xl font-bold break-words text-link sm:text-2xl">
                  briefkit.pl/@ola.gotuje
                </p>
                <PriceTag className="w-fit text-base">od 350 zł za rolkę</PriceTag>
              </div>
            </div>
          </div>
        </section>

        <section id="co-dostajesz" className="mx-auto w-full max-w-6xl px-5 py-20 lg:py-32">
          <h2 className={`${h2} max-w-3xl`}>Co działa dziś, a nad czym pracujemy</h2>
          <div className="mt-12 grid gap-12 lg:grid-cols-[1.25fr_1fr] lg:gap-20">
            <ul className="flex flex-col">
              {NOW.map(([t, d]) => (
                <li key={t} className="scroll-in border-t-2 border-ink py-7">
                  <h3 className="font-display text-2xl font-bold tracking-tight sm:text-3xl">{t}</h3>
                  <p className="mt-2 max-w-lg text-lg text-ink-soft">{d}</p>
                </li>
              ))}
            </ul>
            <div className="scroll-in h-fit rounded-3xl bg-lilac p-6 sm:p-8">
              <h3 className="font-display text-2xl font-bold tracking-tight">W przygotowaniu</h3>
              <ul className="mt-5 flex flex-col gap-5">
                {NEXT.map(([t, d]) => (
                  <li key={t}>
                    <p className="font-semibold">{t}</p>
                    <p className="mt-0.5 text-ink-soft">{d}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </section>

        <section id="pytania" className="border-t border-line bg-surface">
          <div className="mx-auto grid w-full max-w-6xl gap-10 px-5 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:gap-20 lg:py-28">
            <h2 className={h2}>Pytania</h2>
            <div>
              {FAQ.map(([q, a]) => (
                <details key={q} className="group border-b border-line first:border-t">
                  <summary className="flex min-h-16 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-semibold hover:text-link [&::-webkit-details-marker]:hidden">
                    {q}
                    <svg
                      width="20"
                      height="20"
                      viewBox="0 0 20 20"
                      aria-hidden="true"
                      className="shrink-0 transition-transform duration-300 group-open:rotate-45"
                    >
                      <path d="M10 3v14M3 10h14" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
                    </svg>
                  </summary>
                  <p className="part-in max-w-xl pb-6 text-ink-soft">{a}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="bg-tag text-on-tag">
          <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-5 py-20 lg:py-28">
            <h2 className={`${h2} max-w-3xl`}>Zajmij swój link, zanim zrobi to ktoś inny</h2>
            <ClaimForm />
          </div>
        </section>
      </main>

      <SiteFooter />
    </>
  );
}
