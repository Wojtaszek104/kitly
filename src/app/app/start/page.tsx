import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// Strona zależy od zalogowanego użytkownika, więc nawigacja do niej nie może być natychmiastowa.
export const instant = false;
import { StartForm } from "./start-form";

export default async function StartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (profile) redirect("/app");

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-10 text-[#15151A]">
      <div className="mx-auto flex max-w-sm flex-col gap-6">
        <span className="font-(family-name:--font-display) text-xl font-bold tracking-tight">kitly</span>
        <div>
          <h1 className="font-(family-name:--font-display) text-2xl font-bold tracking-tight">Wybierz swój link</h1>
          <p className="mt-1 text-sm text-[#5E5E6B]">Pod tym adresem marki zobaczą Twój media kit.</p>
        </div>
        <StartForm />
      </div>
    </main>
  );
}
