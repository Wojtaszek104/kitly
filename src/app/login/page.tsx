import type { Metadata } from "next";
import { Suspense } from "react";
import { AuthForm } from "@/components/auth/auth-form";
import { AuthShell } from "@/components/auth/auth-shell";

export const metadata: Metadata = { title: "Zaloguj się – briefkit" };

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <AuthShell>
      <Suspense fallback={<AuthForm mode="login" />}>
        {searchParams.then(({ error }) => (
          <AuthForm mode="login" linkError={error === "link"} />
        ))}
      </Suspense>
    </AuthShell>
  );
}
