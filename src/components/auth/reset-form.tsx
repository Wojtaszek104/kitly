"use client";

import { useState } from "react";
import { CheckInbox } from "@/components/auth/check-inbox";
import { useCaptcha } from "@/components/auth/use-captcha";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

/** Zapomniane hasło, a także pierwsze hasło dla kont założonych samym linkiem lub przez Google. */
export function ResetForm({ children }: { children: React.ReactNode }) {
  const { captcha, getToken } = useCaptcha("reset");
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/haslo`,
        shouldCreateUser: false,
        captchaToken: await getToken(),
      },
    });
    // otp_disabled = nie ma takiego konta. Komunikat niżej obejmuje też ten przypadek.
    if (error && error.code !== "otp_disabled") {
      console.error("[auth]", error);
      setError(authError(error.code, "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę."));
      setStatus("idle");
      return;
    }
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <CheckInbox onBack={() => setStatus("idle")}>
        Jeśli <strong className="break-words text-ink">{email}</strong> ma u nas konto, zaraz przyjdzie tam link do
        ustawienia hasła.
      </CheckInbox>
    );
  }

  return (
    <div className="rise flex flex-col gap-7">
      {children}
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
        {captcha}
        <Alert>{error}</Alert>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Wysyłam…" : "Wyślij link"}
        </Button>
      </form>
    </div>
  );
}
