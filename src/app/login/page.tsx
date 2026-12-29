import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthHeading, AuthSwitch } from "@/components/auth/auth-heading";
import { AuthShell } from "@/components/auth/auth-shell";
import { GoogleButton } from "@/components/auth/google-button";
import { LoginForm } from "@/components/auth/login-form";
import { returnError } from "@/lib/auth";
import { googleEnabled } from "@/lib/auth-providers";

export const metadata: Metadata = { title: "Zaloguj się – briefkit" };

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const google = await googleEnabled();
  return (
    <AuthShell>
      <div className="rise flex flex-col gap-7">
        <AuthHeading title="Zaloguj się" />
        {google && <GoogleButton />}
        <Suspense fallback={<LoginForm />}>
          {searchParams.then(({ error }) => (
            <LoginForm initialError={returnError(error)} />
          ))}
        </Suspense>
        <AuthSwitch question="Nie masz konta?" href="/rejestracja" label="Załóż konto" />
      </div>
    </AuthShell>
  );
}
