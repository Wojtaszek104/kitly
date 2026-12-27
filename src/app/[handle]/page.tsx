import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { compactNumber, formatPrice, initialsOf, platformUrl } from "@/lib/format";
import { handleSchema } from "@/lib/handle";
import { PLATFORMS } from "@/lib/options";
import { createClient } from "@/lib/supabase/server";
import { displayFont } from "@/lib/ui";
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
const card = "rounded-2xl bg-white p-4";
const heading = `${displayFont} text-lg font-bold`;

export default async function PublicProfile({ params }: PageProps<"/[handle]">) {
  const p = await loadProfile((await params).handle);
  if (!p) notFound();

  const accounts = [...p.social_accounts].sort(bySort);
  const offers = [...p.offers].sort(bySort);
  const portfolio = [...p.portfolio_items].sort(bySort);
  const kit = p.media_kits.find((k) => k.is_default);
  const place = [p.city, p.region].filter(Boolean).join(", ");

  return (
    <main className="min-h-dvh bg-[#F4F4F6] text-[#15151A]">
      {!p.is_public && (
        <p className="bg-[#15151A] px-5 py-3 text-center text-sm text-white">
          To podgląd. Profil widzisz tylko Ty.{" "}
          <Link href="/app" className="font-semibold underline">
            Wróć do panelu
          </Link>
        </p>
      )}
      {p.is_public && kit && <ViewCounter kitId={kit.id} />}

      <div className="mx-auto flex max-w-xl flex-col gap-7 px-5 py-10">
        <header className="flex flex-col items-center gap-3 text-center">
          {p.avatar_url ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={p.avatar_url} alt="" className="h-28 w-28 rounded-full object-cover" />
          ) : (
            <div
              className={`${displayFont} flex h-28 w-28 items-center justify-center rounded-full bg-[#4F46E5] text-4xl font-bold text-white`}
            >
              {initialsOf(p.display_name)}
            </div>
          )}
          <div>
            <h1 className={`${displayFont} text-3xl font-bold tracking-tight`}>{p.display_name}</h1>
            {place && <p className="mt-1 text-sm text-[#5E5E6B]">{place}</p>}
          </div>
          {p.categories.length > 0 && (
            <ul className="flex flex-wrap justify-center gap-2">
              {p.categories.map((c: string) => (
                <li key={c} className="rounded-full bg-[#E8E7FC] px-3 py-1 text-xs font-semibold text-[#3730A3]">
                  {c}
                </li>
              ))}
            </ul>
          )}
          {p.bio && <p className="max-w-md whitespace-pre-line break-words text-[#33333D]">{p.bio}</p>}
        </header>

        {accounts.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className={heading}>Statystyki</h2>
            {accounts.map((a) => {
              const label = PLATFORMS.find((x) => x.id === a.platform)?.label ?? a.platform;
              const href = platformUrl(a.platform, a.username);
              const stats = [
                a.followers !== null && ["Obserwujący", compactNumber(a.followers)],
                a.avg_views !== null && ["Śr. wyświetlenia", compactNumber(a.avg_views)],
                a.engagement_rate !== null && ["Zaangażowanie", `${String(a.engagement_rate).replace(".", ",")}%`],
              ].filter(Boolean) as [string, string][];
              const audience = [
                a.audience_female_pct !== null && `${a.audience_female_pct}% kobiet`,
                a.audience_age && `${a.audience_age} lat`,
                a.audience_top_city,
              ].filter(Boolean);
              return (
                <article key={a.id} className={`${card} flex flex-col gap-4`}>
                  <div className="flex flex-wrap items-baseline justify-between gap-x-4">
                    <h3 className="font-semibold">{label}</h3>
                    {href && (
                      <a href={href} target="_blank" rel="noopener noreferrer" className="text-sm font-semibold text-[#4F46E5]">
                        @{a.username}
                      </a>
                    )}
                  </div>
                  <dl className="grid grid-cols-3 gap-3">
                    {stats.map(([k, v]) => (
                      <div key={k} className="flex flex-col-reverse justify-end">
                        <dt className="text-xs text-[#5E5E6B]">{k}</dt>
                        <dd className={`${displayFont} text-xl font-bold`}>{v}</dd>
                      </div>
                    ))}
                  </dl>
                  {audience.length > 0 && (
                    <p className="text-sm text-[#33333D]">
                      <span className="text-[#5E5E6B]">Odbiorcy: </span>
                      {audience.join(" · ")}
                    </p>
                  )}
                  {a.stats_as_of && (
                    <p className="text-xs text-[#5E5E6B]">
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
          <section className="flex flex-col gap-3">
            <h2 className={heading}>Oferta</h2>
            <ul className="flex flex-col gap-2">
              {offers.map((o) => (
                <li key={o.id} className={`${card} flex items-center justify-between gap-4`}>
                  <div className="min-w-0">
                    <p className="break-words font-semibold">{o.title}</p>
                    {o.description && <p className="break-words text-sm text-[#5E5E6B]">{o.description}</p>}
                  </div>
                  <p className={`${displayFont} shrink-0 font-bold`}>{formatPrice(o.price_type, o.price_pln)}</p>
                </li>
              ))}
            </ul>
          </section>
        )}

        {portfolio.length > 0 && (
          <section className="flex flex-col gap-3">
            <h2 className={heading}>Portfolio</h2>
            <ul className="grid grid-cols-2 gap-3">
              {portfolio.map((i) => (
                <li key={i.id} className="overflow-hidden rounded-2xl bg-white">
                  {i.kind === "image" ? (
                    <figure>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={i.url} alt={i.brand_name ?? ""} loading="lazy" className="aspect-square w-full object-cover" />
                      {i.brand_name && <figcaption className="p-3 text-sm font-semibold">{i.brand_name}</figcaption>}
                    </figure>
                  ) : (
                    <a
                      href={i.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex h-full min-h-32 flex-col justify-between gap-3 p-4"
                    >
                      <span className="break-words font-semibold">{i.brand_name ?? "Zobacz publikację"}</span>
                      <span className="text-sm font-semibold text-[#4F46E5]">Obejrzyj ↗</span>
                    </a>
                  )}
                </li>
              ))}
            </ul>
          </section>
        )}

        {p.contact_email && (
          <a
            href={`mailto:${p.contact_email}?subject=${encodeURIComponent("Współpraca")}`}
            className="flex h-14 items-center justify-center rounded-2xl bg-[#4F46E5] font-semibold text-white"
          >
            Napisz do mnie
          </a>
        )}

        <footer className="text-center text-sm text-[#5E5E6B]">
          <Link href="/login" className="font-semibold text-[#4F46E5]">
            Zrób swój media kit
          </Link>{" "}
          za darmo w kitly
        </footer>
      </div>
    </main>
  );
}
