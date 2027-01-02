"use client";

import { useState } from "react";
import type { AccountType } from "@/components/auth/account-type-picker";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authError } from "@/lib/auth";
import { setOfferParams, type FirstOffer } from "@/lib/first-offer";
import { createClient } from "@/lib/supabase/client";

type Props = { nick?: string; offer?: FirstOffer; account?: AccountType };

/** Jeden przycisk do logowania i rejestracji: przy pierwszym wejściu Supabase sam zakłada konto. */
export function GoogleButton({ nick, offer, account }: Props) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function go() {
    setBusy(true);
    setError("");
    const back = new URL("/auth/callback", window.location.origin);
    if (nick) back.searchParams.set("nick", nick);
    if (offer) setOfferParams(back.searchParams, offer);
    if (account === "company") back.searchParams.set("typ", "firma");
    const { error } = await createClient().auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: back.toString() },
    });
    if (error) {
      console.error("[auth]", error);
      setError(authError(error.code));
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <p className="flex items-center gap-3 text-sm text-dim before:h-px before:flex-1 before:bg-line after:h-px after:flex-1 after:bg-line">
        albo
      </p>
      <Button variant="plain" onClick={go} disabled={busy}>
        {/* eslint-disable-next-line @next/next/no-img-element -- mała ikona SVG, nie ma czego optymalizować */}
        <img src="/google.svg" alt="" className="size-5" />
        Kontynuuj z Google
      </Button>
      <Alert>{error}</Alert>
    </div>
  );
}
