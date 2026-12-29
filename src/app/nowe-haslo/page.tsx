import type { Metadata } from "next";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { requireUser } from "@/lib/session";
import { NewPasswordForm } from "./new-password-form";

export const instant = false;
export const metadata: Metadata = { title: "Ustaw hasło – briefkit" };

export default async function NewPasswordPage() {
  const { user } = await requireUser();
  return (
    <AuthShell>
      <div className="rise flex flex-col gap-7">
        <AuthHeading title="Ustaw hasło">
          Do konta <strong className="break-words">{user.email}</strong>. Następnym razem zalogujesz się nim bez
          czekania na maila.
        </AuthHeading>
        <NewPasswordForm email={user.email ?? ""} />
        <AuthSwitch href="/app" label="Pomiń na razie" />
      </div>
    </AuthShell>
  );
}
