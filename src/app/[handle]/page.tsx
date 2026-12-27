import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { Logo } from "@/components/logo";
import { PriceTag } from "@/components/price-tag";
import { formatPrice, initialsOf, platformUrl } from "@/lib/format";
import { handleSchema } from "@/lib/handle";
import { accountStats } from "@/lib/kit-data";
import { PLATFORMS } from "@/lib/options";
import { createClient } from "@/lib/supabase/server";
import { displayFont, violetBtn } from "@/lib/ui";
import { ViewCounter } from "./view-counter";

export const instant = false;

const loadProfile = cache(async (param: string) => {
  const raw = decodeURIComponent(param);
  if (!raw.startsWith("@")) return null;
  const handle = handleSchema.safeParse(raw.slice(1));
  if (!handle.success) return null;

  // RLS: profil widzą wszyscy, jeśli jest opublikowany, a szkic tylko właściciel.
  const supabase = await createClient();
  const { data } = await supabase
    .from("profiles")
    .select(
      `id, handle, display_name, bio, avatar_url, city, region, categories, contact_email, is_public,
       social_accounts (id, platform, username, followers, avg_views, engagement_rate,
         audience_female_pct, audience_age, audience_top_city, stats_as_of, sort),
       offers (id, title, description, price_pln, price_type, sort),
       portfolio_items (id, kind, url, brand_name, sort),
       media_kits (id, is_default)`
    )
    .eq("handle", handle.data)
    .maybeSingle();
  return data;
});

export async function generateMetadata({ params }: PageProps<"/[handle]">): Promise<Metadata> {
  const p = await loadProfile((await params).handle);
  if (!p) return { title: "Nie znaleziono profilu – kitly" };
  const title = `${p.display_name} – media kit`;
  const description = p.bio ?? `Statystyki, oferta i portfolio: ${p.display_name}.`;
  return {
    title,
    description,
    robots: p.is_public ? undefined : { index: false },
    openGraph: { title, description, images: p.avatar_url ? [p.avatar_url] : undefined },
  };
}

const bySort = (a: { sort: number }, b: { sort: number }) => a.sort - b.sort;
const heading = `${displayFont} text-3xl font-extrabold tracking-tight`;

export default async function PublicProfile({ params }: PageProps<"/[handle]">) {
  const p = await loadProfile((await params).handle);
  if (!p) notFound();

  const accounts = [...p.social_accounts].sort(bySort);
  const offers = [...p.offers].sort(bySort);
  const portfolio = [...p.portfolio_items].sort(bySort);
  const kit = p.media_kits.find((k) => k.is_default);
  const place = [p.city, p.region].filter(Boolean).join(", ");
  const mail = p.contact_email && `mailto:${p.contact_email}?subject=${encodeURIComponent("Współpraca")}`;

  return (
    <main className="min-h-dvh bg-white">
      {!p.is_public && (
        <p className="bg-tag px-5 py-3 text-center text-sm font-semibold">
          To podgląd. Profil widzisz tylko Ty.{" "}
          <Link href="/app" className="underline">
            Wróć do panelu
          </Link>
        </p>
      )}
      {p.is_public && kit && <ViewCounter kitId={kit.id} />}

      <div className="mx-auto grid w-full max-w-6xl lg:grid-cols-[0.8fr_1.2fr] lg:gap-16 lg:px-5">
        <header className="bg-lilac px-5 pt-10 pb-9 lg:sticky lg:top-6 lg:my-6 lg:h-fit lg:rounded-[2rem] lg:p-9">
          <div className="rise mx-auto flex max-w-xl flex-col gap-5">
            {p.avatar_url ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.avatar_url} alt="" className="size-32 rounded-full object-cover lg:size-44" />
            ) : (
              <div
                className={`${displayFont} flex size-32 items-center justify-center rounded-full bg-violet text-5xl font-bold text-white lg:size-44`}
              >
                {initialsOf(p.display_name)}
              </div>
            )}
            <div>
              <h1 className={`${displayFont} text-5xl leading-none font-extrabold tracking-[-0.035em] break-words`}>
                {p.display_name}
              </h1>
              {place && <p className="mt-2 text-ink-soft">{place}</p>}
            </div>
            {p.bio && <p className="text-lg break-words whitespace-pre-line">{p.bio}</p>}
            {p.categories.length > 0 && (
              <ul className="flex flex-wrap gap-2">
                {p.categories.map((c: string) => (
                  <li key={c} className="rounded-full bg-white px-3 py-1.5 text-sm font-semibold text-violet-deep">
                    {c}
                  </li>
                ))}
              </ul>
            )}
            {mail && (
              <a href={mail} className={`${violetBtn} mt-1 w-full`}>
                Napisz do mnie
              </a>
            )}
          </div>
        </header>

        <div className="mx-auto flex w-full max-w-xl flex-col gap-14 px-5 py-12 lg:max-w-none lg:px-0 lg:py-16">
          {accounts.length > 0 && (
            <section className="flex flex-col gap-6">
              <h2 className={heading}>Statystyki</h2>
              {accounts.map((a) => {
                const label = PLATFORMS.find((x) => x.id === a.platform)?.label ?? a.platform;
                const href = platformUrl(a.platform, a.username);
                const audience = [
                  a.audience_female_pct !== null && `${a.audience_female_pct}% kobiet`,
                  a.audience_age && `najczęściej ${a.audience_age} lat`,
                  a.audience_top_city && `głównie ${a.audience_top_city}`,
                ].filter(Boolean);
                return (
                  <article key={a.id} className="scroll-in flex flex-col gap-4 border-t-2 border-ink pt-4">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                      <h3 className="text-lg font-semibold">{label}</h3>
                      {href && (
                        <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold text-violet hover:underline">
                          @{a.username}
                        </a>
                      )}
                    </div>
                    <dl className="grid grid-cols-3 gap-3">
                      {accountStats({ followers: a.followers, views: a.avg_views, er: a.engagement_rate }).map(([k, v]) => (
                        <div key={k} className="flex flex-col-reverse justify-end">
                          <dt className="text-sm text-dim">{k}</dt>
                          <dd className={`${displayFont} text-3xl font-extrabold tracking-tight sm:text-4xl`}>{v}</dd>
                        </div>
                      ))}
                    </dl>
                    {audience.length > 0 && <p className="text-ink-soft">Odbiorcy: {audience.join(", ")}</p>}
                    {a.stats_as_of && (
                      <p className="text-sm text-dim">
                        Dane podane przez twórcę, stan na{" "}
                        {new Date(a.stats_as_of).toLocaleDateString("pl-PL", { timeZone: "UTC" })}
                      </p>
                    )}
                  </article>
                );
              })}
            </section>
          )}

          {offers.length > 0 && (
            <section className="flex flex-col gap-4">
              <h2 className={heading}>Oferta</h2>
              <ul>
                {offers.map((o) => (
                  <li key={o.id} className="scroll-in flex items-center justify-between gap-5 border-b border-line py-5">
                    <div className="min-w-0">
                      <p className="text-lg font-semibold break-words">{o.title}</p>
                      {o.description && <p className="break-words text-ink-soft">{o.description}</p>}
                    </div>
                    <PriceTag className="shrink-0 text-base sm:text-xl">{formatPrice(o.price_type, o.price_pln)}</PriceTag>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {portfolio.length > 0 && (
            <section className="flex flex-col gap-6">
              <h2 className={heading}>Portfolio</h2>
              <ul className="grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3">
                {portfolio.map((i) => (
                  <li key={i.id} className="scroll-in">
                    {i.kind === "image" ? (
                      <figure>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={i.url}
                          alt={i.brand_name ?? ""}
                          loading="lazy"
                          className="aspect-[4/5] w-full rounded-2xl object-cover"
                        />
                        {i.brand_name && <figcaption className="mt-2 font-semibold break-words">{i.brand_name}</figcaption>}
                      </figure>
                    ) : (
                      <a
                        href={i.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex aspect-[4/5] flex-col justify-between gap-3 rounded-2xl bg-ink p-4 text-white transition-colors duration-200 hover:bg-violet-deep"
                      >
                        <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
                          <circle cx="18" cy="18" r="18" fill="var(--color-tag)" />
                          <path d="M14 11.500v13l10.500-6.500z" fill="var(--color-ink)" />
                        </svg>
                        <span className="font-semibold break-words">{i.brand_name ?? "Zobacz publikację"}</span>
                      </a>
                    )}
                  </li>
                ))}
              </ul>
            </section>
          )}

          <footer className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-line pt-8 text-ink-soft">
            <Logo />
            <Link href="/" className="font-semibold text-violet hover:underline">
              Zrób swój profil dla marek
            </Link>
          </footer>
        </div>
      </div>
    </main>
  );
}
