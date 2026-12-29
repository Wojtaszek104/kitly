"use client";

import { useState } from "react";
import { AccountTypePicker, type AccountType } from "@/components/auth/account-type-picker";
import { GoogleButton } from "@/components/auth/google-button";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

type Props = {
  mode: "signup" | "reset";
  nick?: string;
  initialAccount?: AccountType;
  google?: boolean;
  heading: React.ReactNode;
  footer?: React.ReactNode;
};

/**
 * Rejestracja i zapomniane hasło. Hasło ustawia się dopiero po kliknięciu linku, czyli gdy wiadomo,
 * że adres należy do tej osoby. Nikt nie założy więc konta z własnym hasłem na cudzy e-mail.
 */
export function EmailLinkForm({ mode, nick, initialAccount = "creator", google = false, heading, footer }: Props) {
  const signup = mode === "signup";
  const [account, setAccount] = useState<AccountType>(initialAccount);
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
        shouldCreateUser: signup,
        // Tylko podpowiedź dla następnego kroku. Rola powstaje dopiero w bazie.
        data: signup ? { account, ...(nick && { nick }) } : undefined,
      },
    });
    // otp_disabled = nie ma takiego konta. Ekran jest ten sam, żeby nie dało się sprawdzać cudzych adresów.
    if (error && !(mode === "reset" && error.code === "otp_disabled")) {
      console.error("[auth]", error);
      setError(authError(error.code, "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę."));
      setStatus("idle");
      return;
    }
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <div className="part-in flex flex-col gap-4" role="status">
        <svg width="72" height="56" viewBox="0 0 72 56" aria-hidden="true">
          <rect x="2" y="6" width="60" height="44" rx="10" fill="var(--color-lilac)" />
          <path
            d="M8 16l24 18 24-18"
            fill="none"
            stroke="var(--color-violet)"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="12" r="10" fill="var(--color-tag)" />
        </svg>
        <h1 className="font-display text-4xl font-extrabold tracking-tight">Sprawdź pocztę</h1>
        <p className="text-lg text-ink-soft">
          {signup ? (
            <>
              Wysłaliśmy link na <strong className="break-words text-ink">{email}</strong>. Kliknij go, a potem ustawisz
              hasło.
            </>
          ) : (
            <>
              Jeśli <strong className="break-words text-ink">{email}</strong> ma u nas konto, zaraz przyjdzie tam link
              do ustawienia hasła.
            </>
          )}{" "}
          Nie widzisz go? Zajrzyj do spamu.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="h-11 cursor-pointer self-start font-semibold text-link hover:underline"
        >
          Zmień adres lub wyślij ponownie
        </button>
      </div>
    );
  }

  return (
    <div className="rise flex flex-col gap-7">
      {heading}
      {signup && <AccountTypePicker value={account} onChange={setAccount} />}
      {google && <GoogleButton nick={account === "creator" ? nick : undefined} account={account} />}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Field label="Adres e-mail">
          <Input
            type="email"
            name="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ola@example.com"
          />
        </Field>
        <Alert>{error}</Alert>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Wysyłam…" : signup ? "Załóż konto" : "Wyślij link"}
        </Button>
      </form>
      {footer}
    </div>
  );
}
