import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cardCls, displayFont, secondaryBtnCls } from "@/lib/ui";
import { signOut } from "./actions";
import { CopyLink } from "./copy-link";
import { PublishForm } from "./publish-form";

// Strona zależy od zalogowanego użytkownika, więc nawigacja do niej nie może być natychmiastowa.
export const instant = false;

export default async function AppHome() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("handle, display_name, is_public, contact_email")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) redirect("/app/start");

  const weekAgo = new Date();
  weekAgo.setDate(weekAgo.getDate() - 6);
  // RLS zwraca tylko statystyki własnych kitów.
  const { data: days } = await supabase
    .from("profile_views_daily")
    .select("views")
    .gte("day", weekAgo.toISOString().slice(0, 10));
  const views = (days ?? []).reduce((sum, d) => sum + d.views, 0);

  const path = `/@${profile.handle}`;

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-10 text-[#15151A]">
      <div className="mx-auto flex max-w-md flex-col gap-4">
        <span className={`${displayFont} text-xl font-bold tracking-tight`}>kitly</span>
        <h1 className={`${displayFont} text-2xl font-bold tracking-tight`}>Cześć, {profile.display_name}</h1>

        <section className={cardCls}>
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 break-words text-base font-semibold">kitly.pl{path}</p>
            <span
              className={`shrink-0 rounded-full px-3 py-1 text-xs font-semibold ${
                profile.is_public ? "bg-[#DDF3E6] text-[#14532D]" : "bg-[#ECECF1] text-[#4E4E5A]"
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
          <section className={cardCls}>
            <div className="flex items-baseline justify-between">
              <h2 className="text-sm font-semibold text-[#5E5E6B]">Wejścia na profil, 7 dni</h2>
              <p className={`${displayFont} text-3xl font-bold`}>{views}</p>
            </div>
          </section>
        )}

        <Link
          href="/app/edytor"
          className="flex h-12 items-center justify-center rounded-xl bg-[#E8E7FC] font-semibold text-[#3730A3]"
        >
          Edytuj media kit
        </Link>
        <form action={signOut}>
          <button className="h-11 text-sm font-semibold text-[#5E5E6B] underline">Wyloguj</button>
        </form>
      </div>
    </main>
  );
}
