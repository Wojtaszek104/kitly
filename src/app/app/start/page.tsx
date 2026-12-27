import { redirect } from "next/navigation";
import { AuthShell } from "@/components/auth/auth-shell";
import { handleSchema } from "@/lib/handle";
import { createClient } from "@/lib/supabase/server";
import { StartForm } from "./start-form";

// Strona zależy od zalogowanego użytkownika, więc nawigacja do niej nie może być natychmiastowa.
export const instant = false;

export default async function StartPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("id").eq("id", user.id).maybeSingle();
  if (profile) redirect("/app");

  const nick = handleSchema.safeParse(user.user_metadata?.nick);

  return (
    <AuthShell>
      <div className="rise flex flex-col gap-7">
        <div className="flex flex-col gap-2">
          <h1 className="font-(family-name:--font-display) text-4xl font-extrabold tracking-tight sm:text-5xl">Wybierz swój link</h1>
          <p className="text-lg text-ink-soft">Pod tym adresem marki zobaczą Twój profil.</p>
        </div>
        <StartForm nick={nick.success ? nick.data : ""} />
      </div>
    </AuthShell>
  );
}
