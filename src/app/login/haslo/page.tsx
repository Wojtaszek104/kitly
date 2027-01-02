import type { Metadata } from "next";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { ResetForm } from "@/components/auth/reset-form";

export const metadata: Metadata = { title: "Ustaw hasło – briefkit" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <div className="flex flex-col gap-7">
        <ResetForm>
          <AuthHeading title="Ustaw nowe hasło">
            Podaj e-mail swojego konta. Wyślemy link, który Cię zaloguje i pozwoli ustawić hasło.
          </AuthHeading>
        </ResetForm>
        <AuthSwitch href="/login" label="Wróć do logowania" />
      </div>
    </AuthShell>
  );
}
