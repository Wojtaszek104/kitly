import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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
    .select("handle, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) redirect("/app/start");

  async function signOut() {
    "use server";
    const supabase = await createClient();
    await supabase.auth.signOut();
    redirect("/login");
  }

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-10 text-[#15151A]">
      <div className="mx-auto flex max-w-sm flex-col gap-4">
        <span className="font-(family-name:--font-display) text-xl font-bold tracking-tight">kitly</span>
        <h1 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight">Cześć, {profile.display_name}</h1>
        <div className="rounded-2xl bg-white p-4">
          <p className="text-xs font-semibold text-[#5E5E6B]">Twój link</p>
          <p className="mt-1 text-base font-semibold">kitly.pl/@{profile.handle}</p>
        </div>
        <a
          href="/app/edytor"
          className="flex h-12 items-center justify-center rounded-xl bg-[#4F46E5] font-semibold text-white"
        >
          Edytuj media kit
        </a>
        <form action={signOut}>
          <button className="h-11 rounded-xl border border-[#DCDCE3] bg-white px-4 font-semibold">Wyloguj</button>
        </form>
      </div>
    </main>
  );
}
