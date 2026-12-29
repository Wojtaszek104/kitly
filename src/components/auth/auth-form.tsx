"use client";

import Link from "next/link";
import { useState } from "react";
import type { FirstOffer } from "@/lib/first-offer";
import { createClient } from "@/lib/supabase/client";
import { AccountTypePicker, type AccountType } from "@/components/auth/account-type-picker";
import { PriceTag } from "@/components/brand/price-tag";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";

const pl = new Intl.NumberFormat("pl-PL", { useGrouping: "always" });

type Mode = "login" | "signup";

function friendlyError(code: string | undefined) {
  if (code === "over_email_send_rate_limit" || code === "over_request_rate_limit") {
    return "Wysłaliśmy już kilka wiadomości. Odczekaj chwilę i spróbuj ponownie.";
  }
  if (code === "email_address_invalid" || code === "validation_failed")
    return "Sprawdź, czy adres e-mail jest poprawny.";
  if (code === "email_address_not_authorized") {
    return "Poczta briefkit nie jest jeszcze skonfigurowana, więc nie możemy wysłać wiadomości na ten adres.";
  }
  return "Nie udało się wysłać wiadomości. Spróbuj ponownie za chwilę.";
}

type Props = {
  mode: Mode;
  nick?: string;
  offer?: FirstOffer;
  linkError?: boolean;
  initialAccount?: AccountType;
};

export function AuthForm({ mode, nick, offer, linkError, initialAccount = "creator" }: Props) {
  const [account, setAccount] = useState<AccountType>(initialAccount);
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState(
    linkError ? "Ten link już nie działa. Wyślij nowy i otwórz go w tej samej przeglądarce." : "",
  );

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    setError("");
    const { error } = await createClient().auth.signInWithOtp({
      email: email.trim(),
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        // Tylko podpowiedź dla następnego kroku. Rola powstaje dopiero w bazie.
        data:
          mode === "signup"
            ? { account, ...(nick && { nick }), ...(offer && { offer: offer.code, offer_price: offer.price }) }
            : undefined,
      },
    });
    if (error) {
      console.error("[auth]", error);
      setError(friendlyError(error.code));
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
          Link do logowania poszedł na <strong className="break-words text-ink">{email}</strong>. Otwórz go w tej
          przeglądarce. Jeśli go nie widzisz, zajrzyj do spamu.
        </p>
        <button
          type="button"
          onClick={() => setStatus("idle")}
          className="h-11 self-start font-semibold text-link hover:underline"
        >
          Zmień adres lub wyślij ponownie
        </button>
      </div>
    );
  }

  const signup = mode === "signup";
  return (
    <div className="rise flex flex-col gap-7">
      <div className="flex flex-col gap-2">
        <h1 className="font-display text-4xl font-extrabold tracking-tight sm:text-5xl">
          {signup ? "Załóż konto" : "Zaloguj się"}
        </h1>
        <p className="text-lg text-ink-soft">
          {signup && nick && account === "creator" ? (
            <>
              Podaj e-mail, a w następnym kroku zajmiesz link{" "}
              <strong className="break-words">briefkit.pl/@{nick}</strong>.
            </>
          ) : signup ? (
            "Podaj e-mail. Wyślemy link, którym dokończysz rejestrację, bez wymyślania hasła."
          ) : (
            "Podaj e-mail, a wyślemy Ci link do logowania."
          )}
        </p>
      </div>
      {signup && offer && account === "creator" && (
        <div className="flex flex-col gap-2 rounded-2xl bg-lilac p-4">
          <p className="text-sm text-ink-soft">Ten pakiet dodamy do Twojej oferty:</p>
          <p className="flex flex-wrap items-center justify-between gap-3 font-semibold">
            {offer.title}
            <PriceTag>{`od ${pl.format(offer.price)} zł`}</PriceTag>
          </p>
        </div>
      )}
      <form onSubmit={submit} className="flex flex-col gap-4">
        {signup && <AccountTypePicker value={account} onChange={setAccount} />}
        <Field label="Adres e-mail">
          <Input
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ola@example.com"
          />
        </Field>
        <Alert>{error}</Alert>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Wysyłam…" : "Wyślij link"}
        </Button>
      </form>
      <p className="text-ink-soft">
        {signup ? "Masz już konto? " : "Nie masz konta? "}
        <Link href={signup ? "/login" : "/rejestracja"} className="font-semibold text-link hover:underline">
          {signup ? "Zaloguj się" : "Załóż konto"}
        </Link>
      </p>
    </div>
  );
}
