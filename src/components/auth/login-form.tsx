"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { useCaptcha } from "@/components/auth/use-captcha";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export function LoginForm({ initialError = "" }: { initialError?: string }) {
  const router = useRouter();
  const { captcha, getToken } = useCaptcha("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(initialError);

  // Z przeglądarki, nie z akcji serwerowej: Supabase liczy próby na adres IP, a serwer ma jeden wspólny dla wszystkich.
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.signInWithPassword({
      email: email.trim(),
      password,
      options: { captchaToken: await getToken() },
    });
    if (error) {
      if (error.code !== "invalid_credentials") console.error("[auth]", error);
      setError(authError(error.code));
      setBusy(false);
      return;
    }
    router.replace("/app");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Adres e-mail">
        <Input
          type="email"
          name="email"
          required
          autoComplete="username"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="ola@example.com"
        />
      </Field>
      <PasswordField
        label="Hasło"
        name="password"
        autoComplete="current-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      {captcha}
      <Alert>{error}</Alert>
      <Button type="submit" disabled={busy}>
        {busy ? "Loguję…" : "Zaloguj się"}
      </Button>
      <Link href="/login/haslo" className="self-start py-2 font-semibold text-link hover:underline">
        Nie pamiętam hasła lub jeszcze go nie mam
      </Link>
    </form>
  );
}
