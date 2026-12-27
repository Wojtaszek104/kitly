"use client";

import { useEffect, useRef, useState } from "react";
import { KitAbout, KitCard, KitIdentity, KitOffers, KitPortfolio, KitStats, type KitData } from "@/components/kit/kit-card";
import { SAMPLE_KIT as K } from "@/components/kit/sample";

const EMPTY: KitData = { ...K, bio: "", categories: [], accounts: [], offers: [], portfolio: [] };

const STEPS = [
  {
    title: "Przedstaw się",
    text: "Zdjęcie, kilka zdań o sobie, miasto i kategorie. Dzięki miastu lokalna firma od razu wie, że do niej dojedziesz.",
    kit: { ...EMPTY, bio: K.bio, categories: K.categories },
    part: (
      <>
        <KitIdentity kit={K} />
        <KitAbout kit={K} />
      </>
    ),
  },
  {
    title: "Pokaż liczby",
    text: "Przepisz statystyki z Instagrama, TikToka albo YouTube’a. Przy każdej platformie widać datę, więc marka wie, że są aktualne.",
    kit: { ...EMPTY, bio: K.bio, categories: K.categories, accounts: K.accounts },
    part: <KitStats kit={K} />,
  },
  {
    title: "Ustal ceny",
    text: "Do pięciu pakietów: cena stała, cena „od” albo barter. Marka zna widełki, zanim napisze pierwszą wiadomość.",
    kit: { ...K, portfolio: [] },
    part: <KitOffers kit={K} />,
  },
  {
    title: "Dorzuć portfolio i wyślij",
    text: "Dodaj najlepsze rolki i zdjęcia, opublikuj profil i wklej link do bio albo wiadomości.",
    kit: K,
    part: <KitPortfolio kit={K} />,
  },
];

/** Na dużym ekranie karta stoi w miejscu i składa się w trakcie przewijania. */
export function Story() {
  const [active, setActive] = useState(0);
  const refs = useRef<(HTMLLIElement | null)[]>([]);

  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) setActive(Number((e.target as HTMLElement).dataset.i));
      },
      { rootMargin: "-45% 0px -45% 0px" }
    );
    refs.current.forEach((el) => el && io.observe(el));
    return () => io.disconnect();
  }, []);

  return (
    <section id="jak-to-dziala" className="border-t border-line bg-white">
      <div className="mx-auto w-full max-w-6xl px-5 pt-20 pb-20 lg:pt-28 lg:pb-10">
        <h2 className="max-w-3xl font-(family-name:--font-display) text-4xl leading-[1.02] font-extrabold tracking-[-0.03em] sm:text-6xl">
          Profil składasz w cztery kroki
        </h2>
        <div className="mt-12 grid gap-16 lg:mt-0 lg:grid-cols-[1.15fr_0.85fr] lg:gap-20">
          <ol className="flex flex-col gap-14 lg:gap-0">
            {STEPS.map((s, i) => (
              <li
                key={s.title}
                data-i={i}
                ref={(el) => {
                  refs.current[i] = el;
                }}
                className="lg:flex lg:min-h-[72vh] lg:items-center"
              >
                <div
                  className={`flex gap-5 transition-opacity duration-500 sm:gap-7 ${active === i ? "" : "lg:opacity-35"}`}
                >
                  <span
                    aria-hidden="true"
                    className="font-(family-name:--font-display) text-6xl leading-[0.85] font-extrabold text-violet sm:text-7xl"
                  >
                    {i + 1}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col gap-3">
                    <h3 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight sm:text-3xl">{s.title}</h3>
                    <p className="max-w-md text-lg text-ink-soft">{s.text}</p>
                    <div className="scroll-in mt-3 flex max-w-sm flex-col gap-4 rounded-3xl border border-line bg-white p-5 lg:hidden">
                      {s.part}
                    </div>
                  </div>
                </div>
              </li>
            ))}
          </ol>
          <div className="hidden lg:block" aria-hidden="true">
            <div className="sticky top-0 flex h-dvh items-center">
              <div className="mx-auto w-full max-w-sm">
                <KitCard kit={STEPS[active].kit} hints />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
