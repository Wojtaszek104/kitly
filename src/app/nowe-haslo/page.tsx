import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { getSecondStep, requireUser } from "@/lib/session";
import { NewPasswordForm } from "./new-password-form";

export const instant = false;
export const metadata: Metadata = { title: "Ustaw hasło – briefkit" };

export default async function NewPasswordPage({ searchParams }: PageProps<"/nowe-haslo">) {
  const confirm = (await searchParams).potwierdz === "1";
  const { user } = await requireUser();
  // Supabase nie zmieni hasła na koncie z weryfikacją dwuetapową, dopóki nie podano kodu.
  const { factorId, passed } = await getSecondStep();
  if (factorId && !passed) redirect("/weryfikacja?dalej=haslo");
  return (
    <AuthShell>
      <div className="rise flex flex-col gap-7">
        <AuthHeading title={confirm ? "Potwierdź hasło" : "Ustaw hasło"}>
          Do konta <strong className="break-words">{user.email}</strong>.{" "}
          {confirm
            ? "Rejestracja była powtórzona, więc dla pewności wpisz hasło jeszcze raz."
            : "Następnym razem zalogujesz się nim bez czekania na maila."}
        </AuthHeading>
        <NewPasswordForm email={user.email ?? ""} confirm={confirm} />
        {!confirm && <AuthSwitch href="/app" label="Pomiń na razie" />}
      </div>
    </AuthShell>
  );
}
