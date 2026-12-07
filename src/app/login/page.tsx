"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("sending");
    const supabase = createClient();
    const { error } = await supabase.auth.signInWithOtp({
      email,
      options: { emailRedirectTo: `${window.location.origin}/auth/callback` },
    });
    if (error) {
      setStatus("error");
      setMessage(error.message);
    } else {
      setStatus("sent");
    }
  }

  return (
    <main className="min-h-dvh bg-[#F4F4F6] px-5 py-10 text-[#15151A]">
      <div className="mx-auto flex max-w-sm flex-col gap-6">
        <span className="text-xl font-bold tracking-tight">kitly</span>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Zaloguj się</h1>
          <p className="mt-1 text-sm text-[#5E5E6B]">Wyślemy Ci link do logowania. Bez hasła.</p>
        </div>

        {status === "sent" ? (
          <div className="rounded-2xl bg-white p-5 text-sm">
            Sprawdź skrzynkę <strong>{email}</strong> i kliknij link. Możesz zamknąć tę kartę.
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-3 rounded-2xl bg-white p-5">
            <label htmlFor="email" className="text-sm font-semibold">
              Adres e-mail
            </label>
            <input
              id="email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="h-12 rounded-xl border border-[#DCDCE3] px-4 text-base outline-none focus:border-[#4F46E5]"
              placeholder="ty@example.com"
            />
            <button
              type="submit"
              disabled={status === "sending"}
              className="h-12 rounded-xl bg-[#4F46E5] font-semibold text-white disabled:opacity-60"
            >
              {status === "sending" ? "Wysyłam…" : "Wyślij link"}
            </button>
            {status === "error" && <p className="text-sm text-red-700">{message}</p>}
          </form>
        )}
      </div>
    </main>
  );
}
