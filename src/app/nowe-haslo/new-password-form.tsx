"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { NewPasswordFields } from "@/components/auth/new-password-fields";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authError, newPasswordError } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm({ email, confirm }: { email: string; confirm: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const problem = newPasswordError(password, repeat);
    if (problem) return setError(problem);
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.updateUser({ password });
    // Przy potwierdzaniu to samo hasło jest w porządku: zna je ta osoba, która właśnie je wpisała.
    if (error && !(confirm && error.code === "same_password")) {
      console.error("[auth]", error);
      setError(authError(error.code, "Nie udało się zapisać hasła. Spróbuj ponownie."));
      setBusy(false);
      return;
    }
    router.replace("/app");
  }

  return (
    <form onSubmit={submit} className="flex flex-col gap-4">
      {/* Dla menedżera haseł: bez tego zapisałby hasło bez adresu. */}
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <NewPasswordFields
        label={confirm ? "Hasło" : "Nowe hasło"}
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
      <Alert>{error}</Alert>
      <Button type="submit" disabled={busy}>
        {busy ? "Zapisuję…" : "Zapisz hasło"}
      </Button>
    </form>
  );
}
