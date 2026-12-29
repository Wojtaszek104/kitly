import type { Metadata } from "next";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { EmailLinkForm } from "@/components/auth/email-link-form";

export const metadata: Metadata = { title: "Ustaw hasło – briefkit" };

export default function ForgotPasswordPage() {
  return (
    <AuthShell>
      <EmailLinkForm
        mode="reset"
        heading={
          <AuthHeading title="Ustaw nowe hasło">
            Podaj e-mail swojego konta. Wyślemy link, który Cię zaloguje i pozwoli ustawić hasło.
          </AuthHeading>
        }
        footer={<AuthSwitch href="/login" label="Wróć do logowania" />}
      />
    </AuthShell>
  );
}
