"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { authError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export function VerifyForm({ factorId, next }: { factorId: string; next: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.mfa.challengeAndVerify({ factorId, code });
    if (error) {
      if (error.code !== "mfa_verification_failed") console.error("[auth]", error);
      setError(authError(error.code));
      setCode("");
      setBusy(false);
      return;
    }
    router.replace(next);
    router.refresh(); // strony panelu mogły zostać zapamiętane sprzed weryfikacji
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      <Field label="Kod z aplikacji" hint="6 cyfr, zmienia się co 30 sekund.">
        <Input
          name="code"
          required
          autoFocus
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          title="6 cyfr"
          value={code}
          // Aplikacje pokazują kod jako „123 456”, więc spacje usuwamy.
          onChange={(e) => setCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
        />
      </Field>
      <Alert>{error}</Alert>
      <Button type="submit" disabled={busy}>
        {busy ? "Sprawdzam…" : "Potwierdź"}
      </Button>
    </form>
  );
}
