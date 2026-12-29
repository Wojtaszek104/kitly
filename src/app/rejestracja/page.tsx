import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";
import { parseFirstOffer } from "@/lib/first-offer";
import { handleSchema } from "@/lib/handle";

export const metadata: Metadata = { title: "Załóż konto – briefkit" };

export default function SignupPage({ searchParams }: PageProps<"/rejestracja">) {
  return (
    <AuthShell>
      <Suspense fallback={<AuthForm mode="signup" />}>
        {searchParams.then(({ nick, typ, oferta, cena }) => {
          const parsed = handleSchema.safeParse(nick);
          return (
            <AuthForm
              mode="signup"
              nick={parsed.success ? parsed.data : undefined}
              offer={parseFirstOffer(oferta, cena) ?? undefined}
              initialAccount={typ === "firma" ? "company" : "creator"}
            />
          );
        })}
      </Suspense>
    </AuthShell>
  );
}
