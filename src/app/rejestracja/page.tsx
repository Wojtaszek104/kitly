import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { EmailLinkForm } from "@/components/auth/email-link-form";
import { googleEnabled } from "@/lib/auth-providers";
import { handleSchema } from "@/lib/handle";

export const metadata: Metadata = { title: "Załóż konto – briefkit" };

function Signup({ google, nick, company }: { google: boolean; nick?: string; company?: boolean }) {
  return (
    <EmailLinkForm
      mode="signup"
      nick={nick}
      initialAccount={company ? "company" : "creator"}
      google={google}
      heading={
        <AuthHeading title="Załóż konto">
          {nick && !company ? (
            <>
              Jeszcze chwila i zajmiesz link <strong className="break-words">briefkit.pl/@{nick}</strong>.
            </>
          ) : (
            "Potwierdzisz e-mail, ustawisz hasło i gotowe."
          )}
        </AuthHeading>
      }
      footer={<AuthSwitch question="Masz już konto?" href="/login" label="Zaloguj się" />}
    />
  );
}

export default async function SignupPage({ searchParams }: PageProps<"/rejestracja">) {
  const google = await googleEnabled();
  return (
    <AuthShell>
      <Suspense fallback={<Signup google={google} />}>
        {searchParams.then(({ nick, typ }) => {
          const parsed = handleSchema.safeParse(nick);
          return <Signup google={google} nick={parsed.success ? parsed.data : undefined} company={typ === "firma"} />;
        })}
      </Suspense>
    </AuthShell>
  );
}
