import Link from "next/link";
import { redirect } from "next/navigation";
import { KitCard } from "@/components/kit/kit-card";
import { Logo } from "@/components/logo";
import { KIT_SELECT, toKitData } from "@/lib/kit-data";
import { createClient } from "@/lib/supabase/server";
import { cardCls, secondaryBtnCls } from "@/lib/ui";
import { signOut } from "./actions";
import { CopyLink } from "./copy-link";
import { PublishForm } from "./publish-form";

// Strona zależy od zalogowanego użytkownika, więc nawigacja do niej nie może być natychmiastowa.
export const instant = false;

const display = "font-(family-name:--font-display)";

export default async function AppHome({ searchParams }: PageProps<"/app">) {
  const { opublikowano } = await searchParams;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select(`is_public, contact_email, ${KIT_SELECT}`)
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/app/start");

  const kit = toKitData(profile);
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() - (6 - i));
    return d.toISOString().slice(0, 10);
  });
  // RLS zwraca tylko statystyki własnych kitów.
  const { data: days } = await supabase.from("profile_views_daily").select("day, views").gte("day", week[0]);
  const views = week.map((day) => (days ?? []).filter((d) => d.day === day).reduce((sum, d) => sum + d.views, 0));
  const total = views.reduce((a, b) => a + b, 0);
  const max = Math.max(...views, 1);

  const path = `/@${profile.handle}`;
  const todo = [
    { done: Boolean(kit.avatarUrl), label: "Dodaj zdjęcie", step: 1 },
    { done: Boolean(kit.bio), label: "Napisz krótkie bio", step: 1 },
    { done: kit.accounts.length > 0, label: "Uzupełnij statystyki", step: 2 },
    { done: kit.offers.length > 0, label: "Dodaj ofertę z cenami", step: 3 },
    { done: kit.portfolio.length > 0, label: "Pokaż portfolio", step: 4 },
  ];
  const doneCount = todo.filter((t) => t.done).length;

  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between px-5">
          <Logo href="/app" />
          <form action={signOut}>
            <button className="h-11 rounded-xl px-3 text-sm font-semibold hover:bg-lilac">Wyloguj</button>
          </form>
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-6xl gap-12 px-5 py-10 lg:grid-cols-[1.2fr_0.8fr] lg:gap-20">
        <div className="flex min-w-0 flex-col gap-5">
          <h1 className={`${display} rise mb-3 text-4xl font-extrabold tracking-[-0.03em] break-words sm:text-5xl`}>
            Cześć, {profile.display_name.split(" ")[0]}
          </h1>

          {opublikowano && profile.is_public && (
            <p role="status" className="rise rounded-3xl bg-tag px-6 py-5 text-lg font-semibold">
              Profil jest już w sieci. Skopiuj link i wklej go do bio.
            </p>
          )}

          <section className={`${cardCls} rise`} style={{ "--i": 1 } as React.CSSProperties}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className={`${display} min-w-0 text-2xl font-bold tracking-tight break-words`}>kitly.pl{path}</p>
              <span
                className={`shrink-0 rounded-full px-3 py-1 text-sm font-semibold ${
                  profile.is_public ? "bg-leaf text-leaf-deep" : "bg-lilac text-violet-deep"
                }`}
              >
                {profile.is_public ? "Opublikowany" : "Szkic"}
              </span>
            </div>
            <div className="flex gap-3">
              {profile.is_public && <CopyLink path={path} />}
              <Link href={path} className={secondaryBtnCls}>
                {profile.is_public ? "Zobacz profil" : "Podgląd"}
              </Link>
            </div>
            <PublishForm isPublic={profile.is_public} contactEmail={profile.contact_email ?? user.email ?? ""} />
          </section>

          {profile.is_public && (
            <section className={`${cardCls} rise`} style={{ "--i": 2 } as React.CSSProperties}>
              <div className="flex items-end justify-between gap-4">
                <h2 className="font-semibold">Wejścia na profil, ostatnie 7 dni</h2>
                <p className={`${display} text-5xl leading-none font-extrabold tabular-nums`}>{total}</p>
              </div>
              <ol className="grid grid-cols-7 gap-2">
                {views.map((v, i) => (
                  <li key={week[i]} className="flex flex-col items-center gap-1.5">
                    <span className="text-sm font-semibold tabular-nums">{v}</span>
                    <span className="flex h-20 w-full items-end overflow-hidden rounded-lg bg-mist">
                      <span className="w-full rounded-lg bg-violet" style={{ height: `${(v / max) * 100}%` }} />
                    </span>
                    <span className="text-xs text-dim">
                      {new Date(week[i]).toLocaleDateString("pl-PL", { weekday: "short", timeZone: "UTC" })}
                    </span>
                  </li>
                ))}
              </ol>
              {total === 0 && <p className="text-sm text-ink-soft">Jeszcze nikt nie zajrzał. Wklej link do bio na Instagramie lub TikToku.</p>}
            </section>
          )}

          <section className={`${cardCls} rise`} style={{ "--i": 3 } as React.CSSProperties}>
            <div className="flex items-baseline justify-between gap-4">
              <h2 className="font-semibold">Twój profil</h2>
              <p className="text-sm text-dim">
                {doneCount} z {todo.length} gotowe
              </p>
            </div>
            <ul className="flex flex-col">
              {todo.map((t) => (
                <li key={t.label} className="border-b border-line last:border-0">
                  <Link
                    href={`/app/edytor?krok=${t.step}`}
                    className="flex min-h-13 items-center gap-3 font-medium transition-colors hover:text-violet"
                  >
                    <span
                      aria-hidden="true"
                      className={`flex size-6 shrink-0 items-center justify-center rounded-full ${t.done ? "bg-violet text-white" : "border-2 border-edge"}`}
                    >
                      {t.done && (
                        <svg width="12" height="12" viewBox="0 0 12 12">
                          <path d="M2 6.500l2.700 2.700L10 3.500" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                        </svg>
                      )}
                    </span>
                    <span className={t.done ? "text-dim" : ""}>
                      {t.label}
                      {t.done && <span className="sr-only"> (gotowe)</span>}
                    </span>
                    <span className="ml-auto text-sm text-violet">{t.done ? "Edytuj" : "Uzupełnij"}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <aside className="hidden lg:block" aria-label="Podgląd profilu">
          <div className="rise sticky top-8" style={{ "--i": 2 } as React.CSSProperties}>
            <p className="mb-4 text-sm font-semibold text-dim">Tak zobaczy to marka</p>
            <KitCard kit={kit} hints />
          </div>
        </aside>
      </main>
    </div>
  );
}
