"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";
import { VerifyForm } from "./verify-form";

type Factor = { id: string; qr: string; secret: string };

export function EnrollForm({ next }: { next: string }) {
  const [factor, setFactor] = useState<Factor>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function start() {
    setBusy(true);
    setError("");
    const { mfa } = createClient().auth;
    // Po przerwanej próbie zostaje niedokończone połączenie, które blokuje nowe o tej samej nazwie.
    const { data: list } = await mfa.listFactors();
    for (const f of list?.all ?? []) if (f.status === "unverified") await mfa.unenroll({ factorId: f.id });

    const { data, error } = await mfa.enroll({ factorType: "totp", friendlyName: "Telefon", issuer: "briefkit" });
    setBusy(false);
    if (error) {
      console.error("[auth]", error);
      return setError(authError(error.code));
    }
    setFactor({ id: data.id, qr: data.totp.qr_code, secret: data.totp.secret });
  }

  if (!factor) {
    return (
      <div className="flex flex-col gap-4">
        <p className="text-ink-soft">
          Potrzebujesz aplikacji z kodami, np. Google Authenticator, Microsoft Authenticator albo menedżera haseł.
        </p>
        <Alert>{error}</Alert>
        <Button onClick={start} disabled={busy}>
          {busy ? "Przygotowuję…" : "Pokaż kod QR"}
        </Button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-3">
        <p>Zeskanuj kod w aplikacji.</p>
        {/* Białe tło także w ciemnym motywie, bo na ciemnym telefon nie odczyta kodu. */}
        {/* eslint-disable-next-line @next/next/no-img-element -- obraz wbudowany, przychodzi z Supabase */}
        <img src={factor.qr} alt="Kod QR" className="size-48 rounded-xl p-2" style={{ background: "white" }} />
        <p className="text-sm text-ink-soft">
          Jeśli nie możesz skanować, wpisz ten klucz. Zapisz go też w menedżerze haseł: odzyskasz nim kody po utracie
          telefonu.
        </p>
        <code className="rounded-xl border border-line px-4 py-3 text-sm break-all select-all">{factor.secret}</code>
      </div>
      <VerifyForm factorId={factor.id} next={next} />
    </div>
  );
}
