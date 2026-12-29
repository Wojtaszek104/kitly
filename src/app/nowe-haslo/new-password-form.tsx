"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { PasswordField } from "@/components/auth/password-field";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { authError, PASSWORD_MIN, passwordSchema } from "@/lib/auth";
import { createClient } from "@/lib/supabase/client";

export function NewPasswordForm({ email, confirm }: { email: string; confirm: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = passwordSchema.safeParse(password);
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setBusy(true);
    setError("");
    const { error } = await createClient().auth.updateUser({ password: parsed.data });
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
      <PasswordField
        label={confirm ? "Hasło" : "Nowe hasło"}
        hint={`Min. ${PASSWORD_MIN} znaków. Najlepiej kilka przypadkowych słów.`}
        name="password"
        autoComplete="new-password"
        value={password}
        onChange={(e) => setPassword(e.target.value)}
      />
      <Alert>{error}</Alert>
      <Button type="submit" disabled={busy}>
        {busy ? "Zapisuję…" : "Zapisz hasło"}
      </Button>
    </form>
  );
}
