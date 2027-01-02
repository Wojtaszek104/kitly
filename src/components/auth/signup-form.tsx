"use client";

import { useState } from "react";
import { AccountTypePicker, type AccountType } from "@/components/auth/account-type-picker";
import { CheckInbox } from "@/components/auth/check-inbox";
import { GoogleButton } from "@/components/auth/google-button";
import { NewPasswordFields } from "@/components/auth/new-password-fields";
import { OfferNote } from "@/components/auth/offer-note";
import { useCaptcha } from "@/components/auth/use-captcha";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authError, newPasswordError } from "@/lib/auth";
import type { FirstOffer } from "@/lib/first-offer";
import { createClient } from "@/lib/supabase/client";

type Props = {
  nick?: string;
  offer?: FirstOffer;
  initialAccount?: AccountType;
  google: boolean;
  children: React.ReactNode;
};

export function SignupForm({ nick, offer, initialAccount = "creator", google, children }: Props) {
  const { captcha, getToken } = useCaptcha("signup");
  const [account, setAccount] = useState<AccountType>(initialAccount);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = newPasswordError(password, repeat);
    if (problem) return setError(problem);
    setStatus("sending");
    setError("");
    const { data, error } = await createClient().auth.signUp({
      email: email.trim(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/auth/callback`,
        captchaToken: await getToken(),
        // Tylko podpowiedź dla następnego kroku. Rola powstaje dopiero w bazie.
        data: { account, ...(nick && { nick }), ...(offer && { offer: offer.code, offer_price: offer.price }) },
      },
    });
    // Zajęty adres: Supabase nie zgłasza błędu i nie wysyła maila, tylko oddaje konto bez tożsamości.
    const taken = !error && data.user?.identities?.length === 0;
    if (error || taken) {
      if (error) console.error("[auth]", error);
      setError(
        authError(taken ? "user_already_exists" : error?.code, "Nie udało się założyć konta. Spróbuj ponownie."),
      );
      setStatus("idle");
      return;
    }
    setStatus("sent");
  }

  if (status === "sent") {
    return (
      <CheckInbox onBack={() => setStatus("idle")}>
        Wysłaliśmy link na <strong className="break-words text-ink">{email}</strong>. Kliknij go, żeby potwierdzić adres
        i wejść na konto.
      </CheckInbox>
    );
  }

  return (
    <div className="rise flex flex-col gap-7">
      {children}
      {offer && account === "creator" && <OfferNote offer={offer} />}
      <form onSubmit={submit} className="flex flex-col gap-4">
        <AccountTypePicker value={account} onChange={setAccount} />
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
        <NewPasswordFields
          password={password}
          repeat={repeat}
          onPassword={(v) => {
            setPassword(v);
            setError("");
          }}
          onRepeat={(v) => {
            setRepeat(v);
            setError("");
          }}
        />
        {captcha}
        <Alert>{error}</Alert>
        <Button type="submit" disabled={status === "sending"}>
          {status === "sending" ? "Zakładam konto…" : "Załóż konto"}
        </Button>
      </form>
      {google && (
        <GoogleButton
          nick={account === "creator" ? nick : undefined}
          offer={account === "creator" ? offer : undefined}
          account={account}
        />
      )}
    </div>
  );
}
